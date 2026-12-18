import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Billboard,
  CatmullRomLine,
  Center,
  ContactShadows,
  OrbitControls,
  RoundedBox,
} from "@react-three/drei";

type Product = {
  name: string;
  detail: string;
  color: string;
  position: [number, number, number];
  height: number;
  annotation: [number, number, number];
};

const products: Product[] = [
  {
    name: "Matte",
    detail: "soft-touch finish",
    color: "#e2725b",
    position: [-1.7, 0, 0.15],
    height: 1.55,
    annotation: [-2.5, 1.7, 0.15],
  },
  {
    name: "Glass",
    detail: "recycled body",
    color: "#2a9d8f",
    position: [0, 0, -0.1],
    height: 1.95,
    annotation: [0, 2.3, -0.1],
  },
  {
    name: "Refill",
    detail: "twist-off cap",
    color: "#e9c46a",
    position: [1.7, 0, 0.15],
    height: 1.55,
    annotation: [2.5, 1.7, 0.15],
  },
];

function ProductBottle({
  product,
  selected,
  onSelect,
}: {
  product: Product;
  selected: boolean;
  onSelect: () => void;
}) {
  const group = useRef<THREE.Group>(null!);

  useFrame((_, delta) => {
    const target = selected ? 1.07 : 1;
    const scale = THREE.MathUtils.damp(group.current.scale.x, target, 8, delta);
    group.current.scale.setScalar(scale);
    group.current.position.y = THREE.MathUtils.damp(
      group.current.position.y,
      selected ? 0.08 : 0,
      8,
      delta,
    );
  });

  const top = product.height / 2;

  return (
    <group position={product.position}>
      <group
        ref={group}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        {/* Body */}
        <RoundedBox
          args={[0.92, product.height, 0.92]}
          radius={0.18}
          smoothness={6}
          position={[0, top - 1.02, 0]}
        >
          <meshStandardMaterial
            color={product.color}
            roughness={0.32}
            metalness={0.05}
          />
        </RoundedBox>
        {/* Neck and cap */}
        <mesh position={[0, top - 0.18, 0]}>
          <cylinderGeometry args={[0.2, 0.24, 0.3, 32]} />
          <meshStandardMaterial color={product.color} roughness={0.4} />
        </mesh>
        <RoundedBox
          args={[0.52, 0.42, 0.52]}
          radius={0.09}
          smoothness={4}
          position={[0, top + 0.16, 0]}
        >
          <meshStandardMaterial color="#263238" roughness={0.45} />
        </RoundedBox>
        {/* Label */}
        <mesh position={[0, top - 1.05, 0.472]}>
          <planeGeometry args={[0.58, 0.72]} />
          <meshStandardMaterial color="#fffaf0" roughness={0.85} />
        </mesh>
        <mesh position={[0, top - 0.88, 0.478]}>
          <planeGeometry args={[0.36, 0.07]} />
          <meshStandardMaterial color={product.color} roughness={0.7} />
        </mesh>
        <mesh position={[0, top - 1.08, 0.478]}>
          <planeGeometry args={[0.28, 0.035]} />
          <meshStandardMaterial color="#b0bec5" roughness={0.7} />
        </mesh>
        <mesh position={[0, top - 1.2, 0.478]}>
          <planeGeometry args={[0.2, 0.035]} />
          <meshStandardMaterial color="#cfd8dc" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function useLabelTexture(product: Product, selected: boolean) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d")!;
    const radius = 88;
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 176, radius);
    ctx.fillStyle = selected ? product.color : "rgba(255,255,255,0.94)";
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = product.color;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = selected ? "#ffffff" : "#263238";
    ctx.font = "700 58px system-ui, sans-serif";
    ctx.fillText(product.name, 256, 88);
    ctx.fillStyle = selected ? "rgba(255,255,255,0.88)" : "#607d8b";
    ctx.font = "400 40px system-ui, sans-serif";
    ctx.fillText(product.detail, 256, 142);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, [product, selected]);
}

function Annotation({
  product,
  selected,
  onSelect,
}: {
  product: Product;
  selected: boolean;
  onSelect: () => void;
}) {
  const group = useRef<THREE.Group>(null!);
  const label = useLabelTexture(product, selected);
  const start: [number, number, number] = [
    product.position[0],
    product.height / 2 + 0.13,
    product.position[2],
  ];
  const end: [number, number, number] = [
    product.annotation[0],
    product.annotation[1] - 0.25,
    product.annotation[2],
  ];
  const middle: [number, number, number] = [
    (start[0] + end[0]) / 2,
    Math.max(start[1], end[1]) + 0.28,
    start[2],
  ];

  useFrame(({ clock }, delta) => {
    const bob = Math.sin(clock.elapsedTime * 1.6 + product.position[0]) * 0.045;
    group.current.position.y = THREE.MathUtils.damp(
      group.current.position.y,
      bob,
      10,
      delta,
    );
    const target = selected ? 1.14 : 0.92;
    const scale = THREE.MathUtils.damp(group.current.scale.x, target, 8, delta);
    group.current.scale.setScalar(scale);
  });

  return (
    <>
      <CatmullRomLine
        points={[start, middle, [end[0], end[1] - 0.42, end[2]]]}
        color={selected ? product.color : "#90a4ae"}
        lineWidth={selected ? 2.4 : 1.4}
        dashed
        dashSize={0.09}
        gapSize={0.06}
        transparent
        opacity={selected ? 1 : 0.55}
      />
      <Billboard position={[end[0], end[1], end[2]]}>
        <group
          ref={group}
          position={[0, 0, 0]}
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
        >
          <mesh>
            <circleGeometry args={[0.42, 32]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, -0.52, 0]}>
            <ringGeometry args={[0.07, 0.1, 32]} />
            <meshBasicMaterial color={product.color} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.52, 0]}>
            <circleGeometry args={[0.035, 24]} />
            <meshBasicMaterial color={product.color} side={THREE.DoubleSide} />
          </mesh>
          <mesh>
            <planeGeometry args={[1.18, 0.44]} />
            <meshBasicMaterial
              map={label}
              transparent
              toneMapped={false}
              depthWrite={false}
            />
          </mesh>
        </group>
      </Billboard>
    </>
  );
}

export default function App() {
  const [selected, setSelected] = useState(1);

  return (
    <Canvas dpr={[1, 2]} camera={{ position: [3.4, 2.1, 7.2], fov: 40 }}>
      <color attach="background" args={["#ece9e1"]} />
      <fog attach="fog" args={["#ece9e1", 10, 18]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[4, 6, 4]} intensity={1.6} />
      <directionalLight position={[-4, 3, -3]} intensity={0.45} />

      <Center position={[0, -0.25, 0]}>
        <group>
          {products.map((product, index) => (
            <ProductBottle
              key={product.name}
              product={product}
              selected={selected === index}
              onSelect={() => setSelected(index)}
            />
          ))}
        </group>
      </Center>
      {products.map((product, index) => (
        <Annotation
          key={product.name}
          product={product}
          selected={selected === index}
          onSelect={() => setSelected(index)}
        />
      ))}

      {products.map((product) => (
        <mesh
          key={product.name}
          position={[product.position[0], -1.29, product.position[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[1, 0.55, 1]}
        >
          <circleGeometry args={[0.72, 40]} />
          <meshBasicMaterial color="#263238" transparent opacity={0.1} />
        </mesh>
      ))}
      <ContactShadows
        position={[0, -1.28, 0]}
        opacity={0.6}
        scale={11}
        blur={1.9}
        far={2.4}
        resolution={512}
        color="#263238"
      />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={4.5}
        maxDistance={11}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 1.85}
        autoRotate
        autoRotateSpeed={0.55}
      />
    </Canvas>
  );
}
