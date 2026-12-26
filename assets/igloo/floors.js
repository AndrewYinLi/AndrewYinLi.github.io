import * as THREE from './vendor/three.module.min.js';
import { group, mesh, outline, shadow } from './geometry.js';
import { sand, sandBlock, sandInk, trim, sunlit, packed } from './sand.js';

export const upper = { x: 2.57, z: -1.93, rx: 7.32, rz: 5.97 };
export const lower = { x: -3.25, z: 2.75, rx: 6.62, rz: 5.45 };
export const rise = 1.08;
export const chair = { x: 7.27, z: -0.3 };
export const tub = { x: upper.x, z: upper.z - 0.25, radius: 1.24 };
const clearance = tub.radius + 0.62;
const chairEdge = chair.x - 1.55;
const angle = -Math.atan2(0.6, 0.8);
const top = -0.18, run = 1.8, halfWidth = 2.42;
const bottom = top + run;
const steps = 4;
const along = new THREE.Vector3(0.8, 0, 0.6);
const across = new THREE.Vector3(-0.6, 0, 0.8);

function stairPoint(u, v) {
  return along.clone().multiplyScalar(u).addScaledVector(across, v);
}

// The foundations and curtain walls share a footprint. Both ends of the
// raised terrace lie on the line at the head of the stairs.
const edgeAt = x => [x, (top + 0.6 * x) / 0.8];
const junction = edgeAt(-4.17);
export const lowerWall = [[-9.98, 3.55], [-9.98, 1.34], [-6.47, -2.3], junction];
export const upperWall = [junction, [-3.42, -5.74], [-0.83, -7.52], [5.82, -7.52],
  [9.53, -3.98], [9.95, -1.8], [9.95, 0]];

function terrace(parent, points, height, tint) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
  const slab = new THREE.ExtrudeGeometry(shape, {
    depth: height + 0.48, bevelSegments: 2, bevelSize: 0.065, bevelThickness: 0.07
  });
  slab.rotateX(-Math.PI / 2);
  slab.translate(0, -0.55, 0);
  const top = new THREE.MeshLambertMaterial({ color: tint, map: trim.map });
  const base = mesh(parent, slab, [top, sand(0xd99348)]);
  outline(base, sandInk, 0.029);
  return base;
}

export function buildLanding(parent) {
  shadow(parent, lower.x, -0.59, lower.z, 8.15, 6.8, 0.63, sandInk);
  shadow(parent, upper.x, -0.59, upper.z, 8.8, 7.5, 0.63, sandInk);
  terrace(parent, [...lowerWall, edgeAt(3.4), [3.4, 3.62], [2.68, 5.48], [0.63, 7.38],
    [-1.5, 8.17], [-5.02, 8.17], [-7.69, 7.06], [-9.4, 5.3]], 0, 0xefcf94);
  const landing = terrace(parent, [...upperWall, [9.33, 1.4], [7.8, 2.63], edgeAt(5)], rise, 0xefd6a3);
  const flight = group(parent);
  flight.rotation.y = angle;
  const surfaces = [landing];
  shadow(flight, 0, 0.01, top + 0.4, 4.25, 2.3, 0.38, sandInk);
  for (let i = 1; i < steps; i++) {
    const h = rise * (1 - i / steps);
    const step = sandBlock(flight, trim, 0, h / 2, top + (i - 0.5) * run / steps,
      2 * halfWidth, h, run / steps, 0.036);
    sandBlock(flight, sunlit, 0, h - 0.04, top + i * run / steps - 0.18,
      2 * halfWidth + 0.03, 0.095, 0.46, 0.03);
    surfaces.push(step);
  }
  for (const side of [-1, 1]) {
    const count = side < 0 ? 2 : 1;
    const width = side < 0 ? 1.22 : 1.36;
    for (let i = 0; i < count; i++) {
      const x = side * (halfWidth + width * (i + 0.5));
      sandBlock(flight, packed, x, 0.6, top + 0.05, width - 0.02, 1.2, 0.52);
      sandBlock(flight, sunlit, x, 1.25, top + 0.05, width, 0.19, 0.67, 0.045);
    }
  }
  return surfaces;
}

export function floorHeight(point) {
  const v = across.dot(point);
  if (Math.abs(along.dot(point)) > halfWidth) return v <= top ? rise : 0;
  const step = THREE.MathUtils.clamp(Math.ceil((v - top) / (run / steps)), 0, steps);
  return rise * (1 - step / steps);
}

// The two short walls are solid. Crossing is possible only through the stairwell.
export function constrainStairs(point, from) {
  const u = along.dot(point), v = across.dot(point);
  if (Math.abs(u) < halfWidth - 0.43 || v < top - 0.65 || v > bottom) return;
  if (Math.abs(along.dot(from)) < halfWidth - 0.43 && across.dot(from) > top - 0.65 && across.dot(from) < bottom) {
    point.addScaledVector(along, Math.sign(u) * (halfWidth - 0.44) - u);
  } else {
    point.addScaledVector(across, (across.dot(from) < top ? top - 0.66 : bottom + 0.01) - v);
  }
}

// Use the nearest clear lane through the steps when a click changes levels.
function stairRoute(from, to) {
  const v0 = across.dot(from), v1 = across.dot(to);
  if (Math.max(v0, v1) <= top - 0.65 || Math.min(v0, v1) >= bottom) return [to];
  const start = THREE.MathUtils.clamp(v0, top - 0.65, bottom);
  const end = THREE.MathUtils.clamp(v1, top - 0.65, bottom);
  if (start === end) return [to];
  const lane = v => {
    const u = THREE.MathUtils.lerp(along.dot(from), along.dot(to), (v - v0) / (v1 - v0));
    return THREE.MathUtils.clamp(u, -halfWidth + 0.48, halfWidth - 0.48);
  };
  return [stairPoint(lane(start), start), stairPoint(lane(end), end), to];
}

// Two sloping edges leave room on either side of the chair. A segment
// crossing both edges only needs one extra waypoint, at their meeting point.
export function route(from, to) {
  const path = stairRoute(from, to);
  for (let i = 0; i < path.length; i++) {
    const a = i ? path[i - 1] : from, b = path[i];
    if ((a.z - chair.z) * (b.z - chair.z) >= 0) continue;
    const x = THREE.MathUtils.lerp(a.x, b.x, (chair.z - a.z) / (b.z - a.z));
    if (x > chairEdge) {
      path.splice(i, 0, new THREE.Vector3(chairEdge, 0, chair.z));
      break;
    }
  }
  return aroundTub(from, path);
}

function besideTub(point) {
  const angle = Math.atan2(point.z - tub.z, point.x - tub.x);
  return rimPoint(angle);
}

// Hop over the near lip so the player stays in view below the fireplace.
export function tubAccess(point) {
  const side = Math.atan2(point.x - tub.x, point.z - tub.z);
  return rimPoint(Math.PI / 2 - THREE.MathUtils.clamp(side, -0.5, 0.5));
}

function rimPoint(angle) {
  return new THREE.Vector3(tub.x + clearance * Math.cos(angle), 0, tub.z + clearance * Math.sin(angle));
}

// Follow the nearer pair of tangents when a route crosses the tub. Short
// chords along the arc keep the penguin clear of the rim and the staircase.
function aroundTub(from, path) {
  const result = [];
  const angle = p => Math.atan2(p.z - tub.z, p.x - tub.x);
  const tangent = p => Math.acos(Math.min(1, clearance / Math.hypot(p.x - tub.x, p.z - tub.z)));
  for (const to of path) {
    const start = angle(from);
    const delta = angle(to) - start;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const entry = tangent(from);
    const arc = Math.abs(turn) - entry - tangent(to);
    if (arc > 0.001) {
      const count = Math.ceil(arc / 0.42);
      for (let i = 0; i <= count; i++) {
        result.push(rimPoint(start + Math.sign(turn) * (entry + arc * i / count)));
      }
    }
    result.push(to);
    from = to;
  }
  return result;
}

export function constrainFloor(point) {
  const { x, z, rx, rz } = across.dot(point) <= top ? upper : lower;
  const radius = Math.hypot((point.x - x) / (rx - 0.72), (point.z - z) / (rz - 0.72));
  if (radius > 1) {
    point.x = x + (point.x - x) / radius;
    point.z = z + (point.z - z) / radius;
  }
  point.x = Math.min(point.x, chairEdge + 0.36 * Math.abs(point.z - chair.z));
  if (Math.hypot(point.x - tub.x, point.z - tub.z) < clearance) point.copy(besideTub(point));
}
