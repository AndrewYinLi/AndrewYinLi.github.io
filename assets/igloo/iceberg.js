import * as THREE from './vendor/three.module.min.js';
import { group, mesh } from './geometry.js';

const { PI, sin, cos } = Math;
const { smoothstep } = THREE.MathUtils;

// Each ring describes a cross-section of ice from the waterline up to the snow.
function glacier(parent, x, z, rx, rz, rings, sides, seed) {
  const points = [], colors = [];
  const layers = rings.map(([y, radius, dx, dz, roughness, tint]) => {
    const color = new THREE.Color(tint);
    return Array.from({ length: sides }, (_, i) => {
      const a = 2 * PI * i / sides;
      const r = radius * (1 + 0.055 * sin(5 * a + seed) + 0.073 * cos(3 * a - seed));
      const height = y + roughness * (0.58 * sin(3 * a + seed) + 0.42 * cos(7 * a));
      return { position: [x + dx + rx * r * cos(a), height, z + dz - rz * r * sin(a)], color };
    });
  });
  function face(...vertices) {
    for (const vertex of vertices) {
      points.push(...vertex.position);
      colors.push(vertex.color.r, vertex.color.g, vertex.color.b);
    }
  }
  for (let row = 1; row < layers.length; row++) {
    const lower = layers[row - 1], upper = layers[row];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      face(lower[i], lower[j], upper[i]);
      if (rings[row][1]) face(lower[j], upper[j], upper[i]);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  mesh(parent, shape, new THREE.MeshLambertMaterial({ vertexColors: true }));
}

function iceberg(parent, floes) {
  // A wide shelf with a blue undercut, a scalloped snow line and broken ridges.
  glacier(parent, 0, 0, 11.1, 8.3, [
    [-0.18, 1, 0, 0, 0, 0x147ecc],
    [0.32, 1.01, 0, 0, 0.1, 0x20c2eb],
    [1.58, 0.94, 0, 0, 0.48, 0x7fe5ff],
    [1.81, 0.95, 0, 0, 0.48, 0xe0ffff],
    [2.12, 0.88, 0, 0, 0.35, 0xe9faff],
    [2.44, 0, 0, 0, 0, 0x78bfe6]
  ], 32, 0.8);

  const ridges = [
    [-5.1, -1.4, 4.3, 4.5, 6.4, -0.92], [-0.1, -2.4, 5, 4.1, 8.75, 0.72],
    [4.9, -1.8, 4.3, 3.85, 5.85, 1.18], [-2.5, 1, 4.45, 3.5, 5.3, -1.52],
    [2.8, 1.46, 3.75, 3.1, 4.45, 0.68], [-7.3, 1, 1.64, 2.28, 3.75, -0.48]
  ];
  for (const [i, [x, z, rx, rz, top, lean]] of ridges.entries()) {
    const h = top - 2;
    glacier(parent, x, z, rx, rz, [
      [1.38, 1.04, 0, 0, 0.18, 0x399ddd],
      [2 + h * 0.27, 0.89, 0, 0, h * 0.13, 0x66d5fb],
      [2 + h * 0.68, 0.55, lean * 0.72, 0, h * 0.24, 0xa7eaff],
      [2 + h * 0.72, 0.57, lean * 0.72, 0, h * 0.24, 0xeaffff],
      [top - 0.24, 0.32, lean, -0.23, 0.32, 0xffffff],
      [top, 0, lean, -0.23, 0, 0xffffff]
    ], 9 + i % 4, i * 2.13);
  }
  // Small chunks floating at the edge give the main mass a sense of scale.
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    const r = 0.39 + 0.18 * (i % 4);
    glacier(floes, 12.1 * sin(a), 9.34 * cos(a), r, r * 0.74, [
      [-0.25, 1, 0, 0, 0, 0x119ede], [0.14, 0.94, 0, 0, 0.09, 0x85edff],
      [0.29, 0.82, 0, 0, 0.09, 0xf4ffff], [0.38, 0, 0, 0, 0, 0xffffff]
    ], 7, i);
  }
}

// Water thrown out by the roll stays in ocean coordinates.
function wake(scene, sea) {
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5),
    new THREE.MeshBasicMaterial(), 190);
  const drop = new THREE.Object3D();
  const foam = new THREE.Color(0xf4ffff), water = new THREE.Color(0x78efff);
  for (let i = 0; i < drops.count; i++) drops.setColorAt(i, i % 3 ? foam : water);
  drops.frustumCulled = false;
  drops.visible = false;
  scene.add(drops);
  return age => {
    drops.visible = age > 0 && age < 0.95;
    if (!drops.visible) return;
    for (let i = 0; i < drops.count; i++) {
      const a = 2.4 * i;
      const t = age - (i % 9) * 0.033;
      const speed = 2.6 + (i % 5) * 0.55;
      const h = t * (speed - 7.6 * t);
      const r = 0.92 + 0.46 * t;
      const size = h > 0 ? (0.08 + (i % 4) * 0.03) * (1 - t) : 0;
      drop.position.set(11.5 * r * sin(a), sea + h, 8.8 * r * cos(a));
      drop.scale.set(size, 1.9 * size, size);
      drop.rotation.set(Math.atan2(4.5, speed - 15.2 * t), a, 0, 'YXZ');
      drop.updateMatrix();
      drops.setMatrixAt(i, drop.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}

export function createIsland(scene, sea) {
  const pivot = group(scene, 0, sea, 0);
  const land = group(pivot, 0, -sea, 0);
  const axis = new THREE.Vector3(1, 0, -0.27).normalize();
  const ice = group(pivot);
  ice.quaternion.setFromAxisAngle(axis, PI);
  const floes = group(scene);
  const spray = wake(scene, sea);
  ice.visible = floes.visible = false;
  let elapsed = 0;
  const turn = 1.65, hold = 2.35, settle = 0.85;
  const second = turn + hold;
  const duration = second + turn + settle;

  return {
    land,
    get active() { return ice.visible; },
    start() {
      if (!ice.children.length) iceberg(ice, floes);
      elapsed = 0;
      ice.visible = true;
    },
    update(dt) {
      elapsed += dt;
      if (elapsed >= duration) {
        pivot.quaternion.identity();
        pivot.position.y = sea;
        pivot.scale.setScalar(1);
        ice.visible = floes.visible = false;
        return;
      }
      const phase = elapsed < second ? elapsed : elapsed - second;
      const t = smoothstep(phase, 0, turn);
      const lift = sin(PI * t);
      const landing = Math.max(0, phase - turn);
      spray(phase - turn + 0.28);
      const emerged = smoothstep(elapsed, turn - 0.26, turn + 0.12) - smoothstep(elapsed, second, second + 0.28);
      floes.visible = emerged > 0;
      floes.position.y = sea - (1 - emerged) * 0.5 + 0.055 * sin(6 * elapsed);
      const bob = Math.exp(-4.6 * landing) * sin(11 * landing) * (1 - smoothstep(landing, 0.5, settle));
      const angle = (elapsed < second ? 0 : PI) + PI * t + 0.085 * bob;
      pivot.quaternion.setFromAxisAngle(axis, angle);
      pivot.scale.setScalar(1 - 0.24 * lift);
      pivot.position.y = sea + 1.17 * lift - 0.56 * bob;
    }
  };
}
