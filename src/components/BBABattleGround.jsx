import React from "react";
import { useGLTF } from "@react-three/drei";

export default function BattleArena(props) {
  const { scene } = useGLTF("/models/ground.glb");

  return (
    <primitive
      object={scene}
      scale={props.scale || [1, 1, 1]}
      position={props.position || [0, 0, 0]}
      rotation={props.rotation || [0, 0, 0]}
    />
  );
}
