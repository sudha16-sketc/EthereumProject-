// BaseDefense3D_UPDATED.jsx
import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { QUESTION_BANK } from "../constants/index.js";
import { addScore } from "../utils/scoreManager";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";



const BaseDefense3D = () => {
  const mountRef = useRef(null);
  const [gameState, setGameState] = useState("menu");
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(100);
  const [wave, setWave] = useState(1);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const gameSession = JSON.parse(localStorage.getItem("gameSession")) || {};
  const selectedHeroPath =
    gameSession?.characterPath || "/models/hero1/cybro2_0.glb";

  const selectedCharacter = gameSession?.selectedCharacter || "JavaScript";

  const questions = (QUESTION_BANK[selectedCharacter] || []).map((q) => ({
    q: q.question,
    answers: q.options,
    correct: q.options.indexOf(q.correct),
  }));

  // central game refs — persist between renders
  const gameRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    enemies: [],
    gate: null,
    animationId: null,
    isPaused: false,
    loadedModels: [],
    hero: null,
  });

  // ==========================
  // Preload sounds
  // ==========================
  const footstepAudio = useRef(null);
  const explosionAudio = useRef(null);
  const shootAudio = useRef(null);
  const roarAudio = useRef(null);
  const FINAL_WAVE = 5;

  // create Audio objects once
  useEffect(() => {
    footstepAudio.current = new Audio("/sounds/marching-loop.mp3");
    footstepAudio.current.loop = true;
    footstepAudio.current.volume = 0.4;

    explosionAudio.current = new Audio("/sounds/slap-hurt.mp3");
    explosionAudio.current.volume = 0.5;

    shootAudio.current = new Audio("/sounds/laser-gun.mp3");
    shootAudio.current.volume = 0.5;

    roarAudio.current = new Audio("/sounds/dragon-hurt.mp3");
    roarAudio.current.volume = 0.7;

    return () => {
      // cleanup audio DOM objects
      if (footstepAudio.current) {
        footstepAudio.current.pause();
        footstepAudio.current.src = "";
      }
      if (explosionAudio.current) explosionAudio.current.src = "";
      if (shootAudio.current) shootAudio.current.src = "";
      if (roarAudio.current) roarAudio.current.src = "";
    };
  }, []);

  const playOneShot = (audioRef) => {
    if (!audioRef?.current) return; // bail if null
    try {
      const audioClone = audioRef.current.cloneNode(true); // clone deeply
      audioClone.play().catch(() => {}); // ignore play errors
    } catch (e) {
      console.warn("Failed to play audio:", e);
    }
  };

  // keep a ref copy of isPaused so animation loop reads latest state
  useEffect(() => {
    gameRef.current.isPaused = isPaused;
  }, [isPaused]);

  // ----------- Helper: cleanup old enemies ------------
  // ----------- Helper: cleanup old enemies ------------
  const cleanupOldEnemies = () => {
    const scene = gameRef.current.scene;
    if (!scene) return;

    (gameRef.current.enemies || []).forEach((enemy) => {
      try {
        // Stop animation mixer
        if (enemy.mixer) {
          try {
            enemy.mixer.stopAllAction();
          } catch (e) {}
        }

        const mesh = enemy.ref?.current;
        if (mesh && mesh.parent) {
          mesh.parent.remove(mesh);

          // Dispose all geometries and materials
          mesh.traverse((n) => {
            if (n.isMesh) {
              n.geometry.dispose();
              if (Array.isArray(n.material)) {
                n.material.forEach((m) => m.dispose());
              } else if (n.material) {
                n.material.dispose();
              }
            }
          });
        }

        // Clear reference
        enemy.ref.current = null;
        enemy.mixer = null;
      } catch (e) {
        console.warn("Error cleaning enemy:", e);
      }
    });

    gameRef.current.enemies = [];
  };

  // ----------- Spawn enemies for current wave ------------

  // initialize scene when gameState becomes 'playing'
  useEffect(() => {
    if (gameState !== "playing") return;

    // Basic scene + renderer + camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 20, 60);

    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(30, 8, -10);
    camera.lookAt(1, 3, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.outputEncoding = THREE.sRGBEncoding;

    mountRef.current.appendChild(renderer.domElement);

    // lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -50;
    directionalLight.shadow.camera.right = 50;
    directionalLight.shadow.camera.top = 50;
    directionalLight.shadow.camera.bottom = -50;
    scene.add(directionalLight);

    // store into ref
    gameRef.current.scene = scene;
    gameRef.current.camera = camera;
    gameRef.current.renderer = renderer;
    gameRef.current.enemies = [];
    gameRef.current.gate = new THREE.Object3D();
    scene.add(gameRef.current.gate);
    gameRef.current.loadedModels = [];

    const loader = new GLTFLoader();

    // -------------------------------
    // LOAD SELECTED HERO MODEL
    // -------------------------------
    loader.load(
      selectedHeroPath,
      (gltf) => {
        const hero = gltf.scene;

        hero.scale.set(1.5, 1.5, 1.5);
        hero.position.set(0, 1, 10);
        hero.rotation.set(0, Math.PI, 0);

        hero.traverse((n) => {
          if (n.isMesh) {
            n.castShadow = true;
            n.receiveShadow = true;
          }
        });

        scene.add(hero);
        gameRef.current.hero = hero;
        gameRef.current.loadedModels.push(hero);

        const mixer = new THREE.AnimationMixer(hero);
        gameRef.current.heroMixer = mixer;

        const clips = {};
        gltf.animations.forEach((clip) => {
          const name = clip.name.toLowerCase();
          clips[name] = mixer.clipAction(clip);
          if (!name.includes("idle")) {
            clips[name].setLoop(THREE.LoopOnce);
            clips[name].clampWhenFinished = true;
          }
        });
        gameRef.current.heroAnims = clips;

        gameRef.current.playHeroAnim = (name) => {
          const anim = clips[name.toLowerCase()];
          if (!anim) return;

          Object.values(clips).forEach((a) => {
            if (a !== anim) a.fadeOut(0.2);
          });

          anim.reset().fadeIn(0.2).play();

          if (!name.toLowerCase().includes("idle")) {
            mixer.addEventListener("finished", () => {
              gameRef.current.playHeroAnim("idle");
            });
          }
        };

        if (clips["idle"]) {
          gameRef.current.playHeroAnim("idle");
        }
      },
      undefined,
      (err) => console.error("Failed loading hero model:", err)
    );

    // load ground & castle
    loader.load(
      "/models/Protect.glb",
      (gltf) => {
        const root = gltf.scene;
        root.traverse((node) => {
          if (node.isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
            if (node.material && node.material.map) {
              node.material.map.encoding = THREE.sRGBEncoding;
              node.material.needsUpdate = true;
            }
          }
        });

        root.scale.set(1, 1, 1);
        root.position.set(0, -1, 10);
        root.rotation.set(0, 3, 0);

        scene.add(root);
        gameRef.current.loadedModels.push(root);
      },
      undefined,
      (err) => {
        console.error("Error loading Protect.glb:", err);
        const fallbackGround = new THREE.Mesh(
          new THREE.PlaneGeometry(50, 50),
          new THREE.MeshLambertMaterial({ color: 0x228b22 })
        );
        fallbackGround.rotation.x = -Math.PI / 2;
        fallbackGround.receiveShadow = true;
        scene.add(fallbackGround);
        gameRef.current.loadedModels.push(fallbackGround);
      }
    );

    const gatePlaceholder = new THREE.Object3D();
    gatePlaceholder.position.set(0, 1.5, 9.5);
    scene.add(gatePlaceholder);
    gameRef.current.gate = gatePlaceholder;

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", handleResize);

    // start wave
    spawnWave();

    // cleanup on unmount or state change
    return () => {
      window.removeEventListener("resize", handleResize);

      // cancel RAF
      if (gameRef.current.animationId) {
        cancelAnimationFrame(gameRef.current.animationId);
      }

      // remove loaded models
      (gameRef.current.loadedModels || []).forEach((m) => {
        try {
          if (m.parent) m.parent.remove(m);
        } catch (e) {}
      });
      gameRef.current.loadedModels = [];

      // remove and dispose renderer
      if (
        mountRef.current &&
        renderer.domElement &&
        mountRef.current.contains(renderer.domElement)
      ) {
        mountRef.current.removeChild(renderer.domElement);
      }
      try {
        renderer.dispose();
      } catch (e) {}

      // cleanup enemies
      cleanupOldEnemies();

      // clear refs
      gameRef.current = {
        scene: null,
        camera: null,
        renderer: null,
        enemies: [],
        gate: null,
        animationId: null,
        isPaused: false,
        loadedModels: [],
      };
    };
    animate();
  }, [gameState]);

  // spawn enemies for current wave
  const clock = new THREE.Clock();

  const spawnWave = () => {
    cleanupOldEnemies();
    setTimeout(() => {
      const { scene } = gameRef.current;
      if (!scene) return;

      const enemyCount = 4;
      const newEnemies = [];

      for (let i = 0; i < enemyCount; i++) {
        const zombieRef = { current: null };
        const question =
          questions[Math.floor(Math.random() * questions.length)];

        const enemy = {
          id: `zombie-${wave}-${i}`,
          position: new THREE.Vector3(
            (Math.random() - 0.5) * 3,
            -2,
            -5 - i * 3
          ),
          ref: zombieRef,
          question,
          alive: true,
          speed: 0.02 + wave * 0.005,
          mixer: null,
        };

        const loader = new GLTFLoader();
        loader.load("/models/zombie1/mutant.glb", (gltf) => {
          const zombie = gltf.scene;
          zombie.scale.set(1, 1, 1);
          zombie.position.copy(enemy.position);

          zombie.traverse((n) => {
            if (n.isMesh) {
              n.castShadow = true;
              n.receiveShadow = true;
            }
          });

          scene.add(zombie);

          // ✅ Guard against missing animations
          const walkClip =
            gltf.animations?.find((a) =>
              a.name.toLowerCase().includes("walk")
            ) || gltf.animations?.[0];
          if (!walkClip) {
            console.warn("Enemy model has no animations:", enemy.id);
            scene.remove(zombie); // remove from scene
            return; // skip adding this enemy
          }

          const mixer = new THREE.AnimationMixer(zombie);
          const action = mixer.clipAction(walkClip);
          action.reset();
          action.play();

          enemy.ref.current = zombie;
          enemy.mixer = mixer;
          // Only now push into enemies array
          newEnemies.push(enemy);

          // Update currentQuestion if first enemy
          if (newEnemies.length === 1) setCurrentQuestion(enemy.question);

          animate();
        });
      }

      gameRef.current.enemies = newEnemies;
    }, 100);
  };

  function createExplosion(position, scene) {
    const particleCount = 40;
    const particles = new THREE.Group();

    for (let i = 0; i < particleCount; i++) {
      const geometry = new THREE.SphereGeometry(0.08, 6, 6);
      const material = new THREE.MeshStandardMaterial({
        color: 0xffaa00,
        emissive: 0xff5500,
        transparent: true,
        opacity: 1,
      });

      const particle = new THREE.Mesh(geometry, material);
      particle.position.copy(position);
      particle.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 3,
        (Math.random() - 0.5) * 3,
        (Math.random() - 0.5) * 3
      );
      particles.add(particle);
    }

    scene.add(particles);

    let time = 0;
    function animateExplosion() {
      time += 0.016;
      particles.children.forEach((p) => {
        p.position.addScaledVector(p.velocity, 0.12);
        p.material.opacity -= 0.03;
        p.scale.multiplyScalar(1.03);
      });

      if (time < 0.6) {
        requestAnimationFrame(animateExplosion);
      } else {
        scene.remove(particles);
      }
    }

    animateExplosion();

    const flash = new THREE.PointLight(0xffaa00, 2, 10);
    flash.position.copy(position);
    scene.add(flash);

    setTimeout(() => {
      scene.remove(flash);
    }, 120);
  }

  function createShockwave(position, scene) {
    const geometry = new THREE.RingGeometry(0.1, 0.5, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffee88,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });

    const ring = new THREE.Mesh(geometry, material);
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(position);
    scene.add(ring);

    let scale = 1;

    function animateShockwave() {
      scale += 0.15;
      ring.scale.set(scale, scale, scale);
      material.opacity -= 0.03;

      if (material.opacity > 0) {
        requestAnimationFrame(animateShockwave);
      } else {
        scene.remove(ring);
      }
    }

    animateShockwave();
  }

  function screenShake(camera) {
    let shakeTime = 0.2;
    const shakeIntensity = 0.15;
    const initialPos = camera.position.clone();

    function shake() {
      if (shakeTime > 0) {
        camera.position.x =
          initialPos.x + (Math.random() - 0.5) * shakeIntensity;
        camera.position.y =
          initialPos.y + (Math.random() - 0.5) * shakeIntensity;
        shakeTime -= 0.016;
        requestAnimationFrame(shake);
      } else {
        camera.position.copy(initialPos);
      }
    }

    shake();
  }

  // main animation loop (reads paused state from gameRef.current.isPaused to avoid stale closures)
  const animate = () => {
    const { scene, camera, renderer, enemies } = gameRef.current;
    if (!renderer || !scene || !camera) return;

    gameRef.current.animationId = requestAnimationFrame(animate);

    renderer.render(scene, camera);

    if (gameRef.current.isPaused) return;
    const delta = clock.getDelta();

    if (gameRef.current.heroMixer) {
      gameRef.current.heroMixer.update(delta);
    }

    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (enemy.mixer) {
        try {
          enemy.mixer.update(delta);
        } catch (e) {}
      }

      if (!enemy.alive) continue;
    }

    for (let i = 0; i < enemies.length; i++) {
      const enemy = enemies[i];
      if (!enemy || !enemy.alive) continue;

      enemy.position.z += 0.01 + wave * 0.005;

      if (enemy.ref.current) {
        enemy.ref.current.position.set(
          enemy.position.x,
          enemy.position.y,
          enemy.position.z
        );
        enemy.ref.current.lookAt(new THREE.Vector3(0, enemy.position.y, 10));
      }

      if (enemy.position.z > 8) {
        enemy.alive = false;
        createExplosion(enemy.position.clone(), scene);
        createShockwave(enemy.position.clone(), scene);
        screenShake(camera);

        if (enemy.ref.current && enemy.ref.current.parent) {
          enemy.ref.current.parent.remove(enemy.ref.current);
        }

        playOneShot(explosionAudio);

        setHp((prev) => {
          const newHp = Math.max(0, prev - 10);
          if (newHp <= 0) endGame();
          return newHp;
        });
      }

      if (!enemies.some((e) => e.alive)) {
        // Delay 0 so React updates before next wave logic fires
        setTimeout(() => completeWave(), 0);
      }
    }
  };

  const handleAnswer = (answerIndex) => {
    if (isPaused) return;

    setSelectedAnswer(answerIndex);

    const currentEnemy = gameRef.current.enemies.find((e) => e.alive);
    if (!currentEnemy) return;

    const isCorrect = answerIndex === currentEnemy.question.correct;

    if (isCorrect) {
      setFeedback("Correct! 🎯");

      // Give 2 tokens per correct answer
      setScore((prev) => {
  const newScore = prev + 2;
 // 🔥 update global score immediately
  return newScore;
});


      shootProjectile(currentEnemy);

      setTimeout(() => {
        currentEnemy.alive = false;

        if (currentEnemy.ref.current?.parent) {
          currentEnemy.ref.current.parent.remove(currentEnemy.ref.current);
        }

        const nextEnemy = gameRef.current.enemies.find((e) => e.alive);
        if (nextEnemy) setCurrentQuestion(nextEnemy.question);
        else completeWave();

        setSelectedAnswer(null);
        setFeedback("");
      }, 500);
    } else {
      setFeedback("Wrong! Enemy advances! ❌");
      setTimeout(() => {
        setSelectedAnswer(null);
        setFeedback("");
      }, 1000);
    }
  };

  const shootProjectile = (target) => {
    const { scene } = gameRef.current;
    if (!scene || !target) return;

    const projectile = new THREE.Mesh(
      new THREE.SphereGeometry(0.2),
      new THREE.MeshLambertMaterial({ color: 0xffff00 })
    );
    projectile.position.set(0, 5, 10);
    scene.add(projectile);

    const startPos = projectile.position.clone();
    const endPos = target.position.clone();
    let progress = 0;

    const animateProjectile = () => {
      if (gameRef.current.isPaused) {
        requestAnimationFrame(animateProjectile);
        return;
      }
      progress += 0.05;

      if (progress <= 1) {
        projectile.position.lerpVectors(startPos, endPos, progress);
        requestAnimationFrame(animateProjectile);
      } else {
        if (projectile.parent) projectile.parent.remove(projectile);

        target.alive = false;
        if (target.ref.current?.parent) {
          target.ref.current.parent.remove(target.ref.current);
        }

        createExplosion(target.position.clone(), scene);
        createShockwave(target.position.clone(), scene);
        playOneShot(explosionAudio);

        const nextEnemy = gameRef.current.enemies.find((e) => e.alive);
        if (nextEnemy) setCurrentQuestion(nextEnemy.question);
        else completeWave();
      }
    };

    playOneShot(shootAudio);
    playOneShot(roarAudio);

    animateProjectile();
  };

  const completeWave = () => {
  const enemies = gameRef.current.enemies;
  const allDead = enemies.every((e) => !e.alive);
  if (!allDead) return;

  if (wave >= FINAL_WAVE) {
    // Mint NFT and end game
    mintCertificateNFT().then(() => endGame());
    return;
  }

  setWave((prev) => prev + 1);
  setTimeout(() => {
    cleanupOldEnemies();
    setFeedback("");
    spawnWave();
  }, 1500);
};


  useEffect(() => {
    if (gameState !== "playing") return;

    if (!isPaused) {
      try {
        footstepAudio.current?.play().catch(() => {});
      } catch (e) {}
    } else {
      try {
        footstepAudio.current?.pause();
      } catch (e) {}
    }

    return () => {
      try {
        footstepAudio.current?.pause();
        if (footstepAudio.current) footstepAudio.current.currentTime = 0;
      } catch (e) {}
    };
  }, [gameState, isPaused]);

  const endGame = () => {
    // add final score to total
    try {
      addScore(score);
    } catch (e) {}

    // cleanup enemies/models
    cleanupOldEnemies();

    setGameState("gameover");
    if (gameRef.current.animationId) {
      cancelAnimationFrame(gameRef.current.animationId);
    }
  };
  const mintCertificateNFT = async () => {
  console.log("🎉 Minting certificate NFT...");

  try {
    const res = await fetch("http://localhost:5000/api/nft/mint-certificate", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course: selectedCharacter,
        date: new Date().toISOString().split("T")[0],
      }),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.message);

    alert("🎉 Certificate NFT minted successfully!");
    console.log("NFT:", data);
  } catch (err) {
    console.error("Mint failed:", err);
    alert("NFT minting failed. See console.");
  }
};


  const onAllLevelsComplete = async () => {
  console.log("🎉 All levels completed! Requesting certificate...");

  try {
    const res = await fetch("http://localhost:5000/api/nft/mint-certificate", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course: selectedCharacter,
        date: new Date().toISOString().split("T")[0]
      })
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.message);

    alert("🎉 Certificate NFT minted successfully!");
    console.log("NFT:", data);
  } catch (err) {
    console.error("Mint failed:", err);
    alert("NFT minting failed. See console.");
  }

  endGame();
};

  const startGame = () => {
    setGameState("playing");
    setScore(0);
    setHp(100);
    setWave(1);
    setCurrentQuestion(null);
    setFeedback("");
    setIsPaused(false);
    gameRef.current.isPaused = false;
  };

  const togglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      gameRef.current.isPaused = next;
      return next;
    });
  };

  if (gameState === "menu") {
    return (
      <div
        className="relative flex items-center justify-center min-h-screen bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/img/bgofbaseDefence.png')" }}
      >
        <div className="absolute inset-0 bg-black/70">
          <div className="text-center text-white space-y-6 p-8">
            <h2 className="text-1xl font-bold mb-4"> Base Defense</h2>
            <p className="text-xl mb-8">
              Defend your castle by answering questions correctly!
            </p>

            <div className="absolute bottom-0 left-5 text-left max-w-md mx-auto bg-white/15 p-6 rounded-lg mb-8">
              <h1 className="text-xl font-bold mb-4">How to Play:</h1>
              <ul className="space-y-2">
                <li>Answer correctly to shoot enemies</li>
                <li>Wrong answers let enemies damage your gate</li>
                <li>Clear all waves to earn tokens</li>
                <li>Don't let your HP reach zero!</li>
              </ul>
            </div>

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
    return (
      <div className="flex items-center justify-center min-h-screen bg-linear-to-b from-red-900 to-gray-900">
        <div className="text-center text-white space-y-6 p-8">
          <h1 className="text-6xl font-bold mb-4">Game Over!</h1>
          <p className="text-3xl mb-4">Final Score: {score} tokens</p>
          <p className="text-2xl mb-8">Waves Completed: {wave - 1}</p>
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
    <div className="relative w-full h-screen">
      <div ref={mountRef} className="w-full h-full"></div>

      <div className="absolute top-4 left-4 bg-black/70 text-white p-4 rounded-lg space-y-2">
        <div className="text-xl font-bold">Wave: {wave}</div>
        <div className="text-xl font-bold">Score: {score}</div>
        <div className="flex items-center gap-2">
          <span className="text-xl font-bold">HP:</span>
          <div className="w-32 h-6 bg-gray-700 rounded">
            <div
              className="h-full bg-green-500 rounded transition-all"
              style={{ width: `${hp}%` }}
            />
          </div>
          <span className="text-xl">{hp}</span>
        </div>
      </div>

      <div className="absolute top-4 right-4">
        <button
          onClick={togglePause}
          className="px-6 py-3 bg-yellow-600 hover:bg-yellow-700 text-white text-xl font-bold rounded-lg transition shadow-lg"
        >
          {isPaused ? "▶ Resume" : "⏸ Pause"}
        </button>
      </div>

      {isPaused && (
        <div className="absolute z-20 inset-0 bg-black/70 flex items-center justify-center">
          <div className="bg-gray-900 text-white p-8 rounded-lg text-center space-y-4">
            <h2 className="text-4xl font-bold mb-4">⏸ PAUSED</h2>
            <p className="text-xl mb-6">Game is paused</p>
            <button
              onClick={() => togglePause()}
              className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white text-2xl font-bold rounded-lg transition"
            >
              Resume Game
            </button>
            <button
              onClick={() => {
                togglePause();
                setGameState("menu");
              }}
              className="px-8 py-4 bg-red-600 hover:bg-red-700 text-white text-2xl font-bold rounded-lg transition ml-4"
            >
              Quit to Menu
            </button>
          </div>
        </div>
      )}

      {currentQuestion && (
        <div className="absolute bottom-4 left-4 bg-black/50 text-white p-4 rounded-lg w-80 z-50">
          <p className="text-lg font-bold mb-2">{currentQuestion.q}</p>
          <div className="grid grid-cols-1 gap-2">
            {currentQuestion.answers.map((answer, index) => (
              <button
                key={index}
                onClick={() => handleAnswer(index)}
                disabled={selectedAnswer !== null}
                className={`p-2 text-sm font-semibold rounded-lg transition w-full ${
                  selectedAnswer === index
                    ? index === currentQuestion.correct
                      ? "bg-green-600"
                      : "bg-red-600"
                    : "bg-blue-600 hover:bg-blue-700"
                } disabled:opacity-50`}
              >
                {answer}
              </button>
            ))}
          </div>
          {feedback && (
            <div className="mt-2 text-center text-lg font-bold animate-pulse">
              {feedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BaseDefense3D;
