import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import CodeQuestion from "../components/questionBank/CodeQuestion";
import { addScore } from "../utils/scoreManager";
import NFTModal from "../components/NFTModal";

const PlatformerQuiz = ({ selectedHero }) => {
  const mountRef = useRef(null);
  const mixerRef = useRef(null);

  const [gameState, setGameState] = useState("menu");
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(100);
  const [platformCount, setPlatformCount] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [showControls, setShowControls] = useState(true);
  const session = JSON.parse(localStorage.getItem("gameSession"));
  const selectedLanguage = session?.language || "javascript";
  const lastPlatformRef = useRef(null);
  const unsolvedQuestionsRef = useRef([...QUESTION_POOL]);
  const solvedQuestionsRef = useRef([]);
  const [mintedNFT, setMintedNFT] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const gameRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    player: null,
    platforms: [],
    enemies: [],
    keys: {},
    velocity: new THREE.Vector3(),
    isJumping: false,
    canJump: true,
    animationId: null,
    currentEnemy: null,
    inCombat: false,
    hurtTime: 0,
    cameraOffset: new THREE.Vector3(0, 5, 10),
    standingPlatform: null, // <- added to track which platform player is on
  });

  const QUESTION_POOL = [
    {
      q: "Write a function sum(a, b) that returns a + b",
      input: "2,3",
      test: (output) => parseInt(output.trim()) === 5,
      concepts: ["functions", "arithmetic"],
    },
    {
      q: "Write a function factorial(n) that returns factorial of n",
      input: "5",
      test: (output) => parseInt(output.trim()) === 120,
      concepts: ["loops", "recursion"],
    },
    {
      q: "Write a function reverseString(s) that reverses a string",
      input: `"hello"`,
      test: (output) => output.trim() === "olleh",
      concepts: ["strings", "loops"],
    },
    {
      q: "Write a function isPrime(n) that returns true if n is prime",
      input: "7",
      test: (output) => output.trim() === "true",
      concepts: ["math", "conditions"],
    },
    // Add more questions here...
  ];

  const heroPath =
    selectedHero ||
    JSON.parse(localStorage.getItem("gameSession"))?.characterPath ||
    "/models/hero1/cybro2_0.glb";

  const loadMutant = (position, onLoad) => {
    const loader = new GLTFLoader();
    loader.load("/models/zombie1/mutant.glb", (gltf) => {
      const mutant = gltf.scene;
      mutant.scale.set(1.5, 1.5, 1.5);
      mutant.position.copy(position);

      mutant.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });

      mutant.userData.alive = true;
      onLoad(mutant);
    });
  };

  const pickRandomQuestion = () => {
    if (unsolvedQuestionsRef.current.length === 0) return null;
    const idx = Math.floor(Math.random() * unsolvedQuestionsRef.current.length);
    const question = unsolvedQuestionsRef.current[idx];
    unsolvedQuestionsRef.current.splice(idx, 1); // remove from unsolved pool
    return question;
  };

  const mintCertificate = async () => {
    try {
      const res = await fetch(
        "http://localhost:5000/api/nft/mint-certificate",
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            course: "Solidity Basics",
            date: new Date().toISOString().split("T")[0],
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Minting failed");

      setMintedNFT(data);
      setModalOpen(true);
    } catch (err) {
      console.error(err);
      alert("NFT minting failed. Check console for details.");
    }
  };
 
  useEffect(() => {
    if (gameState !== "playing") return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 30, 100);

    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    mountRef.current.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(20, 30, 20);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -50;
    directionalLight.shadow.camera.right = 50;
    directionalLight.shadow.camera.top = 50;
    directionalLight.shadow.camera.bottom = -50;
    scene.add(directionalLight);

    gameRef.current.scene = scene;
    gameRef.current.camera = camera;
    gameRef.current.renderer = renderer;
    gameRef.current.platforms = [];
    gameRef.current.enemies = [];
    gameRef.current.keys = {};
    gameRef.current.velocity.set(0, 0, 0);
    gameRef.current.isJumping = false;
    gameRef.current.canJump = true;
    gameRef.current.inCombat = false;
    gameRef.current.hurtTime = 0;
    gameRef.current.currentEnemy = null;

    // Load hero
    const loader = new GLTFLoader();
    loader.load(
      heroPath,
      (gltf) => {
        const player = gltf.scene;
        player.scale.set(1.5, 1.5, 1.5);
        player.position.set(0, 1, 10);

        // Enable shadows
        player.traverse((n) => {
          if (n.isMesh) {
            n.castShadow = true;
            n.receiveShadow = true;
          }
        });

        scene.add(player);

        camera.position.set(
          player.position.x,
          player.position.y + 5,
          player.position.z - 10 // behind the player
        );

        camera.lookAt(player.position);

        gameRef.current.player = player;

        // ---------------------------
        // Animation Mixer Setup
        // ---------------------------
        const mixer = new THREE.AnimationMixer(player);
        mixerRef.current = mixer;

        const clips = {};
        gltf.animations.forEach((clip) => {
          const name = clip.name.toLowerCase();
          const anim = mixer.clipAction(clip);

          clips[name] = anim;

          if (!name.includes("idle")) {
            anim.setLoop(THREE.LoopOnce);
            anim.clampWhenFinished = true;
          }
        });

        gameRef.current.heroAnims = clips;

        // Play animation with fade
        gameRef.current.playHeroAnim = (name) => {
          name = name.toLowerCase();
          const anim = clips[name];
          if (!anim) return;

          // Fade out everything except current animation
          Object.values(clips).forEach((a) => {
            if (a !== anim) a.fadeOut(0.2);
          });

          anim.reset().fadeIn(0.2).play();

          // After non-idle animation → go back to idle
          if (!name.includes("idle")) {
            mixer.addEventListener("finished", () => {
              const idle = clips["idle"];
              if (idle) idle.reset().fadeIn(0.2).play();
            });
          }
        };

        // 👉 Start with idle animation
        if (clips["idle"]) {
          clips["idle"].play();
        }
      },
      undefined,
      (err) => console.error("Failed loading hero model:", err)
    );

    // Create initial platforms
    for (let i = 0; i < 20; i++) {
      const platform = createPlatform(i, gameRef.current.platforms);
      scene.add(platform);
      gameRef.current.platforms.push(platform);
    }

    const handleKeyDown = (e) => {
      gameRef.current.keys[e.key.toLowerCase()] = true;
      if (
        e.key === " " &&
        gameRef.current.canJump &&
        !gameRef.current.inCombat
      ) {
        gameRef.current.velocity.y = 0.3;
        gameRef.current.isJumping = true;
        gameRef.current.canJump = false;
      }
    };
    const handleKeyUp = (e) => {
      gameRef.current.keys[e.key.toLowerCase()] = false;
    };
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("resize", handleResize);

    setTimeout(() => setShowControls(false), 5000);

    let previousTime = performance.now();

    // ---------- ANIMATE LOOP ----------
    const animate = () => {
      gameRef.current.animationId = requestAnimationFrame(animate);
      const currentTime = performance.now();
      const delta = (currentTime - previousTime) / 1000;
      previousTime = currentTime;

      if (mixerRef.current) mixerRef.current.update(delta);

      const { player, keys, velocity, platforms, enemies, camera } =
        gameRef.current;

      // ✅ Now this works (platforms exists)
      //animatePlatforms(platforms, currentTime * 0.001);

      if (!player) return;

      // Hurt effect
      if (gameRef.current.hurtTime > 0) {
        gameRef.current.hurtTime--;
        player.traverse((n) => {
          if (n.isMesh)
            n.material.color.setHex(
              gameRef.current.hurtTime % 10 < 5 ? 0xff0000 : 0x00ff00
            );
        });
      }

      if (!gameRef.current.inCombat) {
        // Movement
        const speed = 0.15;
        velocity.x =
          keys["a"] || keys["arrowleft"]
            ? -speed
            : keys["d"] || keys["arrowright"]
            ? speed
            : velocity.x * 0.8;
        velocity.z =
          keys["w"] || keys["arrowup"]
            ? -speed
            : keys["s"] || keys["arrowdown"]
            ? speed
            : velocity.z * 0.8;
        if (
          gameRef.current.isJumping &&
          gameRef.current.activeAnim !== "jump"
        ) {
          gameRef.current.playHeroAnim("jump");
        }

        // Character rotation based on movement direction
        // ---------- ANIMATION CONTROL FIX ----------
        let moving = false;

        // WALK LEFT
        if (keys["a"] || keys["arrowleft"]) {
          player.rotation.y = -Math.PI / 2;
          moving = true;
        }

        // WALK RIGHT
        if (keys["d"] || keys["arrowright"]) {
          player.rotation.y = Math.PI / 2;
          moving = true;
        }

        // WALK FORWARD (towards camera)
        if (keys["s"] || keys["arrowdown"]) {
          player.rotation.y = -Math.PI / 4;
          moving = true;
        }

        // WALK BACKWARD
        if (keys["w"] || keys["arrowup"]) {
          player.rotation.y = Math.PI / 4;
          moving = true;
        }

        // PLAY WALK
        if (moving && !gameRef.current.isJumping) {
          if (gameRef.current.activeAnim !== "walk") {
            gameRef.current.playHeroAnim("walk");
            gameRef.current.activeAnim = "walk";
          }
        }

        // PLAY JUMP
        if (gameRef.current.isJumping) {
          if (gameRef.current.activeAnim !== "jump") {
            gameRef.current.playHeroAnim("jump");
            gameRef.current.activeAnim = "jump";
          }
        }

        // PLAY IDLE
        if (!moving && !gameRef.current.isJumping) {
          if (gameRef.current.activeAnim !== "idle") {
            gameRef.current.playHeroAnim("idle");
            gameRef.current.activeAnim = "idle";
          }
        }
        velocity.y -= 0.015; // gravity

        player.position.add(velocity);

        // Collision check (smooth)
        checkPlatformCollision(player, platforms);
        checkEnemyCollision(player, enemies);

        // Fall off map
        if (player.position.y < -20) {
          setHp((prev) => {
            const newHp = Math.max(0, prev - 20);
            if (newHp <= 0) endGame();
            return newHp;
          });
          const lastPlatform = platforms[Math.max(0, platformCount)];
          player.position.copy(lastPlatform.position);
          player.position.y += 2;
          velocity.set(0, 0, 0);
        }

        // Generate new platforms
        if (
          player.position.distanceTo(platforms[platforms.length - 1].position) <
          30
        ) {
          for (let i = 0; i < 5; i++) {
            const platform = createPlatform(platforms.length, platforms);
            scene.add(platform);
            platforms.push(platform);
          }
        }

        // Remove far platforms
        platforms.forEach((platform, index) => {
          if (
            platform.position.distanceTo(player.position) > 50 &&
            index < platformCount - 5
          ) {
            scene.remove(platform);
          }
        });
      }

      enemies.forEach((enemy) => {
        if (!enemy.userData.alive) return;

        enemy.rotation.y += 0.01;
        enemy.position.y += Math.sin(Date.now() * 0.005) * 0.002;
      });

      // Camera follow smoothly
      const targetCameraPos = player.position
        .clone()
        .add(gameRef.current.cameraOffset);
      camera.position.lerp(targetCameraPos, 0.1);
      camera.lookAt(player.position);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("resize", handleResize);
      if (gameRef.current.animationId)
        cancelAnimationFrame(gameRef.current.animationId);
      if (mountRef.current && renderer.domElement)
        mountRef.current.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, [gameState, heroPath]);

  // ---------------- PLATFORM CREATION ----------------
  const createPlatform = (index, existingPlatforms) => {
    const group = new THREE.Group();

    // ----------------------------
    // PLATFORM MESH (simple slab)
    // ----------------------------
    const geo = new THREE.BoxGeometry(4, 1, 4);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x444444,
      metalness: 0.2,
      roughness: 0.7,
    });

    const platformMesh = new THREE.Mesh(geo, mat);
    platformMesh.castShadow = true;
    platformMesh.receiveShadow = true;
    platformMesh.position.y = 0.5;

    group.add(platformMesh);

    // ----------------------------
    // COLLIDER (invisible)
    // ----------------------------
    const colGeo = new THREE.BoxGeometry(4, 1, 4);
    const colMat = new THREE.MeshBasicMaterial({ visible: false });
    const collider = new THREE.Mesh(colGeo, colMat);
    collider.position.y = 0.5;
    group.add(collider);

    group.userData.collider = collider;

    // ----------------------------
    // PLATFORM POSITIONING
    // ----------------------------
    if (index === 0) {
      group.position.set(0, 0, 0);
    } else {
      const prev = existingPlatforms[index - 1];
      const angle = (Math.random() - 0.5) * Math.PI * 0.5;
      const distance = 4 + Math.random() * 3;
      const heightChange = (Math.random() - 0.3) * 2;

      group.position.set(
        prev.position.x + Math.sin(angle) * distance,
        prev.position.y + heightChange,
        prev.position.z + Math.cos(angle) * distance
      );
    }

    // ----------------------------
    // ENEMY SPAWN (same as before)
    // ----------------------------
    if (index > 0 && index % 5 === 0 && gameRef.current.scene) {
      loadMutant(
        group.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
        (mutantObj) => {
          mutantObj.userData.platform = group;
          gameRef.current.scene.add(mutantObj);
          gameRef.current.enemies.push(mutantObj);
          spawnEnemyEffect(mutantObj.position);
        }
      );
    }

    group.userData.index = index;

    return group;
  };

  // ---------------- COLLISION FIX ----------------
  // ---------------- COLLISION FIX ----------------
  const checkPlatformCollision = (player, platforms) => {
    const playerBox = new THREE.Box3().setFromObject(player);
    let onPlatform = false;

    for (let platform of platforms) {
      const collider = platform.userData.collider;
      if (!collider) continue;

      const box = new THREE.Box3().setFromObject(collider);
      const platformTop = box.max.y;

      if (gameRef.current.velocity.y <= 0) {
        const withinX =
          playerBox.max.x > box.min.x && playerBox.min.x < box.max.x;
        const withinZ =
          playerBox.max.z > box.min.z && playerBox.min.z < box.max.z;
        const buffer = 0.3;
        const playerBottom = playerBox.min.y;

        if (
          withinX &&
          withinZ &&
          playerBottom >= platformTop - buffer &&
          playerBottom <= platformTop + buffer
        ) {
          player.position.y = platformTop + 0.2;
          gameRef.current.velocity.y = 0;
          gameRef.current.isJumping = false;
          gameRef.current.canJump = true;
          onPlatform = true;

          // ✅ Increment score only once per platform
          if (lastPlatformRef.current !== platform) {
            const newScore = addScore(1); // update scoreManager
            setScore(newScore); // optional, for immediate UI sync
            lastPlatformRef.current = platform;
          }

          break;
        }
      }
    }

    // Reset last platform if player is in air
    if (!onPlatform) lastPlatformRef.current = null;

    return onPlatform;
  };

  const checkEnemyCollision = (player, enemies) => {
    if (gameRef.current.inCombat) return;

    const playerBox = new THREE.Box3().setFromObject(player);

    for (let enemy of enemies) {
      if (!enemy.userData.alive) continue;

      const box = new THREE.Box3().setFromObject(enemy);

      if (playerBox.intersectsBox(box)) {
        // Enter combat
        gameRef.current.inCombat = true;
        gameRef.current.currentEnemy = enemy;

        // Assign a random unsolved question
        const question = pickRandomQuestion();
        if (!question) {
          console.log("All questions solved!");
          endGame(); // triggers NFT mint
          return true;
        }

        setCurrentQuestion(question);

        return true;
      }
    }
    return false;
  };

  const spawnEnemyEffect = (pos) => {
    const particles = new THREE.Group();

    for (let i = 0; i < 20; i++) {
      const geo = new THREE.SphereGeometry(0.05);
      const mat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
      const p = new THREE.Mesh(geo, mat);

      p.position.copy(pos);
      p.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 0.2,
        Math.random() * 0.3,
        (Math.random() - 0.5) * 0.2
      );

      particles.add(p);
    }

    gameRef.current.scene.add(particles);

    let life = 60;
    const animateParticles = () => {
      if (life <= 0) {
        gameRef.current.scene.remove(particles);
        return;
      }

      life--;
      particles.children.forEach((p) => {
        p.position.add(p.velocity);
      });

      requestAnimationFrame(animateParticles);
    };

    animateParticles();
  };

  const handleCodeSubmit = (success) => {
    const { currentEnemy } = gameRef.current;
    if (!currentEnemy) return;

    if (success) {
      // Enemy defeated
      currentEnemy.userData.alive = false;
      gameRef.current.scene.remove(currentEnemy);
      gameRef.current.inCombat = false;
      gameRef.current.currentEnemy = null;

      // Mark question as solved
      if (currentQuestion) {
        solvedQuestionsRef.current.push(currentQuestion);
        setCurrentQuestion(null);
      }

      // Update score
      setScore((prev) => prev + 50);
      addScore(50);

      // Check if all questions are solved
      if (unsolvedQuestionsRef.current.length === 0) {
        console.log("All questions solved! Minting NFT...");
        endGame(); // triggers NFT mint
      }
    } else {
      // Wrong answer: push player back & hurt
      setFeedback("Wrong! Enemy pushes you! ❌");

      const push = new THREE.Vector3()
        .subVectors(gameRef.current.player.position, currentEnemy.position)
        .normalize()
        .multiplyScalar(2);
      gameRef.current.player.position.add(push);
      gameRef.current.velocity.y = 0.2;
      gameRef.current.hurtTime = 30;

      setHp((prev) => {
        const newHp = Math.max(0, prev - 15);
        if (newHp <= 0) endGame();
        return newHp;
      });

      setTimeout(() => {
        gameRef.current.inCombat = false;
        gameRef.current.currentEnemy = null;
        setCurrentQuestion(null);
        setSelectedAnswer(null);
        setFeedback("");
      }, 1500);
    }
  };

  // ---------------- GAME LOGIC ----------------
  const handleAnswer = (answerIndex) => {
    if (!gameRef.current.currentEnemy) return;
    setSelectedAnswer(answerIndex);
    const isCorrect = answerIndex === currentQuestion.correct;

    if (isCorrect) {
      const newScore = addScore(50);
      setScore(newScore);
      setFeedback("Correct! Enemy defeated! 🎯");
      setTimeout(() => {
        const enemy = gameRef.current.currentEnemy;
        enemy.userData.alive = false;
        gameRef.current.scene.remove(enemy);

        setScore((prev) => prev + 50);
        gameRef.current.inCombat = false;
        gameRef.current.currentEnemy = null;
        setCurrentQuestion(null);
        setSelectedAnswer(null);
        setFeedback("");
      }, 1000);
    } else {
      setFeedback("Wrong! Enemy pushes you! ❌");

      const push = new THREE.Vector3()
        .subVectors(
          gameRef.current.player.position,
          gameRef.current.currentEnemy.position
        )
        .normalize()
        .multiplyScalar(2);
      gameRef.current.player.position.add(push);
      gameRef.current.velocity.y = 0.2;
      gameRef.current.hurtTime = 30;

      setHp((prev) => {
        const newHp = Math.max(0, prev - 15);
        if (newHp <= 0) endGame();
        return newHp;
      });

      setTimeout(() => {
        gameRef.current.inCombat = false;
        gameRef.current.currentEnemy = null;
        setCurrentQuestion(null);
        setSelectedAnswer(null);
        setFeedback("");
      }, 1500);
    }
  };

  const endGame = async () => {
    setGameState("gameover");
    await mintCertificate();
  };

  const startGame = () => {
    setGameState("playing");
    setScore(0);
    setHp(100);
    setPlatformCount(0);
    setCurrentQuestion(null);
    setFeedback("");
    setShowControls(true);
  };

  useEffect(() => {
    const handleScoreUpdate = (e) => {
      setScore(e.detail); // update local state whenever score changes
    };

    window.addEventListener("scoreUpdated", handleScoreUpdate);

    return () => {
      window.removeEventListener("scoreUpdated", handleScoreUpdate);
    };
  }, []);

  // ---------------- UI ----------------
  if (gameState === "menu") {
    return (
      <div
        className="relative flex items-center justify-center min-h-screen bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/img/Pathfromq.png')" }}
      >
        <div className="absolute inset-0 bg-black/70">
          <div className=" relative text-center text-white space-y-6 p-8">
            <h2 className="text-1xl font-bold mb-4"> Platform Quiz</h2>
            <p className="text-xl mb-8">
              Jump across platforms and defeat enemies with knowledge!
            </p>
            <button
              onClick={startGame}
              className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white text-2xl font-bold rounded-lg transition"
            >
              Start Game
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === "gameover") {
    addScore(score);
    return (
      <div className="flex items-center justify-center min-h-screen bg-linear-to-b from-red-900 to-gray-900">
        <div className="text-center text-white space-y-6 p-8">
          <h1 className="text-6xl font-bold mb-4">Game Over!</h1>
          <p className="text-3xl mb-4">Final Score: {score}</p>
          <p className="text-2xl mb-8">Platforms Reached: {platformCount}</p>
          <button
            onClick={startGame}
            className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white text-2xl font-bold rounded-lg transition"
          >
            Play Again
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex w-full h-screen overflow-hidden">
      {/* LEFT SIDE – CODE EDITOR */}
      {currentQuestion && currentQuestion.test && (
        <div className="w-[32%] h-full bg-gray-900 border-r border-gray-700 p-4 overflow-auto">
          {currentQuestion && currentQuestion.test && (
            <CodeQuestion
              question={currentQuestion}
              onSubmit={handleCodeSubmit}
              selectedLanguage={selectedLanguage} // 👈 PASS LANGUAGE HERE
            />
          )}
        </div>
      )}

      {/* RIGHT SIDE – GAME CANVAS */}
      <div className="flex-1 h-full relative">
        <div ref={mountRef} className="w-full h-full"></div>

        <div className="absolute top-4 left-4 text-white text-xl font-bold">
          <p>Score: {score}</p>
          <p>HP: {hp}</p>
          <p>Platforms: {platformCount}</p>
        </div>

        {showControls && (
          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 
                        bg-black/60 text-white px-6 py-3 rounded-lg text-lg"
          >
            Use W A S D or Arrow Keys to Move — SPACE to Jump
          </div>
        )}
      </div>
      <NFTModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        nftData={mintedNFT}
      />
    </div>
  );
};

export default PlatformerQuiz;
