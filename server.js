// server.js
import express from "express";
import cors from "cors";
import session from "express-session";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import dotenv from "dotenv";
import pkg from "pg";
import bcrypt from "bcrypt";
import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { uploadSVGToIPFS, uploadMetadataToIPFS } from "./uploadToIPFS.js";
import { generateCertificateSVG } from "./generateCertificateSVG.js";

dotenv.config();

const app = express();
const { Pool } = pkg;

// ---------- DATABASE ----------
const pool = new Pool({
  host: process.env.PG_HOST,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  database: process.env.PG_DATABASE,
  port: process.env.PG_PORT,
});

// ---------- MIDDLEWARE ----------
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { 
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

// ---------- GOOGLE AUTH ----------
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try {
    const result = await pool.query("SELECT * FROM users WHERE id = $1", [id]);
    done(null, result.rows[0]);
  } catch (err) {
    done(err, null);
  }
});

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "http://localhost:5000/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) return done(new Error("No email from Google"), null);

        let result = await pool.query("SELECT * FROM users WHERE email = $1", [
          email,
        ]);

        if (!result.rows.length) {
          const insert = await pool.query(
            "INSERT INTO users (username, email, password, wallet_address) VALUES ($1, $2, $3, $4) RETURNING *",
            [profile.displayName, email, null, null]
          );
          result = insert;
        }

        const user = result.rows[0];
        console.log("✅ Google user logged in:", user.email);
        return done(null, user);
      } catch (err) {
        console.error("Google auth error:", err);
        return done(err, null);
      }
    }
  )
);

app.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));
app.get(
  "/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/", session: true }),
  async (req, res) => {
    try {
      const user = req.user;
      req.session.user = {
        id: user.id,
        username: user.username,
        email: user.email,
        walletAddress: user.wallet_address,
      };
      console.log("✅ Session created for:", req.session.user);
      res.redirect("http://localhost:5173");
    } catch (err) {
      console.error("Callback error:", err);
      res.redirect("/error");
    }
  }
);

// ---------- BLOCKCHAIN SETUP ----------
const provider = new ethers.JsonRpcProvider(
  process.env.RPC_URL || `https://sepolia.infura.io/v3/${process.env.INFURA_KEY}`
);
const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, provider);

// ========== CONTRACTS ==========

// 🎯 USER REGISTRY CONTRACT
const userRegistryAddress = process.env.USER_REGISTRY_CONTRACT ;
const userRegistryABI = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "../smart-contract/artifacts/contracts/UserRegistry.sol/UserRegistry.json"),
    "utf8"
  )
).abi;
const userRegistryContract = new ethers.Contract(userRegistryAddress, userRegistryABI, wallet);

// 🎓 CERTIFICATE NFT CONTRACT
const certificateAddress = process.env.CERTIFICATE_CONTRACT_ADDRESS ;
const certificateABI = JSON.parse(
  fs.readFileSync(
    path.join(process.cwd(), "../smart-contract/artifacts/contracts/CCNFT.sol/CodeCraftCertificate.json"),
    "utf8"
  )
).abi;
const certificateContract = new ethers.Contract(certificateAddress, certificateABI, wallet);

// ---------- AUTH & USER ROUTES ----------

// 🔐 SIGNUP ENDPOINT
app.post("/api/signup", async (req, res) => {
  const { username, email, password, walletAddress } = req.body;

  if (!username || !email || !password)
    return res.status(400).json({ message: "All fields are required." });

  try {
    const existingUser = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    if (existingUser.rows.length)
      return res.status(400).json({ message: "Email already registered!" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      "INSERT INTO users (username, email, password, wallet_address) VALUES ($1, $2, $3, $4) RETURNING *",
      [username, email, hashedPassword, walletAddress || null]
    );

    req.session.user = {
      id: result.rows[0].id,
      username: result.rows[0].username,
      email: result.rows[0].email,
      walletAddress: result.rows[0].wallet_address,
    };

    console.log("✅ Email signup successful:", req.session.user);

    // 🧱 Register user on-chain in UserRegistry.sol (only if wallet connected)
    if (walletAddress) {
      try {
        const emailHash = ethers.keccak256(ethers.toUtf8Bytes(email));
        const tx = await userRegistryContract.registerUser(username, emailHash);
        await tx.wait();
        console.log("🟢 On-chain user registered:", tx.hash);
      } catch (err) {
        console.warn("⚠️ On-chain user registration failed:", err.message);
      }
    }

    res.status(201).json({
      message: "Signup successful!",
      user: req.session.user,
      redirectUrl: "http://localhost:5173/characterpanel",
    });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 🔐 LOGIN ENDPOINT (MISSING IN ORIGINAL)
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });

    const normalizedEmail = email.trim().toLowerCase();
    const userResult = await pool.query(
      "SELECT * FROM users WHERE LOWER(email) = $1",
      [normalizedEmail]
    );

    if (userResult.rowCount === 0)
      return res.status(400).json({ message: "Invalid email or password!" });

    const user = userResult.rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch)
      return res.status(400).json({ message: "Invalid email or password!" });

    req.session.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      wallet_address: user.wallet_address,
    };

    res.json({ message: "Login successful", user: req.session.user });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error" });
  }
});


// 💰 UPDATE WALLET ADDRESS
app.post("/api/update-wallet", async (req, res) => {
  const { walletAddress } = req.body;
  if (!req.session.user) return res.status(401).json({ message: "Not logged in" });

  try {
    await pool.query("UPDATE users SET wallet_address = $1 WHERE id = $2", [
      walletAddress,
      req.session.user.id,
    ]);
    req.session.user.walletAddress = walletAddress;

    // 🧱 Register user on-chain if not already registered
    try {
      const emailHash = ethers.keccak256(ethers.toUtf8Bytes(req.session.user.email));
      const [, , exists] = await userRegistryContract.getUser(walletAddress);
      
      if (!exists) {
        const tx = await userRegistryContract.registerUser(req.session.user.username, emailHash);
        await tx.wait();
        console.log("🟢 On-chain user registered via wallet update:", tx.hash);
      }
    } catch (err) {
      console.warn("⚠️ On-chain registration failed:", err.message);
    }

    res.status(200).json({ 
      message: "Wallet address updated!", 
      walletAddress,
      user: req.session.user 
    });
  } catch (err) {
    console.error("Wallet update error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 🔍 GET ON-CHAIN USER INFO
app.get("/api/onchain-user/:address", async (req, res) => {
  try {
    const address = req.params.address;
    const [username, emailHash, exists] = await userRegistryContract.getUser(address);
    res.json({ username, emailHash, exists });
  } catch (err) {
    console.error("Fetch on-chain user error:", err);
    res.status(500).json({ message: "Failed to fetch on-chain user" });
  }
});

// 🚪 LOGOUT
app.post("/api/logout", (req, res) => {
  try {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Logout failed" });
      req.session.destroy((err) => {
        if (err) return res.status(500).json({ message: "Logout failed" });
        res.clearCookie("connect.sid");
        res.status(200).json({ message: "Logout successful" });
      });
    });
  } catch (err) {
    console.error("Logout error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 👤 GET CURRENT USER
app.get("/api/me", async (req, res) => {
  if (!req.session.user)
    return res.status(401).json({ message: "Not logged in" });
  res.json(req.session.user);
});

// 🌐 CHECK AUTH STATUS
app.get("/api/check-auth", (req, res) => {
  if (req.session && req.session.user) {
    res.json({
      authenticated: true,
      user: req.session.user
    });
  } else {
    res.json({ authenticated: false });
  }
});


// ---------- CHARACTER/LANGUAGE ROUTES ----------
app.get("/api/characters", async (req, res) => {
  if (!req.session.user)
    return res.status(401).json({ message: "Not logged in" });
  try {
    const result = await pool.query(
      "SELECT character_name, unlocked, health, strength, rank FROM user_characters WHERE user_id = $1",
      [req.session.user.id]
    );
    res.json({ characters: result.rows });
  } catch (err) {
    console.error("Fetch characters error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/characters/unlock", async (req, res) => {
  const { charName } = req.body;
  if (!req.session.user)
    return res.status(401).json({ message: "Not logged in" });

  try {
    const result = await pool.query(
      `INSERT INTO user_characters (user_id, character_name, unlocked)
       VALUES ($1, $2, true)
       ON CONFLICT (user_id, character_name)
       DO UPDATE SET unlocked = true
       RETURNING *`,
      [req.session.user.id, charName]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Unlock character error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/character/update", async (req, res) => {
  const { character_name, unlocked, health, strength, rank } = req.body;
  if (!req.session.user)
    return res.status(401).json({ message: "Not logged in" });

  try {
    const updates = [];
    const values = [];
    let idx = 1;
    if (unlocked !== undefined) {
      updates.push(`unlocked = $${idx++}`);
      values.push(unlocked);
    }
    if (health !== undefined) {
      updates.push(`health = $${idx++}`);
      values.push(health);
    }
    if (strength !== undefined) {
      updates.push(`strength = $${idx++}`);
      values.push(strength);
    }
    if (rank !== undefined) {
      updates.push(`rank = $${idx++}`);
      values.push(rank);
    }

    if (!updates.length)
      return res.status(400).json({ message: "No fields to update" });

    values.push(req.session.user.id);
    values.push(character_name);

    const query = `
      INSERT INTO user_characters (user_id, character_name, unlocked, health, strength, rank)
      VALUES ($${idx}, $${idx + 1}, COALESCE($1, false), COALESCE($2, 100), COALESCE($3, 0), COALESCE($4, 0))
      ON CONFLICT (user_id, character_name)
      DO UPDATE SET ${updates.join(", ")}
      RETURNING *;
    `;
    const result = await pool.query(query, values);
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Update character error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/language/update", async (req, res) => {
  const { language_name, completed } = req.body;
  if (!req.session.user)
    return res.status(401).json({ message: "Not logged in" });

  try {
    const result = await pool.query(
      `INSERT INTO user_languages (user_id, language_name, completed)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, language_name)
       DO UPDATE SET completed = $3
       RETURNING *;`,
      [req.session.user.id, language_name, completed]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Update language error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- NFT MINT ENDPOINT ----------
// ---------- NFT MINT ENDPOINT ----------


app.post("/api/nft/mint-certificate", async (req, res) => {
  try {
    if (!req.session.user)
      return res.status(401).json({ message: "Not logged in" });

    const { course, date } = req.body;
    const playerAddress = req.session.user.walletAddress;
    if (!playerAddress)
      return res.status(400).json({ message: "Wallet not linked!" });

    const username = req.session.user.username;

    // 1️⃣ Generate SVG
    const svgContent = generateCertificateSVG(username, playerAddress, course, date);

    // 2️⃣ Upload SVG to IPFS
    const svgCID = await uploadSVGToIPFS(svgContent, username);
    const imageUrl = `https://gateway.pinata.cloud/ipfs/${svgCID}`;

    // 3️⃣ Prepare metadata and upload JSON to IPFS
    const metadataCID = await uploadMetadataToIPFS({
      username,
      wallet: playerAddress,
      course,
      date,
      svgCID
    });

    console.log("📦 Metadata CID:", metadataCID);

    // 4️⃣ Mint NFT on-chain
    const tx = await certificateContract.mintCertificate(playerAddress, metadataCID);
    const receipt = await tx.wait();

    // 5️⃣ Extract tokenId
    let tokenId = null;
    try {
      const transferLog = receipt.logs.find((l) => l.topics?.[0] === ethers.id("Transfer(address,address,uint256)"));
      if (transferLog && transferLog.topics?.[3]) tokenId = parseInt(transferLog.topics[3], 16);
    } catch (err) {
      console.warn("TokenId parse warning:", err);
    }

    console.log(`✅ NFT minted. txHash=${tx.hash} tokenId=${tokenId}`);

    // 6️⃣ Save to DB
    await pool.query(
      `INSERT INTO user_certificates (user_id, tx_hash, token_id, metadata_url, image_url)
       VALUES ($1, $2, $3, $4, $5)`,
      [req.session.user.id, tx.hash, tokenId, metadataCID, imageUrl]
    );

    // 7️⃣ Respond to client
    res.json({
      success: true,
      contractAddress: certificateAddress,
      tokenId,
      metadataURI: metadataCID,
      image: imageUrl,
      txHash: tx.hash,
    });

  } catch (err) {
    console.error("❌ NFT mint error:", err?.reason || err?.message || err);
    res.status(500).json({ message: "Minting failed", error: err.message || String(err) });
  }
});

// ---------- FETCH USER NFTs ----------
app.get("/api/userNFTs", async (req, res) => {
  try {
    if (!req.session.user)
      return res.status(401).json({ message: "Not logged in" });

    const result = await pool.query(
      `SELECT token_id, tx_hash, metadata_url, image_url
       FROM user_certificates
       WHERE user_id = $1
       ORDER BY id DESC`,
      [req.session.user.id]
    );

    const nfts = result.rows.map((nft) => ({
      tokenId: nft.token_id,
      txHash: nft.tx_hash,
      contractAddress: certificateContract.address,
      metadataURI: nft.metadata_url,
      image: nft.image_url,
    }));

    res.json({ nfts });
  } catch (err) {
    console.error("❌ Fetch user NFTs error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- FETCH LAST NFT ----------
app.get("/api/nft/last", async (req, res) => {
  if (!req.session.user)
    return res.status(401).json({ message: "Not logged in" });

  try {
    const result = await pool.query(
      `SELECT token_id, tx_hash, metadata_url, image_url
       FROM user_certificates
       WHERE user_id = $1
       ORDER BY id DESC
       LIMIT 1`,
      [req.session.user.id]
    );

    if (!result.rows.length)
      return res.status(404).json({ message: "No NFTs found" });

    const nft = result.rows[0];
    res.json({
      tokenId: nft.token_id,
      txHash: nft.tx_hash,
      contractAddress: certificateContract.address,
      metadataURI: nft.metadata_url,
      image: nft.image_url,
    });
  } catch (err) {
    console.error("❌ Fetch last NFT error:", err);
    res.status(500).json({ message: "Server error" });
  }
});
// ---------- DEFAULT ROUTE ----------
app.get("/", (req, res) => res.send("🚀 CodeCraft backend running..."));

// ---------- START SERVER ----------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));