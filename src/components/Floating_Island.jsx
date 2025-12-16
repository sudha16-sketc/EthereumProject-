
import React from "react";
import { useGLTF } from "@react-three/drei";

export default function Protect(props) {
  const { scene } = useGLTF("/models/floating_island.glb"); // <-- put your GLB path here

  return (
    <primitive
      object={scene}
      scale={3}
      position={[0, 0, 0]}
      rotation={[0, 0, 0]}
      {...props}
    />
  );
}

// Preload model
useGLTF.preload("/models/floating_island.glb");
