import * as THREE from './vendor/three.module.min.js';
import { group, material, mesh, oval, shadow } from './geometry.js';
import { greenShirt, redShirt, shirt, sleeve, sunglasses } from './outfit.js';

const { sin, cos, PI } = Math;
export const throwWindup = 0.11;
const throwDuration = 0.33;
const cream = material(0xffefcf);
const orange = material(0xff8b33, 18);
const black = new THREE.MeshBasicMaterial({ color: 0x000000 });

function plumage(body, feathers, outfit) {
  // Revolve one smooth contour from the flat base to the rounded crown.
  const contour = [
    [0, 0.14], [0.31, 0.16], [0.5, 0.22], [0.625, 0.36],
    [0.684, 0.6], [0.68, 0.85], [0.63, 1.13], [0.555, 1.38],
    [0.48, 1.56], [0.43, 1.7], [0.385, 1.865], [0.327, 1.985],
    [0.21, 2.072], [0, 2.11]
  ];
  const profile = new THREE.SplineCurve(contour.map(p => new THREE.Vector2(...p)));
  const depth = 0.86;
  const coat = new THREE.LatheGeometry(profile.getPoints(78), 64);
  coat.scale(1, 1, depth);
  mesh(body, coat, feathers);
  if (!outfit) return;

  // The bib follows the coat up to the neck, rounding over at the corners.
  const bib = new THREE.PlaneGeometry(1, 1, 48, 54);
  const pos = bib.attributes.position;
  const neck = 9 / (contour.length - 1);
  for (let i = 0; i < pos.count; i++) {
    const u = 2 * pos.getX(i), t = pos.getY(i) + 0.5;
    const { x: r, y } = profile.getPoint(neck * (t - 0.07 * t ** 6 * u ** 6));
    const a = u * (1.02 - 0.28 * t ** 4);
    pos.setXYZ(i, (r + 0.007) * sin(a), y, (r + 0.007) * cos(a) * depth);
  }
  bib.computeVertexNormals();
  mesh(body, bib, cream);
  shirt(body, profile, depth, outfit);
}

function face(body, aviators, disguise) {
  const eyes = group(body, 0, 1.848, disguise ? 0.35 : 0.294);
  for (const side of [-1, 1]) {
    const eye = group(eyes, side * 0.216);
    eye.rotation.set(-0.34, side * 0.49, 0, 'YXZ');
    if (disguise) oval(eye, cream, 0, 0, -0.024, 0.106, 0.105, 0.034);
    oval(eye, black, 0, 0, 0, 0.063, 0.077, 0.041);
  }

  // One tapered bill with a softly rounded tip.
  const bill = new THREE.SplineCurve([
    [0, -0.054], [0.108, -0.03], [0.139, 0.044], [0.106, 0.137],
    [0.044, 0.239], [0, 0.266]
  ].map(p => new THREE.Vector2(...p)));
  const beak = new THREE.LatheGeometry(bill.getPoints(30), 40);
  beak.scale(1, 1, 0.77);
  mesh(body, beak, orange, 0, 1.782, 0.328).rotation.x = PI / 2 + 0.18;
  if (!disguise) sunglasses(body, aviators);
  return eyes;
}

function flipper(body, side, feathers, outfit) {
  const shoulder = group(body, side * 0.436, 1.53, 0);
  function wingPoint(t, x, z, ease = 0) {
    return new THREE.Vector3(
      side * (0.59 * t + 0.09 * sin(PI * t)) + x * (0.204 - 0.166 * t + ease),
      -0.99 * t,
      z * (0.245 - 0.13 * t + ease) - 0.055 * t
    );
  }
  const wing = new THREE.SphereGeometry(1, 32, 24);
  const pos = wing.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = (1 - pos.getY(i)) / 2;
    const p = wingPoint(t, pos.getX(i), pos.getZ(i));
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  wing.computeVertexNormals();
  mesh(shoulder, wing, feathers);
  if (outfit) sleeve(shoulder, side, wingPoint, outfit);
  return shoulder;
}

function foot(parent, side) {
  const ankle = group(parent, side * 0.294, 0.15, 0.135);
  ankle.rotation.y = side * 0.25;
  const foot = new THREE.SphereGeometry(1, 48, 24);
  const pos = foot.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const toes = 0.036 * cos(x * 10) * Math.max(0, z) ** 3;
    pos.setXYZ(i, x * (0.258 + z * 0.07), Math.max(-0.14, y * 0.146 - z * 0.04), z * 0.465 + toes);
  }
  foot.computeVertexNormals();
  mesh(ankle, foot, orange);
  return ankle;
}

function marker(parent) {
  const disc = new THREE.MeshBasicMaterial({
    color: 0x80e5ff, opacity: 0.31, transparent: true, depthWrite: false
  });
  mesh(parent, new THREE.CircleGeometry(1.01, 96), disc, 0, 0.012, 0).rotation.x = -PI / 2;
  const ring = new THREE.MeshBasicMaterial({ color: 0x49c5ff });
  mesh(parent, new THREE.RingGeometry(0.98, 1.067, 96), ring, 0, 0.018, 0).rotation.x = -PI / 2;
  shadow(parent, 0, 0.023, 0, 0.92, 0.78, 0.47);
  shadow(parent, 0, 0.024, 0.1, 0.76, 0.55, 0.52, 0x193563);
}

export function createPenguin(scene, { guest = false, disguise = null } = {}) {
  const root = group(scene);
  const selection = group(root);
  if (!guest && !disguise) marker(selection);
  const feathers = material(disguise?.color ?? (guest ? 0x123675 : 0xd30909), 16);
  if (!disguise) feathers.specular.setHex(guest ? 0x20365c : 0x3d1816);
  const outfit = disguise ? null : guest ? redShirt : greenShirt;
  const figure = group(root);
  const body = group(figure);
  plumage(body, feathers, outfit);
  if (disguise) disguise.dress(body);
  const eyes = face(body, !guest, disguise);
  const limbs = [-1, 1].map(side => ({
    side, foot: foot(figure, side), arm: flipper(body, side, feathers, outfit)
  }));
  const hand = group(limbs[1].arm, 0.57, -0.94, -0.052);
  let pose = 'stand';
  let age = 0;
  function setPose(next) {
    pose = next;
    age = 0;
  }

  let phase = 0;
  let gait = 0;

  function animate(dt, time, distance, jump = 0) {
    age += dt;
    if (distance > 0 || (pose === 'throw' && age > throwDuration)) {
      setPose('stand');
    }
    const sit = pose === 'sit';
    body.rotation.x = sit ? -0.18 : 0;
    // Use distance, not frame count, to synchronize the stride with travel.
    phase += distance * PI / (1.65 * root.scale.x);
    gait = THREE.MathUtils.damp(gait, distance > 0 ? 1 : 0, 16, dt);
    const sway = sin(phase) * gait;
    body.rotation.z = sway * 0.098;
    body.position.y = sit ? -0.125 : 0.075 * sin(phase) ** 2 * gait;
    body.scale.y = 1 + 0.009 * sin(2.7 * time) * (1 - gait);
    eyes.scale.y = THREE.MathUtils.clamp(Math.abs(time % 4.6 - 3.4) * 12, 0.04, 1);
    for (const limb of limbs) {
      const lift = Math.max(0, limb.side * sin(phase)) ** 2 * gait;
      const swing = limb.side * cos(phase) * gait;
      limb.foot.position.y = sit ? 0.335 : 0.15 + lift * 0.2;
      limb.foot.position.z = sit ? 0.57 : 0.135 - swing * 0.255;
      limb.foot.rotation.x = sit ? -0.93 : -lift * 0.35 + jump * 0.57;
      limb.arm.rotation.x = -swing * 0.33;
      limb.arm.rotation.z = limb.side * (0.025 * sin(2.7 * time) + 0.12 * gait + 0.84 * jump);
      if (limb.side === 1 && pose === 'throw') {
        const liftArm = sin(PI * age / throwDuration);
        limb.arm.rotation.z = liftArm * 1.6;
        limb.arm.rotation.x = liftArm * (2.4 * THREE.MathUtils.smoothstep(age / throwWindup, 0.3, 1.18) - 1.2);
      }
    }
  }
  return {
    root, animate, setPose, hand, marker: selection, limbs,
    get isSitting() { return pose === 'sit'; },
    get isPosing() { return pose !== 'stand'; }
  };
}
