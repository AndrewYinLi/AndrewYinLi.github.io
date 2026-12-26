import * as THREE from './vendor/three.module.min.js';
import { block, group, material, mesh, outline, oval, shadow } from './geometry.js';

import { buildLanding, upper, rise } from './floors.js';
import { buildCastle } from './castle.js';
import { sunlit, trim, packed, sandInk, sandBlock } from './sand.js';
import { outside } from './outside.js';
import { windowView } from './window.js';

const { PI, cos, sin } = Math;

// Leave room for the penguin's body in front of the projecting trim.
function barrier(frame, overhang) {
  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(frame.quaternion);
  return new THREE.Plane(normal, -normal.dot(frame.position) - overhang * frame.scale.z - 0.55);
}

function door(parent) {
  const frame = group(parent, -7.91, 0, 0.16);
  frame.rotation.y = 0.805;
  frame.scale.setScalar(0.90);
  const width = 2.43, height = 2.54;
  const wood = [0xba512b, 0xd26b35, 0xe27b40, 0xca592c].map(c => material(c));
  const metal = material(0x344564);
  const brass = material(0xffb736, 30);
  shadow(frame, 0, 0.01, 0, 2.4, 0.84, 0.5, sandInk);

  block(frame, material(0x5b2f30), 0, height / 2, 0, width, height, 0.14, 0.025);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * width / 6;
    block(frame, wood[i % 4], x, height / 2, 0.12, width / 6 - 0.025, height, 0.11, 0.02);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      sandBlock(frame, i === 1 ? sunlit : trim, side * (width / 2 + 0.21), (i + 0.5) * height / 3,
        -0.3, 0.42, height / 3 - 0.018, 1.36);
    }
  }
  sandBlock(frame, sunlit, 0, height + 0.23, -0.27, width + 1.07, 0.46, 1.42);
  for (const y of [0.51, 2.01]) {
    block(frame, metal, -0.94, y, 0.215, 0.59, 0.135, 0.075, 0.03);
    oval(frame, brass, -0.73, y, 0.26, 0.032, 0.032, 0.02);
  }
  oval(frame, metal, 0.78, 1.2, 0.21, 0.175, 0.175, 0.04);
  oval(frame, brass, 0.78, 1.2, 0.335, 0.135, 0.135, 0.14);
  return barrier(frame, 0.38);
}

function windowFrame(parent, camera, renderer) {
  const frame = group(parent, 7.05, rise + 2.05, -5.04);
  frame.rotation.y = -0.762;
  frame.scale.setScalar(0.86);
  block(frame, packed, 0, 0, -0.45, 2.66, 2.22, 1.02, 0.09);
  windowView(frame, camera, renderer);
  outline(block(frame, sunlit, 0, 1.12, -0.18, 3.04, 0.4, 1.26, 0.075), sandInk, 0.039);
  outline(block(frame, sunlit, 0, -1.08, -0.26, 3.14, 0.26, 1.58, 0.07), sandInk, 0.039);

  const curtain = material(0xf45b39);
  curtain.emissive.setHex(0x751d0c);
  curtain.side = THREE.DoubleSide;
  const tie = material(0xffc333);
  for (const side of [-1, 1]) {
    block(frame, trim, side * 1.22, 0, 0, 0.23, 2, 0.36);
    const fabric = new THREE.PlaneGeometry(1, 1, 40, 24);
    const position = fabric.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i), t = 0.5 - position.getY(i);
      const width = 0.19 + 0.59 * Math.pow(Math.abs(t - 0.68) / 0.68, 0.85);
      const folds = cos(5 * PI * u);
      position.setXYZ(i,
        side * (1.03 - width * 0.35) + u * width,
        1.01 - 1.84 * t + 0.03 * folds * t,
        0.34 + 0.085 * folds * width + 0.08 * sin(PI * t));
    }
    fabric.computeVertexNormals();
    mesh(frame, fabric, curtain);
    block(frame, tie, side * 0.955, -0.24, 0.42, 0.30, 0.14, 0.16, 0.052);
  }
  return barrier(frame, 0.53);
}

export function buildRoom(scene, camera, renderer) {
  const palms = outside(scene.parent);
  const { flags, rampart, sandfall } = buildCastle(scene);
  const stage = group(scene, upper.x, rise, -3.17);
  stage.scale.setScalar(0.81);
  const back = new THREE.Plane(new THREE.Vector3(0, 0, 1), 5.08);
  const surfaces = buildLanding(scene);
  return { barriers: [door(scene), windowFrame(scene, camera, renderer), back], stage, surfaces, flags, palms, rampart, sandfall };
}
