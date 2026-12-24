import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { ScatteredBeans } from "./ScatteredBeans";
import { BeanStream } from "./BeanStream";

// Portrait screens are narrow, so start further away to fit the whole stream
const distance = window.innerWidth < window.innerHeight ? 2.6 : 1;

export default function App() {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ position: [0, 3 * distance, 7.5 * distance], fov: 35 }}
    >
      <directionalLight
        castShadow
        position={[4, 6, 3]}
        intensity={2}
        color="#ffe2c0"
        shadow-mapSize={2048}
        shadow-normalBias={0.02}
      >
        <orthographicCamera attach="shadow-camera" args={[-3, 3, 3, -3]} />
      </directionalLight>
      <Spin>
        <ScatteredBeans />
      </Spin>
      <BeanStream />
      {/* A small studio made of glowing panels, so there is no HDR to download */}
      <Environment resolution={256}>
        <Lightformer
          intensity={3}
          color="#fff1e0"
          position={[0, 5, 0]}
          scale={[8, 4, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          intensity={2}
          color="#ffd2a0"
          position={[-5, 1, 2]}
          scale={[3, 6, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          intensity={4}
          color="#ff9a4d"
          position={[3, 1, -6]}
          scale={[6, 3, 1]}
          target={[0, 0, 0]}
        />
      </Environment>
      <OrbitControls enablePan={false} minDistance={5} maxDistance={24} />
    </Canvas>
  );
}

function Spin({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null!);
  useFrame((_, delta) => (ref.current.rotation.y -= delta * 0.08));
  return <group ref={ref}>{children}</group>;
}
