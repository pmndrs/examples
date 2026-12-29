import { useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  CubicBezierLine,
  DragControls,
  Segment,
  Segments,
  type SegmentObject,
} from "@react-three/drei";

type Vec3 = [number, number, number];

// start, midA, midB, end -- the four control points of a cubic Bézier
const INITIAL: Vec3[] = [
  [-3.2, -1.4, 0],
  [-1.6, 1.9, 0],
  [1.6, -1.9, 0],
  [3.2, 1.4, 0],
];

// Handles stay inside this box, enforced by DragControls' `dragLimits`
const BOUNDS = { x: 4.2, y: 2.4 };

const COLORS = {
  curve: "#ff4d6d",
  endpoint: "#f8f9fa",
  tangent: "#4cc9f0",
  hull: "#4a4e69",
  first: "#4cc9f0",
  second: "#ffd166",
  point: "#ffffff",
};

export default function App() {
  const [points, setPoints] = useState<Vec3[]>(INITIAL);

  const move = (index: number, position: Vec3) =>
    setPoints((current) =>
      current.map((point, i) => (i === index ? position : point)),
    );

  return (
    <>
      <Canvas camera={{ position: [0, 0, 8], fov: 45 }} dpr={[1, 2]}>
        <color attach="background" args={["#101018"]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 5, 8]} intensity={2} />

        <CubicBezierLine
          start={points[0]}
          midA={points[1]}
          midB={points[2]}
          end={points[3]}
          color={COLORS.curve}
          lineWidth={5}
        />

        <Construction points={points} />

        {INITIAL.map((initial, i) => (
          <Handle
            key={i}
            initial={initial}
            color={i === 0 || i === 3 ? COLORS.endpoint : COLORS.tangent}
            onMove={(position) => move(i, position)}
          />
        ))}
      </Canvas>
      <div className="overlay">
        <h1>Cubic Bézier</h1>
        <p>Drag the handles. The sweep is de Casteljau's construction.</p>
      </div>
    </>
  );
}

//
// One draggable control point. DragControls moves its own group, so the
// handle's position is where it started plus the group's translation.
// `axisLock="z"` keeps the drag on the XY plane and `dragLimits` (relative
// to that group) keeps it on screen.
//
function Handle({
  initial,
  color,
  onMove,
}: {
  initial: Vec3;
  color: string;
  onMove: (position: Vec3) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [x, y, z] = initial;
  const limits: [[number, number], [number, number], [number, number]] = [
    [-BOUNDS.x - x, BOUNDS.x - x],
    [-BOUNDS.y - y, BOUNDS.y - y],
    [0, 0],
  ];
  const active = hovered || dragging;

  return (
    <group position={initial}>
      <DragControls
        axisLock="z"
        dragLimits={limits}
        onHover={(hovering) => {
          setHovered(hovering);
          document.body.style.cursor = hovering ? "grab" : "auto";
        }}
        onDragStart={() => {
          setDragging(true);
          document.body.style.cursor = "grabbing";
        }}
        onDrag={(localMatrix) => {
          const offset = new THREE.Vector3().setFromMatrixPosition(localMatrix);
          onMove([x + offset.x, y + offset.y, z + offset.z]);
        }}
        onDragEnd={() => {
          setDragging(false);
          document.body.style.cursor = "auto";
        }}
      >
        <mesh scale={active ? 1.35 : 1}>
          <sphereGeometry args={[0.16, 32, 16]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={active ? 0.6 : 0.15}
          />
        </mesh>
        {/* A larger invisible hit area makes the handles easy to grab */}
        <mesh visible={false}>
          <sphereGeometry args={[0.4, 16, 8]} />
        </mesh>
      </DragControls>
    </group>
  );
}

const lerp = (
  a: THREE.Vector3,
  b: THREE.Vector3,
  t: number,
  out: THREE.Vector3,
) => out.copy(a).lerp(b, t);

//
// de Casteljau's algorithm, drawn with a single <Segments>: the control
// polygon, then each level of linear interpolation down to the point on the
// curve. Every <Segment> is updated in place each frame through its ref, and
// <Segments> uploads them all as one draw call.
//
function Construction({ points }: { points: Vec3[] }) {
  const segments = useRef<(SegmentObject | null)[]>([]);
  const markers = useRef<(THREE.Mesh | null)[]>([]);
  const [scratch] = useState(() => ({
    p: Array.from({ length: 4 }, () => new THREE.Vector3()),
    q: Array.from({ length: 3 }, () => new THREE.Vector3()),
    r: Array.from({ length: 2 }, () => new THREE.Vector3()),
    b: new THREE.Vector3(),
  }));

  useFrame(({ clock }) => {
    // ease back and forth along the curve, starting halfway
    const t = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 0.8);
    const { p, q, r, b } = scratch;
    points.forEach((point, i) => p[i].set(...point));
    for (let i = 0; i < 3; i++) lerp(p[i], p[i + 1], t, q[i]);
    for (let i = 0; i < 2; i++) lerp(q[i], q[i + 1], t, r[i]);
    lerp(r[0], r[1], t, b);

    const lines: [THREE.Vector3, THREE.Vector3][] = [
      [p[0], p[1]],
      [p[1], p[2]],
      [p[2], p[3]],
      [q[0], q[1]],
      [q[1], q[2]],
      [r[0], r[1]],
    ];
    lines.forEach(([start, end], i) => {
      const segment = segments.current[i];
      if (!segment) return;
      segment.start.copy(start);
      segment.end.copy(end);
    });

    [...q, ...r, b].forEach((position, i) =>
      markers.current[i]?.position.copy(position),
    );
  });

  const colors = [
    COLORS.tangent,
    COLORS.hull,
    COLORS.tangent,
    COLORS.first,
    COLORS.first,
    COLORS.second,
  ];
  const markerColors = [
    COLORS.first,
    COLORS.first,
    COLORS.first,
    COLORS.second,
    COLORS.second,
    COLORS.point,
  ];

  return (
    <>
      <Segments limit={colors.length} lineWidth={2}>
        {colors.map((color, i) => (
          <Segment
            key={i}
            ref={(segment) => {
              segments.current[i] = segment;
            }}
            start={[0, 0, 0]}
            end={[0, 0, 0]}
            color={color}
          />
        ))}
      </Segments>
      {markerColors.map((color, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            markers.current[i] = mesh;
          }}
          raycast={() => null}
        >
          <sphereGeometry
            args={[i === markerColors.length - 1 ? 0.11 : 0.06, 24, 12]}
          />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </>
  );
}
