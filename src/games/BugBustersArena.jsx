import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import "./BugBustersArena.css";
import CodeCraftTokenABI from "c:/ethereum_project/smart-contract/artifacts/contracts/CCTtoken.sol/CodeCraftToken.json";
import { ethers } from "ethers";
import axios from "axios";
import { QUESTION_BANK } from "../constants/index.js";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment } from "@react-three/drei";
import Mutant from "../components/Mutant.jsx";

// Hero Components
import Hero1 from "../components/Hero1.jsx"; // adjust path if needed
import Hero2 from "../components/Hero2.jsx"; // adjust path if needed
import BattleArena from "../components/BBABattleGround.jsx";

const tokenAddress = "0x6Ac947d10E8Bcac13AB61Af083d54d6E8dC07C32";

const VILLAINS = [
  { id: 1, name: "Syntax Serpent", color: "#7f1d1d", baseHP: 80 },
  { id: 2, name: "NullPointer", color: "#4c1d95", baseHP: 100 },
  { id: 3, name: "Memory Leech", color: "#92400e", baseHP: 120 },
];

const HERO_COMPONENTS = {
  cybro2_0: Hero1,
  speedo: Hero2,
};

const LEVELS = {
  1: {
    difficulty: "easy",
    villainMultiplier: 1,
    enemyDamage: [5, 8],
    hitsToDefeat: 3,
  },
  2: {
    difficulty: "medium",
    villainMultiplier: 1.3,
    enemyDamage: [6, 10],
    hitsToDefeat: 4,
  },
  3: {
    difficulty: "hard",
    villainMultiplier: 1.5,
    enemyDamage: [8, 12],
    hitsToDefeat: 5,
  },
};

export default function BugBustersArena() {
  const location = useLocation();

  // ---------------- State ----------------
  const [playerHP, setPlayerHP] = useState(100);
  const [playerMaxHP, setPlayerMaxHP] = useState(100);
  const [playerStrength, setPlayerStrength] = useState(0);
  const [PlayerComp, setPlayerComp] = useState(() => Hero1);

  const [enemyIndex, setEnemyIndex] = useState(0);
  const [enemyHP, setEnemyHP] = useState(VILLAINS[0].baseHP);
  const [enemyMaxHP, setEnemyMaxHP] = useState(VILLAINS[0].baseHP);

  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [awaitingAnswer, setAwaitingAnswer] = useState(true);

  // These are the mode strings passed to Hero components
  const [playerMode, setPlayerMode] = useState("idle"); // "idle"|"attack"|"death"
  const [enemyMode, setEnemyMode] = useState("idle");

  // triggers force replay when incremented
  const [playerTrigger, setPlayerTrigger] = useState(0);
  const [enemyTrigger, setEnemyTrigger] = useState(0);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [roundHits, setRoundHits] = useState(0);
  const [level, setLevel] = useState(1);
  const [overlay, setOverlay] = useState(null);
  const [currentLang, setCurrentLang] = useState("JavaScript");
  const [wallet, setWallet] = useState(null);
  const [signer, setSigner] = useState(null);

  const currentVillain = VILLAINS[enemyIndex];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------------- Load Hero & Wallet ----------------
  useEffect(() => {
    const gameSession =
      location.state?.gameSession ||
      JSON.parse(localStorage.getItem("gameSession"));
    console.log("Game session:", gameSession);
    console.log("Selected hero:", gameSession?.character);
    console.log(
      "Hero exists in HERO_COMPONENTS:",
      HERO_COMPONENTS[gameSession?.character]
    );

    if (gameSession?.character && HERO_COMPONENTS[gameSession.character]) {
      setPlayerComp(() => HERO_COMPONENTS[gameSession.character]);
      fetchCharacterStats(gameSession.character);
    }

    if (gameSession?.language) setCurrentLang(gameSession.language);

    const loadWallet = async () => {
      const walletAddress = localStorage.getItem("walletAddress");
      if (walletAddress && window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signerInstance = await provider.getSigner();
        setWallet(walletAddress);
        setSigner(signerInstance);
      }
    };
    loadWallet();
  }, []);

  const fetchCharacterStats = async (charName) => {
    try {
      const res = await axios.get("http://localhost:5000/api/characters", {
        withCredentials: true,
      });
      const charData = res.data.characters.find(
        (c) => c.character_name === charName
      );
      if (charData) {
        setPlayerHP(charData.health || 100);
        setPlayerMaxHP(charData.health || 100);
        setPlayerStrength(charData.strength || 0);
      }
    } catch (err) {
      console.error("❌ Failed to fetch character stats:", err);
    }
  };

  // ---------------- Health & Game Persistence ----------------
  const getHealthDecay = (strength) => 10 - Math.min(strength / 10, 5);

  const applyHealthDecay = async () => {
    const decayPercent = getHealthDecay(playerStrength);
    const newHP = Math.max(playerHP - (playerMaxHP * decayPercent) / 100, 0);
    setPlayerHP(newHP);
    await saveCharacterHealth(newHP);
  };

  const saveCharacterHealth = async (newHP) => {
    if (!PlayerComp) return;
    try {
      await axios.post(
        "http://localhost:5000/api/character/update",
        {
          character_name: PlayerComp.name,
          health: Math.round(newHP),
          strength: playerStrength,
          unlocked: true,
          rank: 0,
        },
        { withCredentials: true }
      );
    } catch (err) {
      console.error("❌ Failed to update character health:", err);
    }
  };

  const saveGameStatus = async () => {
    if (!PlayerComp || !currentLang) return;
    try {
      await axios.post(
        "http://localhost:5000/api/game/end",
        {
          character_name: PlayerComp.name || "Unknown",
          language_name: currentLang,
          score,
          health: playerHP,
          strength: playerStrength,
        },
        { withCredentials: true }
      );
    } catch (err) {
      console.error("❌ Failed to save game status:", err);
    }
  };

  // ---------------- Quiz Logic ----------------
  const nextQuestion = () => {
    const difficulty = LEVELS[level]?.difficulty || "easy";
    const langQuestions = QUESTION_BANK[currentLang] || [];
    const filtered = langQuestions.filter((q) => q.difficulty === difficulty);
    const randomQ = filtered[Math.floor(Math.random() * filtered.length)];
    setCurrentQuestion(
      randomQ || {
        question: "No questions available",
        options: [],
        correct: "",
      }
    );
    setAwaitingAnswer(true);
  };

  // ---------------- Animations (triggers) ----------------
  // When correct: player attack, enemy death (short delay), increment triggers to force replay
  const triggerPlayerAttack = () => {
    setPlayerMode("attack");
    setPlayerTrigger((t) => t + 1); // this forces Hero1 to replay even if mode is unchanged later
    // enemy hurt/death slightly later
    setTimeout(() => {
      setEnemyMode("death");
      setEnemyTrigger((t) => t + 1);
    }, 10); // small offset
  };

  // When wrong: enemy attack, player death (or hurt)
  const triggerEnemyAttack = () => {
    setEnemyMode("attack");
    setEnemyTrigger((t) => t + 1);
    setTimeout(() => {
      setPlayerMode("death");
      setPlayerTrigger((t) => t + 1);
    }, 10);
  };

  // ---------------- Token mint / NFT code unchanged ----------------
  const mintCCT = async (amount) => {
    if (!signer || !wallet) return Swal.fire("⚠️ Wallet not connected!");
    try {
      const tokenContract = new ethers.Contract(
        tokenAddress,
        CodeCraftTokenABI.abi,
        signer
      );
      const tx = await tokenContract.mint(
        wallet,
        ethers.parseUnits(amount.toString(), 18)
      );
      await tx.wait();
      Swal.fire(
        "🎉 Tokens Minted!",
        `${amount} CCT successfully minted!`,
        "success"
      );
    } catch (err) {
      console.error("❌ Error minting CCT:", err);
      Swal.fire(
        "❌ Error",
        "CCT mint failed. Check console for details.",
        "error"
      );
    }
  };

  const mintCertificateNFT = async () => {
    try {
      const playerName =
        JSON.parse(localStorage.getItem("gameSession"))?.username || "Player";
      const course = currentLang || "CodeCraft Training";
      const date = new Date().toLocaleDateString();

      Swal.fire({
        title: "⏳ Minting your NFT...",
        text: "Please wait while the transaction completes on Sepolia.",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      const res = await axios.post(
        "http://localhost:5000/api/nft/mint-certificate",
        { name: playerName, course, date },
        { withCredentials: true }
      );

      Swal.close();

      const { success, contractAddress, tokenId, txHash } = res.data || {};

      if (success) {
        Swal.fire({
          title: "🎉 NFT Certificate Minted!",
          html: `
            <p><b>Contract:</b> ${contractAddress}
              <button style="font-size:12px;margin-left:6px;" onclick="navigator.clipboard.writeText('${contractAddress}')">📋 Copy</button>
            </p>
            <p><b>Token ID:</b> ${tokenId ?? "1"}</p>
            <p>To view your NFT in MetaMask:</p>
            <ul style="text-align:left;font-size:14px;">
              <li>➡️ Open MetaMask → NFTs tab → Import NFT</li>
              <li>Paste the above contract & token ID</li>
            </ul>
            <p style="font-size:12px;color:gray;">TX: <a href="https://sepolia.etherscan.io/tx/${txHash}" target="_blank">${txHash}</a></p>
          `,
          icon: "success",
          confirmButtonText: "Got it!",
        });
      } else {
        Swal.fire("❌ NFT mint failed", "Check console for details", "error");
        console.error("🔴 Backend mint failure:", res.data);
      }
    } catch (err) {
      console.error("🔥 NFT Mint Error:", err);
      Swal.fire("❌ Minting NFT failed", "See console for details", "error");
    }
  };

  // ---------------- Handle Q&A Combat ----------------
  const handleAnswer = async (choice) => {
    if (!awaitingAnswer || !currentQuestion) return;
    setAwaitingAnswer(false);

    if (choice === currentQuestion.correct) {
      // correct → player attack & enemy hurt/death
      triggerPlayerAttack();

      const dmg =
        Math.floor(15 * LEVELS[level].villainMultiplier) +
        Math.floor(Math.random() * 5);
      const newHP = clamp(enemyHP - dmg, 0, enemyMaxHP);
      setEnemyHP(newHP);
      setScore((s) => s + 50 + combo * 10);
      setCombo((c) => c + 1);
      setRoundHits((h) => h + 1);

      if (newHP <= 0 || roundHits + 1 >= LEVELS[level].hitsToDefeat) {
        await mintCCT(LEVELS[level].hitsToDefeat);
        await saveGameStatus();
        await applyHealthDecay();

        const nextEnemyIndex = (enemyIndex + 1) % VILLAINS.length;
        const nextLevel =
          level + 1 <= Object.keys(LEVELS).length ? level + 1 : level;

        if (nextEnemyIndex === 0 && level === Object.keys(LEVELS).length) {
          await mintCertificateNFT();
          setOverlay({
            title: "🏆 Victory!",
            text: `All levels cleared! NFT Certificate Minted!`,
          });
        } else {
          setEnemyIndex(nextEnemyIndex);
          setEnemyMaxHP(VILLAINS[nextEnemyIndex].baseHP);
          setEnemyHP(VILLAINS[nextEnemyIndex].baseHP);
          setLevel(nextLevel);
          setOverlay({
            title: `Level ${nextLevel}`,
            text: "New villain ahead!",
          });
          setTimeout(() => setOverlay(null), 1500);
        }
        nextQuestion();
      } else setTimeout(nextQuestion, 600);
    } else {
      // wrong → enemy attack & player hurt/death
      triggerEnemyAttack();

      const [minDmg, maxDmg] = LEVELS[level].enemyDamage;
      const dmg = minDmg + Math.floor(Math.random() * (maxDmg - minDmg + 1));
      const newHP = clamp(playerHP - dmg, 0, playerMaxHP);
      setPlayerHP(newHP);
      setCombo(0);

      if (newHP <= 0)
        setOverlay({
          title: "💀 Defeat",
          text: `Your code was corrupted! Score: ${score}`,
        });
      else setTimeout(nextQuestion, 800);
    }
  };

  const resetGame = () => {
    setPlayerHP(playerMaxHP);
    setEnemyIndex(0);
    setEnemyHP(VILLAINS[0].baseHP);
    setScore(0);
    setCombo(0);
    setRoundHits(0);
    setLevel(1);
    setOverlay(null);
    nextQuestion();
  };

  useEffect(() => nextQuestion(), [enemyIndex, level]);

  // ---------------- Render ----------------
  return (
    <div className="bba-body">
      <h2 className="bba-title">Bug Busters Arena - Level {level}</h2>

      <div className="bba-arena">
        <div className="panel-arena">
          <Canvas camera={{ position: [0, 1, 10], fov: 55 }}>
            <ambientLight intensity={0.6} />
            <directionalLight position={[5, 10, 5]} intensity={1} castShadow />
            <Environment
              files="/img/bugBaster.jpg"
              rotation={[0, Math.PI / 10, 0]}
              background
            />

            <BattleArena
              position={[0, -2, 0]}
              scale={[1, 1, 1]}
              rotation={[0, Math.PI / 10, 0]}
            />

            {/* PLAYER */}
            <PlayerComp
              position={[3, 0, 6.5]}
              rotation={[0, -Math.PI / 2, 0]}
              mode={playerMode}
              trigger={playerTrigger}
            />

            <Mutant
              position={[-3, 0, 6.5]}
              rotation={[0, Math.PI / 2, 0]}
              mode={
                enemyMode === "death"
                  ? "die"
                  : enemyMode === "attack"
                  ? "jump"
                  : "walk"
              }
              trigger={enemyTrigger}
            />

            <OrbitControls
              enableZoom={false}
              enablePan={false}
              enableRotate={false}
            />
          </Canvas>
        </div>

        <div className="bba-center">
          <div className="panel-qna">
            <div className="question">
              {currentQuestion?.question || "Loading..."}
            </div>
            <div className="choices">
              {currentQuestion?.options?.map((opt, i) => (
                <button
                  key={i}
                  className="choice"
                  onClick={() => handleAnswer(opt)}
                  disabled={!awaitingAnswer}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="panel-score small">
            <div>Score: {score}</div>
            <div>Health: {Math.round(playerHP)}%</div>
            <div className="bba-footer">
              <button onClick={nextQuestion}>Next Question</button>
              <button onClick={resetGame}>Reset</button>
            </div>
          </div>
        </div>
      </div>

      {overlay && (
        <div className="overlay">
          <div className="dialog">
            <h2>{overlay.title}</h2>
            <p>{overlay.text}</p>
            <button onClick={resetGame}>Play Again</button>
          </div>
        </div>
      )}
    </div>
  );
}
