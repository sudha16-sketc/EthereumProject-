// Mutant.jsx
// Simple animation controller for a model with: walk, jump, die
// - walk loops
// - jump & die play once and return to walk

import React, { useEffect, useRef, useState } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";

export default function Mutant({ mode = "walk", trigger = 0, ...props }) {
  const group = useRef();
  const { scene, animations } = useGLTF("/models/zombie1/mutant.glb");
  const { actions, mixer } = useAnimations(animations, group);

  const [internalMode, setInternalMode] = useState("walk");

  useEffect(() => {
    setInternalMode(mode);
  }, [mode, trigger]);

  const stopAll = () => {
    if (!actions) return;
    Object.values(actions).forEach((a) => {
      try { a.stop(); } catch {}
    });
  };

  const normalize = (m) => {
    const keys = Object.keys(actions || {});
    if (!m) return keys.find((k) => k.toLowerCase().includes("walk"));

    const mm = m.toLowerCase();

    if (mm === "walk") return keys.find((k) => k.toLowerCase().includes("walk"));
    if (mm === "jump") return keys.find((k) => k.toLowerCase().includes("jump"));
    if (mm === "die" || mm === "death") return keys.find((k) => k.toLowerCase().includes("die"));

    return keys.find((k) => k.toLowerCase().includes("walk"));
  };

  useEffect(() => {
    if (!actions || Object.keys(actions).length === 0) return;

    stopAll();

    const key = normalize(internalMode);
    const action = actions[key];
    if (!action) return;

    const isLoop = internalMode.toLowerCase() === "walk";

    action.reset();
    action.setLoop(isLoop ? THREE.LoopRepeat : THREE.LoopOnce, isLoop ? Infinity : 1);
    action.clampWhenFinished = !isLoop;
    action.fadeIn(0.15).play();

    const onFinished = (e) => {
      if (e.action === action && !isLoop) {
        setTimeout(() => setInternalMode("walk"), 40);
      }
    };

    mixer.addEventListener("finished", onFinished);

    return () => {
      try { mixer.removeEventListener("finished", onFinished); } catch {}
    };
  }, [actions, mixer, internalMode]);

  return <primitive ref={group} object={scene} {...props} />;
}
