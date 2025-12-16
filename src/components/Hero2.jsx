// Updated Hero1 component: supports only idle, taunt, walk, attack, die
// No looping sequence, each animation plays once unless idle (which loops)

import React, { useEffect, useRef, useState } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";

export default function Hero2({ mode = "idle", trigger = 0, ...props }) {
  const group = useRef();
  const { scene, animations } = useGLTF("/models/hero1/cybro2_1.glb");
  const { actions, mixer } = useAnimations(animations, group);

  const [internalMode, setInternalMode] = useState("idle");

  // Update internalMode whenever parent changes mode or trigger
  useEffect(() => {
    setInternalMode(mode);
  }, [mode, trigger]);

  // Stop all animations safely
  const stopAllActionsSafe = () => {
    if (!actions) return;
    Object.values(actions).forEach((a) => {
      try {
        a.stop();
      } catch (e) {}
    });
  };

  // Normalize incoming mode to proper animation key
  const normalizeAction = (m) => {
    const keys = Object.keys(actions || {});
    if (!m) return keys.find((k) => k.toLowerCase().includes("idle"));
    const mm = m.toLowerCase();

    if (mm === "idle") return keys.find((k) => k.toLowerCase().includes("idle"));
    if (mm === "taunt") return keys.find((k) => k.toLowerCase().includes("taunt"));
    if (mm === "walk") return keys.find((k) => k.toLowerCase().includes("walk"));
    if (mm === "attack") return keys.find((k) => k.toLowerCase().includes("taunt"));
    if (mm === "die" || mm === "death") return keys.find((k) => k.toLowerCase().includes("die"));

    return keys.find((k) => k.toLowerCase().includes("idle"));
  };

  useEffect(() => {
  console.log("Animation Clips:", Object.keys(actions || {}));
}, [actions]);


  useEffect(() => {
  if (!actions || Object.keys(actions).length === 0) return;

  const key = normalizeAction(internalMode);
  const action = actions[key];
  if (!action) return;

  // Fade OUT all other actions instead of STOPPING them
 if (internalMode !== "idle") {
  Object.values(actions).forEach((a) => {
    if (a !== action) a.fadeOut(0.1);
  });
}


  const loop = internalMode === "idle";

  action.reset()
    .setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce)
    .fadeIn(0.4)
    .play();

  const onFinish = (e) => {
    if (e.action === action && !loop) {
      setTimeout(() => setInternalMode("idle"), 200);

    }
  };

  mixer.addEventListener("finished", onFinish);

  return () => {
    mixer.removeEventListener("finished", onFinish);
  };
}, [actions, mixer, internalMode]);

  return <primitive ref={group} object={scene} {...props} />;
}
