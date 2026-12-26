import * as THREE from './vendor/three.module.min.js';
import { group, material, mesh, oval, shadow } from './geometry.js';
import { lowerWall, upperWall, rise } from './floors.js';
import { packed, sand, sandBlock, sandInk, sunlit, trim } from './sand.js';

const courses = [sand(0xf7b960), trim, sand(0xf2b05a), sand(0xffc971)];

function wall(parent, points, floor, height, grains) {
  const rampart = [];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [endX, endZ] = points[i];
    const length = Math.hypot(endX - x, endZ - z);
    const span = group(parent, (x + endX) / 2, floor, (z + endZ) / 2);
    span.rotation.y = Math.atan2(z - endZ, endX - x);
    const width = length / Math.round(length / 1.55);
    const h = height / 4;
    // Scatter small clusters along the lip, just clear of the inside wall.
    for (let n = 0; n < length * 1.5; n++) {
      const origin = new THREE.Vector3((Math.random() - 0.5) * length, height + 0.12, 0.55);
      origin.applyQuaternion(span.quaternion).add(span.position);
      const delay = Math.random() * 0.53;
      for (let j = 0; j < 6; j++) {
        grains.push({
          origin, delay: delay + Math.random() * 0.14,
          velocity: new THREE.Vector3(Math.random() - 0.5, 0, 0.24 + Math.random()).applyQuaternion(span.quaternion),
          size: 0.022 + Math.random() * 0.046, height, floor
        });
      }
    }
    shadow(span, 0, 0.014, 0.55, length * 0.74, 1.12, 0.37, sandInk);
    sandBlock(span, packed, 0, -(floor + 0.57) / 2, 0, length + 0.42, floor + 0.57, 0.9);
    // Stagger the joints on alternate courses and overlap the angled corners.
    for (let row = 0; row < 4; row++) {
      let left = -length / 2 - 0.21;
      const end = length / 2 + 0.21;
      for (let j = 0; left < end; j++) {
        const seam = -length / 2 + (j + (row % 2 ? 0.5 : 1)) * width;
        const right = seam > length / 2 - 0.1 ? end : seam;
        const surface = courses[(row * 3 + j + i) % courses.length];
        sandBlock(span, surface, (left + right) / 2, (row + 0.5) * h, 0,
          right - left - 0.012, h - 0.012, 0.86);
        left = right;
      }
    }
    sandBlock(span, sunlit, 0, height + 0.09, 0, length + 0.46, 0.23, 1.04);
    const teeth = Math.round(length / 1.3);
    for (let j = 0; j < teeth; j++) {
      const localX = ((j + 0.5) / teeth - 0.5) * length;
      sandBlock(span, trim, localX, height + 0.47, 0, 0.72, 0.55, 0.84);
      if (points[i - 1] === upperWall[2]) {
        rampart.push(span.localToWorld(new THREE.Vector3(localX, height + 0.745, 0)));
      }
    }
  }
  return rampart;
}

function fallingSand(scene, grains) {
  const sand = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1), material(0xffffff), grains.length);
  const colors = [0xffecac, 0xc47a32, 0xffbf52, 0xe9952a].map(color => new THREE.Color(color));
  grains.forEach((grain, i) => { grain.color = colors[i % colors.length]; });
  sand.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sand.visible = false;
  sand.frustumCulled = false;
  sand.raycast = () => {};
  scene.add(sand);
  const grain = new THREE.Object3D();
  return time => {
    let count = 0;
    for (const { origin, delay, velocity, size, height, floor, color } of grains) {
      const t = time - delay;
      const drop = 9 * t * t;
      if (t < 0 || drop > height + 0.12) continue;
      grain.position.copy(origin).addScaledVector(velocity, t);
      grain.position.y = floor + height + 0.12 - drop;
      grain.rotation.set(t * 8, t * 15, 0);
      grain.scale.setScalar(size * Math.min(1, (height + 0.12 - drop) * 3));
      grain.updateMatrix();
      sand.setColorAt(count, color);
      sand.setMatrixAt(count++, grain.matrix);
    }
    sand.count = count;
    sand.visible = count > 0;
    sand.instanceMatrix.needsUpdate = true;
    if (count) sand.instanceColor.needsUpdate = true;
  };
}

function pennant(parent, height) {
  const pole = material(0x914622);
  mesh(parent, new THREE.CylinderGeometry(0.034, 0.047, 1.98, 12), pole, 0, height + 0.99, 0);
  oval(parent, material(0xffb620), 0, height + 2.01, 0, 0.095, 0.095, 0.095);
  const cloth = new THREE.PlaneGeometry(1, 1, 24, 4);
  const { position, uv } = cloth.attributes;
  position.setUsage(THREE.DynamicDrawUsage);
  const flag = material(0xff3930);
  flag.emissive.setHex(0x8c1412);
  flag.side = THREE.DoubleSide;
  const banner = mesh(parent, cloth, flag, 0, height + 1.51, 0);
  const center = banner.localToWorld(new THREE.Vector3(-0.53, 0, 0));
  const duration = 1.25;
  let age = duration;
  function ripple() {
    const envelope = Math.min(1, age * 18) * (1 - age / duration) ** 1.4;
    for (let i = 0; i < position.count; i++) {
      // Anchor the hoist and let the wave travel towards the free tip.
      const t = uv.getX(i);
      const wave = Math.sin(t * Math.PI * 2);
      const offset = (uv.getY(i) - 0.5) * 0.74 * (1 - t);
      const phase = 24 * age - 8 * t + offset;
      const swing = envelope * t;
      position.setXYZ(i, -1.32 * t + 0.13 * swing * Math.cos(phase * 2),
        offset + wave * 0.08 + 0.29 * swing * Math.sin(phase),
        wave * 0.14 + 0.41 * swing * Math.cos(phase));
    }
    position.needsUpdate = true;
    cloth.computeVertexNormals();
    cloth.computeBoundingSphere();
  }
  ripple();
  return {
    hit(raycaster, padding = 0) {
      return raycaster.intersectObject(banner, false).length > 0 ||
        (padding > 0 && raycaster.ray.distanceToPoint(center) <= padding);
    },
    activate() { age = 0; },
    update(dt) {
      if (age >= duration) return;
      age = Math.min(duration, age + dt);
      ripple();
    }
  };
}

// A narrow recessed arch under the tower ledge.
function arch(parent, height, angle) {
  const slot = group(parent, 0, height - 1.02, 0);
  slot.rotation.y = angle;
  const opening = new THREE.Shape();
  opening.moveTo(-0.16, -0.34);
  opening.lineTo(0.16, -0.34);
  opening.absarc(0, 0.24, 0.16, 0, Math.PI);
  opening.closePath();
  mesh(slot, new THREE.ShapeGeometry(opening), material(0x773d24), 0, 0, 0.782);
  sandBlock(slot, sunlit, 0, -0.36, 0.8, 0.52, 0.12, 0.18, 0.03);
}

function tower(parent, [x, z], floor, height, angle, flag) {
  const keep = group(parent, x, 0, z);
  keep.rotation.y = angle;
  shadow(keep, 0, floor + 0.018, 0.12, 1.89, 1.88, 0.46, sandInk);
  sandBlock(keep, trim, 0, (height - 0.58) / 2, 0, 1.56, height + 0.58, 1.56, 0.085);
  sandBlock(keep, packed, 0, floor + 0.16, 0, 1.76, 0.36, 1.76);
  sandBlock(keep, packed, 0, height - 0.22, 0, 1.72, 0.19, 1.72);
  sandBlock(keep, sunlit, 0, height, 0, 1.94, 0.27, 1.94);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      sandBlock(keep, trim, side * 0.615, height + 0.45, end * 0.615, 0.69, 0.68, 0.69);
    }
  }
  arch(keep, height, 0);
  if (flag) return pennant(keep, height + 0.15);
}

export function buildCastle(scene) {
  const grains = [];
  wall(scene, lowerWall, 0, 3.18, grains);
  const rampart = wall(scene, upperWall, rise, 3.53, grains);
  const left = tower(scene, lowerWall[0], 0, 3.25, 0.25, true);
  const middle = tower(scene, upperWall[0], 0, 5.12, 0.38, true);
  tower(scene, upperWall[2], rise, 5.16, 0, false);
  tower(scene, upperWall[3], rise, 5.16, 0, false);
  const right = tower(scene, upperWall.at(-1), rise, 4.45, -0.26, true);
  return { flags: [left, middle, right], rampart, sandfall: fallingSand(scene, grains) };
}
