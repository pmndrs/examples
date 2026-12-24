import * as THREE from "three";
import { Sampler, type TransformFn } from "@react-three/drei";
import { createBeanGeometry, randomBrown } from "./bean";

const { randFloat } = THREE.MathUtils;

const COUNT = 600;
const UP = new THREE.Vector3(0, 1, 0);

const geometry = createBeanGeometry();
const colors = new Float32Array(
  Array.from({ length: COUNT }, () => randomBrown().toArray()).flat(),
);

// Sampler calls this once per bean, with a random point on the surface.
// It lives outside the component because Sampler starts over when it changes.
const placeBean: TransformFn = ({ dummy, position, normal }) => {
  dummy.position.copy(position).addScaledVector(normal, 0.02);
  // Lay the bean on the surface, turn it around, then flip some face down
  dummy.quaternion.setFromUnitVectors(UP, normal);
  dummy.rotateY(randFloat(0, Math.PI * 2));
  dummy.rotateX(Math.random() < 0.3 ? Math.PI : randFloat(-0.4, 0.4));
  dummy.scale.setScalar(randFloat(0.18, 0.26));
};

export function ScatteredBeans() {
  return (
    <Sampler count={COUNT} transform={placeBean}>
      {/* The first mesh is the surface to sample... */}
      <mesh receiveShadow>
        <sphereGeometry args={[1.5, 64, 64]} />
        <meshStandardMaterial color="#2a150b" roughness={0.9} />
      </mesh>
      {/* ...and the instances are what gets scattered over it */}
      <instancedMesh
        args={[geometry, undefined, COUNT]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial roughness={0.4} />
        <instancedBufferAttribute attach="instanceColor" args={[colors, 3]} />
      </instancedMesh>
    </Sampler>
  );
}
