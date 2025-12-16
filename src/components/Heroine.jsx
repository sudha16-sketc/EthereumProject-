import React from "react";
import { useGLTF, useAnimations } from "@react-three/drei";

export function HeroineModel(props) {
  const { scene, animations } = useGLTF("/models/heroine/idle.glb");
  const { actions } = useAnimations(animations, scene);

  // Play idle animation automatically
React.useEffect(() => {
  if (!actions) return;

  const idle =
    actions["Armature|mixamo.com|Layer0"] ||
    actions["Armature|mixamo.com|Layer0.001"] ||
    actions["Armature|mixamo.com|Layer0.002"];

  if (idle) {
    idle.reset().fadeIn(0.3).play();
  }
}, [actions]);



  return <primitive object={scene} {...props} />;
}

export default function Hero3(props) {

  return <HeroineModel {...props} />;
}
