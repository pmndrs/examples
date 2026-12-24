import * as THREE from "three";

const LENGTH = 0.5; // x, half the long axis
const THICKNESS = 0.3; // y, the groove is cut into the +y side
const WIDTH = 0.38; // z
const GROOVE_DEPTH = 0.23;
const GROOVE_WIDTH = 0.11;

/** A sphere squashed into an ellipsoid, with a groove pushed into its top. */
export function createBeanGeometry(segments = 20) {
  const geometry = new THREE.SphereGeometry(
    1,
    segments,
    Math.round(segments * 0.7),
  );
  geometry.scale(LENGTH, THICKNESS, WIDTH);

  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    if (y <= 0) continue;
    // Deepest along the middle (z = 0), and closing towards both tips
    const across = Math.exp(-((z / GROOVE_WIDTH) ** 2));
    const along = 1 - (x / LENGTH) ** 2;
    position.setY(i, y - GROOVE_DEPTH * across * along * (y / THICKNESS));
  }

  geometry.computeVertexNormals();
  return geometry;
}

export function randomBrown() {
  const { randFloat } = THREE.MathUtils;
  return new THREE.Color().setHSL(
    randFloat(0.04, 0.07),
    randFloat(0.45, 0.65),
    randFloat(0.05, 0.12),
  );
}
