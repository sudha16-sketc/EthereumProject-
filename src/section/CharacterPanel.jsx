// CharacterPanel.jsx (drop-in replacement)
// NOTE: keep your imports for initialCharacters and each character Component
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import "../section/CharacterPanel.css";
import React, { useState, useRef, useEffect, Suspense } from "react";

import axios from "axios";
import { ethers, formatUnits } from "ethers";
import { initialCharacters, langList } from "../constants/index.js";
import { useNavigate } from "react-router-dom";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

import CodeCraftTokenABI from "c:/ethereum_project/smart-contract/artifacts/contracts/CCTtoken.sol/CodeCraftToken.json";
import { getTotalScore, resetScore } from "../utils/scoreManager.js";

const tokenCost = 3;
const tokenAddress = "0x135Cb5fDBf2599550Dd291Ac3b093F6C62079B9E";
const gameTreasury = "0xF2206a04870BD0E649fc1e5525B56dCE36212399";

export default function CharacterPanel() {
  const [username, setUsername] = useState("");
  const [wallet, setWallet] = useState("");
  const [balance, setBalance] = useState("0");
  const [tokens, setTokens] = useState(30);
  const [characters, setCharacters] = useState(initialCharacters);
  const [selectedLang, setSelectedLang] = useState("");
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  const [animationMode, setAnimationMode] = useState("idle");
  const [rewards, setRewards] = useState([]);
  const [selectedHero, setSelectedHero] = useState(
    "/models/hero1/cybro2_0.glb"
  );
  const carouselRef = useRef(null);
  const balanceRef = useRef(null);
  const navigate = useNavigate();
  const [totalScore, setTotalScore] = useState(0);


  // animate balance text
  useEffect(() => {
    if (!balanceRef.current) return;
    gsap.to(balanceRef.current, {
      innerText: balance,
      duration: 0.7,
      snap: { innerText: 1 },
      ease: "power1.inOut",
    });
  }, [balance]);

  useEffect(() => {
    // Initial load
    setTotalScore(getTotalScore());

    // Listen for updates from BaseDefense3D
    const handleScoreUpdate = (e) => {
      setTotalScore(e.detail);
    };

    window.addEventListener("scoreUpdated", handleScoreUpdate);

    return () => {
      window.removeEventListener("scoreUpdated", handleScoreUpdate);
    };
  }, []);

  const handleMint = () => {
    // mint logic here...

    // Reset score after mint
    resetScore();
  };

  // auto-select first character once list is set
  useEffect(() => {
    if (characters && characters.length > 0 && !selectedCharacter) {
      setSelectedCharacter(characters[0]);
    }
  }, [characters, selectedCharacter]);

  // fetch functions (unchanged logic from your file)
  const fetchBalance = async () => {
    if (!window.ethereum) return;
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      const contract = new ethers.Contract(
        tokenAddress,
        CodeCraftTokenABI.abi,
        provider
      );
      const decimals = await contract.decimals();
      const bal = await contract.balanceOf(address);
      setBalance(formatUnits(bal, decimals));
    } catch (err) {
      console.error("❌ Failed to fetch balance:", err);
    }
  };

  const fetchCharactersFromDB = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/characters", {
        withCredentials: true,
      });
      if (res.data?.characters) {
        const mappedChars = initialCharacters.map((char) => {
          const dbChar = res.data.characters.find(
            (c) => c.character_name === char.name
          );
          return {
            ...char,

            // 🔥 FORCE FIRST CHARACTER ALWAYS UNLOCKED
            unlocked:
              char.name === initialCharacters[0].name
                ? true
                : dbChar?.unlocked || false,

            rank: dbChar?.rank || 0,
            health: dbChar?.health != null ? dbChar.health : 100,
            strength: dbChar?.strength || 0,
          };
        });
        setCharacters(mappedChars);
      }
    } catch (err) {
      console.error("Failed to fetch characters:", err);
    }
  };

  const updateCharacterInDB = async (char) => {
    try {
      await axios.post(
        "http://localhost:5000/api/character/update",
        {
          character_name: char.name,
          unlocked: char.unlocked,
          health: char.health || 100,
          strength: char.strength || 0,
          rank: char.rank || 0,
        },
        { withCredentials: true }
      );
    } catch (err) {
      console.error("Update character error:", err);
    }
  };

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/me", {
          withCredentials: true,
        });
        const sessionUser = res.data;
        setUsername(sessionUser.username);
        setWallet(sessionUser.walletAddress);
        await fetchCharactersFromDB();
      } catch (err) {
        console.error("❌ Error fetching user session:", err);
      }
    };

    const fetchUserNFTs = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/userNFTs", {
          withCredentials: true,
        });
        if (res.data.nfts) {
          setRewards(res.data.nfts.map((n) => n.image));
        }
      } catch (err) {
        console.error("Failed to fetch NFTs:", err);
      }
    };

    fetchUserData();
    fetchBalance();
    fetchUserNFTs();
  }, []);

  
  // token actions unchanged
  const mintTokens = async () => {
    if (!window.ethereum) return alert("Please connect your wallet first!");

    if (totalScore <= 0) return alert("You have no earned tokens to mint!");

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(
        tokenAddress,
        CodeCraftTokenABI.abi,
        signer
      );

      const tx = await contract.mint(
        await signer.getAddress(),
        ethers.parseUnits(totalScore.toString(), 18)
      );

      await tx.wait();

      alert(`Successfully minted ${totalScore} CCT tokens!`);

      // Clear score after minting
      localStorage.setItem("totalScore", "0");
      setTotalScore(0);

      await fetchBalance();
    } catch (err) {
      console.error(" Minting failed:", err);
      alert("Minting failed! Check console for details.");
    }
  };

  const spendTokens = async (amount) => {
    if (!window.ethereum) return alert("Connect your wallet first!");
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(
        tokenAddress,
        CodeCraftTokenABI.abi,
        signer
      );

      const tx = await contract.transfer(
        gameTreasury,
        ethers.parseUnits(amount.toString(), 18)
      );
      await tx.wait();
      await fetchBalance();
      setTokens((prev) => prev - amount);
      return true;
    } catch (err) {
      console.error("❌ Token spend failed:", err);
      alert("Transaction failed! Check console for details.");
      return false;
    }
  };

  const getHealthDecay = (strength) => {
    const baseDecay = 10;
    const decayReduction = Math.floor(strength / 10) * 0.5;
    const decayPercent = Math.max(baseDecay - decayReduction, 5);
    return decayPercent;
  };

  const handleCharacterAction = async (char, type) => {
    if (!char.unlocked && type !== "unlock")
      return alert("Character is locked!");
    if (tokens < tokenCost) return alert("Not enough tokens!");

    const success = await spendTokens(tokenCost);
    if (!success) return;

    let updatedChar = { ...char };
    switch (type) {
      case "health":
        updatedChar.health = Math.min((char.health || 100) + 10, 100);
        break;
      case "strength":
        updatedChar.strength = Math.min((char.strength || 0) + 10, 100);
        updatedChar.rank =
          updatedChar.strength === 100 ? char.rank + 1 : char.rank;
        break;
      case "unlock":
        updatedChar.unlocked = true;
        break;
      default:
        break;
    }

    setCharacters((prev) =>
      prev.map((c) => (c.name === char.name ? updatedChar : c))
    );
    if (type === "unlock") {
      await axios.post(
        "http://localhost:5000/api/characters/unlock",
        { charName: char.name },
        { withCredentials: true }
      );
      alert(`🎉 ${char.name} unlocked!`);
    } else {
      await updateCharacterInDB(updatedChar);
    }
  };

  const handleNext = async () => {
    if (!selectedCharacter || !selectedCharacter.unlocked)
      return alert("Select an unlocked character!");
    if (!selectedLang) return alert("Select a language!");

    const selectedGameId = localStorage.getItem("selectedGameId");
    const gameSession = {
      gameId: selectedGameId,
      character: selectedCharacter.name,
      characterPath: selectedCharacter.path,
      characterPath: selectedCharacter.model,
      language: selectedLang,
    };
    localStorage.setItem("gameSession", JSON.stringify(gameSession));

    const decayPercent = getHealthDecay(selectedCharacter.strength);
    const updatedChar = {
      ...selectedCharacter,
      health: Math.max((selectedCharacter.health || 100) - decayPercent, 0),
    };

    setCharacters((prev) =>
      prev.map((c) => (c.name === updatedChar.name ? updatedChar : c))
    );
    await updateCharacterInDB(updatedChar);

    const gameRoutes = {
      1: "/BaseDefense3D",
      3: "/BugBustersArena",
      4: "/PlatformerQuiz",
    };
    const nextGamePath = gameRoutes[selectedGameId] || "/";
    navigate("/loading", { state: { nextGame: nextGamePath, gameSession } });
  };

  const scrollLeft = () =>
    carouselRef.current?.scrollBy({ left: -450, behavior: "smooth" });
  const scrollRight = () =>
    carouselRef.current?.scrollBy({ left: 450, behavior: "smooth" });

  useGSAP(() => {
    gsap.from(".slideDisplay", { x: 500, opacity: 0, duration: 1, delay: 0.2 });
    gsap.from(".slideDisplay2", {
      x: -500,
      opacity: 0,
      duration: 1,
      delay: 0.2,
    });
    gsap.from(".slideUpBar", { y: 500, opacity: 0, duration: 1, delay: 0.2 });
    gsap.from(".apperbtn1", { x: 900, opacity: 0, duration: 2, delay: 0.2 });
    gsap.from(".apperbtn2", { x: -900, opacity: 0, duration: 2, delay: 0.2 });
  });

  // ---- RENDER ----
  return (
    <div className="flex flex-col items-center min-h-screen bg-[#111] text-white font-sans pb-32">
      {/* Player Info */}
      <div className="playerDetail">
        <div className="player-border-corner-left">
          <div className="text-black font-[900] text-2xl">
            Player Name: {username || "Loading..."}
          </div>
          <div className="text-black font-[900] text-2xl">
            Wallet:{" "}
            {wallet
              ? `${wallet.slice(0, 6)}...${wallet.slice(-4)}`
              : "Loading..."}
          </div>
        </div>
        <div className="player-border-corner2">
          <div className="text-black font-[900] text-2xl mt-0 ml-45">
            Balance: <span>{balance}</span> CCT
          </div>
          <div className="text-black font-[900] text-2xl mt-1 ml-20">
            Total Token Earned: {totalScore} CCT
          </div>

          <button
            onClick={handleMint}
            className="px-6 py-2 mt-4 bg-green-600 text-white rounded-lg"
          >
            Mint Tokens
          </button>
        </div>
      </div>

      {/* Rewards + Language + Characters */}
      <div className="flex gap-8 mt-10">
        {/* Rewards + Language column (unchanged layout) */}
        <div>
          <div className="rewardContainer slideDisplay2 h-[300px] w-[700px] bg-[#393939] mb-2 rounded-xl overflow-hidden">
            <h1 className="text-center font-semibold text-xs p-2">Rewards</h1>
            <div className="flex gap-[10px] overflow-x-auto w-full max-w-[600px] m-10 no-scrollbar">
              {rewards.length > 0 ? (
                rewards.map((img, i) => (
                  <div
                    key={i}
                    className="rewardBlock min-w-[200px] min-h-[200px] bg-black rounded-[20px] flex justify-center items-center"
                  >
                    <img
                      src={img}
                      alt={`NFT Reward ${i + 1}`}
                      className="rounded-[15px] object-cover w-[180px] h-[180px]"
                    />
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-center w-full">
                  No rewards yet.
                </p>
              )}
            </div>
          </div>

          <div className="language-container slideDisplay2 min-h-[300px] min-w-[700px] bg-[#393939] rounded-xl overflow-hidden">
            <h1 className="text-center font-semibold text-xs p-2">
              Select Language
            </h1>
            {langList.map((lang, i) => (
              <div
                key={i}
                className={`language m-2 p-2 rounded cursor-pointer ${
                  selectedLang === lang.langName
                    ? "bg-yellow-500 text-black"
                    : "bg-[#292929] hover:bg-[#1a1a1a]"
                }`}
                onClick={() => setSelectedLang(lang.langName)}
              >
                {lang.langName}
              </div>
            ))}
          </div>
        </div>

        {/* Character carousel controls */}
        <button
          onClick={scrollLeft}
          className="px-3 py-2 font-bold rounded hover:bg-yellow-500"
        >
          ⬅
        </button>

        <div
          ref={carouselRef}
          className="slideDisplay flex gap-5 overflow-x-auto py-5 max-w-[440px] no-scrollbar"
        >
          {characters.map((char, i) => {
            const selectedIndex = characters.findIndex(
              (c) => c.name === selectedCharacter?.name
            );
            const isVisible =
              selectedIndex === -1 ? i < 2 : Math.abs(i - selectedIndex) < 2;

            return (
              <div
                key={i}
                onClick={() => setSelectedCharacter(char)}
                className={`character-card box-border flex-none w-[435px] h-[535px] rounded-xl cursor-pointer overflow-hidden transition-transform duration-300 hover:-translate-y-1 group ${
                  selectedCharacter?.name === char.name
                    ? "ring-4 ring-yellow-400"
                    : ""
                } ${!char.unlocked ? "opacity-50" : ""}`}
                style={{ boxSizing: "border-box" }}
              >
                {/* 3D view area — fixed sizes to avoid resize loops */}
                <div
                  className="w-full flex justify-center items-center"
                  style={{ height: 420, overflow: "hidden" }}
                >
                  {/* inside characters.map, replace the Canvas-render block with this */}
                  {isVisible && char.Component ? (
                    <Canvas camera={{ position: [0, 0.3, 3] }}>
                      <ambientLight intensity={0.7} />
                      <directionalLight intensity={2} position={[5, 5, 5]} />
                      <Suspense fallback={null}>
                        <char.Component scale={2} position={[0, -2.3, 0]} />
                      </Suspense>
                      <OrbitControls enablePan={false} enableZoom={false} />
                    </Canvas>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-gray-400">Preview unavailable</div>
                    </div>
                  )}
                </div>

                {/* label / buttons area (fixed height) */}
                {/* label / buttons area (fixed height) */}
                <div className="character-info flex flex-col justify-center items-center text-white">
                  <div className="text-center mt-1 font-bold">{char.name}</div>

                  {/* HEALTH BAR */}
                  <label className="mt-1 text-sm">Health</label>
                  <div className="w-full h-4 bg-gray-800 rounded overflow-hidden mb-1">
                    <div
                      className="h-full bg-red-600 transition-all duration-300"
                      style={{ width: `${char.health || 100}%` }}
                    ></div>
                  </div>

                  {/* STRENGTH BAR */}
                  <label className="text-sm">Strength</label>
                  <div className="w-full h-4 bg-gray-800 rounded overflow-hidden mb-2">
                    <div
                      className="h-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${char.strength || 0}%` }}
                    ></div>
                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCharacterAction(char, "health");
                      }}
                      className="m-1 px-3 py-1 rounded bg-yellow-400 font-bold text-black"
                      disabled={tokens < tokenCost || char.health >= 100}
                    >
                      Recover
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCharacterAction(char, "strength");
                      }}
                      className="m-1 px-3 py-1 rounded bg-yellow-400 font-bold text-black"
                      disabled={tokens < tokenCost || char.strength >= 100}
                    >
                      Upgrade
                    </button>

                    {/* 🔥 FIRST CHARACTER NEVER SHOWS BUY BUTTON */}
                    {char.name !== initialCharacters[0].name && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCharacterAction(char, "unlock");
                        }}
                        className="m-1 px-3 py-1 rounded font-bold bg-yellow-400 text-black"
                      >
                        {char.unlocked ? "Unlocked" : "Buy / Unlock"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={scrollRight}
          className="px-3 py-2 font-bold rounded hover:bg-yellow-500"
        >
          ➡
        </button>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="slideUpBar w-full h-24 px-5 py-2 bg-black/70 fixed bottom-0 flex justify-between items-center">
        <button
          onClick={() => window.history.back()}
          className="backbtn apperbtn1 rounded bg-yellow-400 font-bold text-black"
        >
          ⬅ BACK
        </button>
        <button
          onClick={mintTokens}
          className="mintbtn rounded bg-green-400 hover:bg-green-500 font-bold text-black px-6 py-2 shadow-lg transition"
        >
          MINT TOKEN
        </button>
        

        <button
          onClick={handleNext}
          className="nextbtn apperbtn2 rounded bg-yellow-400 font-bold text-black"
        >
          NEXT ➡
        </button>
      </div>
    </div>
  );
}
