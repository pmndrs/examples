import { useEffect, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { useFrame, useThree } from "@react-three/fiber";
import { CurveModifier, type CurveModifierRef } from "@react-three/drei";
import { createBeanGeometry, randomBrown } from "./bean";

const { randFloat, randFloatSpread } = THREE.MathUtils;

const COUNT = 320;

// A tilted, wavy ring around the scattered beans
const curve = new THREE.CatmullRomCurve3(
  Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2;
    return new THREE.Vector3(
      Math.cos(angle) * 2.5,
      Math.sin(angle * 2) * 0.3 + Math.cos(angle) * 0.7,
      Math.sin(angle) * 2.5,
    );
  }),
  true,
);

const geometry = createStreamGeometry(curve.getLength());

// CurveModifier bends a single mesh along its x axis, so line all the beans up
// on x, over the length of the curve, and merge them into one geometry.
function createStreamGeometry(length: number) {
  const dummy = new THREE.Object3D();
  const beans = Array.from({ length: COUNT }, (_, i) => {
    dummy.position.set(
      (i / COUNT) * length,
      randFloatSpread(0.5),
      randFloatSpread(0.5),
    );
    dummy.quaternion.random();
    dummy.scale.setScalar(randFloat(0.16, 0.28));
    dummy.updateMatrix();

    const bean = createBeanGeometry().applyMatrix4(dummy.matrix);
    const colors = new Float32Array(bean.attributes.position.count * 3);
    const color = randomBrown().toArray();
    for (let j = 0; j < colors.length; j += 3) colors.set(color, j);
    return bean.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  });
  return mergeGeometries(beans);
}

export function BeanStream() {
  const flow = useRef<CurveModifierRef>(null);
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    // The curve is stored in a texture. Blend between its pixels, or the beans
    // snap from one to the next and get jagged edges. Not every phone can.
    if (!gl.extensions.has("OES_texture_float_linear")) return;
    const texture = flow.current!.splineTexure; // (sic)
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
  }, [gl]);

  useFrame((_, delta) => flow.current?.moveAlongCurve(delta * 0.02));

  return (
    <CurveModifier ref={flow} curve={curve}>
      {/* The bending happens on the GPU. three.js only knows the straight
          shape, and would cull the stream when that one is out of view. */}
      <mesh geometry={geometry} frustumCulled={false} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.4} />
      </mesh>
    </CurveModifier>
  );
}
