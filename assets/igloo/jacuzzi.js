import * as THREE from './vendor/three.module.min.js';
import { group, material, mesh, oval, shadow } from './geometry.js';
import { rise, tub, tubAccess } from './floors.js';

const { sin, cos, PI } = Math;
const surface = 0.62;

function buildTub(parent) {
  const radius = tub.radius;
  const steel = material(0x506a81, 44);
  const enamel = material(0xf8fdff, 42);
  shadow(parent, 0, 0.012, 0, 1.85, 1.76, 0.42, 0x9f5527);
  shadow(parent, 0, 0.014, 0, 1.52, 1.45, 0.54, 0x6c3825);
  const shell = mesh(parent, new THREE.CylinderGeometry(radius - 0.08, radius - 0.08, 0.6, 48),
    material(0x6c3321), 0, 0.3);
  const wood = [0xc57037, 0xe69750, 0xd37c3e, 0xe38a45].map(c => material(c));
  const slice = PI / 12;
  const stave = new THREE.CylinderGeometry(radius - 0.045, radius - 0.045, 0.56, 4, 1, true, 0, slice - 0.018);
  for (let i = 0; i < 24; i++) mesh(parent, stave, wood[i % 4], 0, 0.325).rotation.y = i * slice;

  function ring(r, tube, height, color, flatten = 1) {
    const hoop = mesh(parent, new THREE.TorusGeometry(r, tube, 12, 64), color, 0, height);
    hoop.rotation.x = -PI / 2;
    hoop.scale.z = flatten;
    return hoop;
  }
  for (const y of [0.11, 0.49]) ring(radius - 0.046, 0.031, y, steel, 1.32);
  ring(radius - 0.124, 0.13, 0.6, material(0x7faaba), 0.78);
  const lip = ring(radius - 0.12, 0.12, 0.682, enamel, 0.72);
  for (const side of [-1, 1]) {
    oval(parent, material(side < 0 ? 0x0792ce : 0xff422e), side * 0.09, 0.766, 1.11, 0.068, 0.025, 0.061);
  }

  const water = mesh(parent, new THREE.CircleGeometry(1.04, 64), new THREE.MeshBasicMaterial({
    vertexColors: true
  }), 0, surface);
  const colors = [];
  for (let i = 0; i < water.geometry.attributes.position.count; i++) {
    colors.push(...new THREE.Color(i ? 0x039cc5 : 0x63f9f1).toArray());
  }
  water.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  water.rotation.x = -PI / 2;
  return [shell, lip, water];
}

function jets(parent) {
  const count = 32;
  const foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), material(0xffffff), count);
  const bubble = new THREE.Object3D();
  for (let i = 0; i < count; i++) foam.setColorAt(i, new THREE.Color(i % 3 ? 0xddffff : 0x84ffff));
  parent.add(foam);
  const ripples = [];
  for (let i = 0; i < 6; i++) {
    const arc = new THREE.RingGeometry(0.81, 0.85, 16, 1, i * PI / 3, 0.28 + 0.15 * (i % 3));
    const ripple = mesh(parent, arc, new THREE.MeshBasicMaterial({color: 0xa5ffff}), 0, surface + 0.005);
    ripple.rotation.x = -PI / 2;
    ripples.push(ripple);
  }
  return (time, splash) => {
    for (let i = 0; i < count; i++) {
      const phase = (time * (0.71 + i % 5 * 0.1) + i * 0.618) % 1;
      const a = i * 2.4 + 0.12 * sin(time + i);
      const r = 0.58 + 0.31 * (i % 6) / 5;
      const lift = i % 3 === 0 ? phase * phase * 0.32 : 0;
      bubble.position.set(r * sin(a), surface + lift + splash * (0.12 + 0.09 * (i % 4)), r * cos(a));
      const size = (0.047 + 0.026 * (i % 4)) * sin(PI * phase);
      bubble.scale.set(size, size * (0.67 + lift + splash), size);
      bubble.updateMatrix();
      foam.setMatrixAt(i, bubble.matrix);
    }
    foam.instanceMatrix.needsUpdate = true;
    ripples.forEach((arc, i) => arc.scale.setScalar(1 + 0.08 * sin(3 * time + i)));
  };
}

export function createJacuzzi(room, penguin) {
  const root = group(room, tub.x, rise, tub.z);
  const targets = buildTub(root);
  const bubbles = jets(root);
  const position = penguin.root.position;
  const center = new THREE.Vector3(tub.x, rise + 0.09, tub.z);
  let soaking = false, jump = null, splash = 0;

  function hop(enter, toward) {
    const end = enter ? center : tubAccess(toward).setY(rise);
    jump = { start: position.clone(), end, enter, age: 0 };
    penguin.setPose('stand');
    penguin.marker.visible = false;
    penguin.root.rotation.y = Math.atan2(end.x - position.x, end.z - position.z);
    if (!enter) splash = 1;
  }

  function update(dt, time) {
    if (jump) {
      jump.age += dt;
      const t = Math.min(1, jump.age / 0.52);
      const arc = 4 * t * (1 - t);
      position.lerpVectors(jump.start, jump.end, t);
      position.y += 0.94 * arc;
      penguin.animate(dt, time, 0, arc);
      if (t === 1) {
        soaking = jump.enter;
        jump = null;
        penguin.marker.visible = !soaking;
        if (soaking) splash = 1;
      }
    }
    if (soaking && !jump) {
      position.y = center.y + 0.028 * sin(time * 3);
      penguin.root.rotation.y = PI;
      penguin.animate(dt, time, 0);
    }
    bubbles(time, sin(PI * splash));
    splash = Math.max(0, splash - dt * 2.7);
  }

  return {
    targets, update, hop,
    get jumping() { return !!jump; },
    get soaking() { return soaking; }
  };
}
