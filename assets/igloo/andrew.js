import * as THREE from './vendor/three.module.min.js';
import { block, group, material, outline, oval, shadow } from './geometry.js';
import { chair, rise } from './floors.js';
import { createPenguin } from './penguin.js';

const seatHeight = 0.6;

function lawnChair(parent) {
  const white = material(0xf6fbff);
  const shade = material(0xc2d8eb);
  const screw = material(0x849bb3, 36);
  const ink = 0x657791;
  shadow(parent, 0, 0.012, 0, 1.94, 1.62, 0.36, 0x864227);
  shadow(parent, 0, 0.014, 0.08, 1.55, 1.23, 0.27, 0x593d3d);

  // A gently splayed fan of slats forms the reclining back.
  const back = group(parent, 0, 0.5, -0.72);
  back.rotation.x = -0.29;
  for (let i = -3; i <= 3; i++) {
    const height = 2.33 - 0.048 * i * i;
    const slat = group(back, i * 0.303);
    slat.rotation.z = -i * 0.014;
    outline(block(slat, white, 0, height / 2, 0, 0.294, height, 0.155, 0.07), ink, 0.017);
  }
  block(back, shade, 0, 1.5, -0.127, 2.18, 0.21, 0.13);
  for (let i = 0; i < 6; i++) {
    block(parent, white, 0, seatHeight - 0.068, -0.54 + i * 0.272, 1.96, 0.136, 0.258, 0.04);
  }
  shadow(parent, 0, seatHeight + 0.004, 0.1, 1, 0.86, 0.52);
  outline(block(parent, white, 0, 0.407, 0.824, 2, 0.21, 0.15, 0.035), ink, 0.02);
  for (const side of [-1, 1]) {
    const x = side * 1.015;
    const rear = block(parent, shade, x, 0.313, -0.12, 0.18, 0.224, 1.97);
    rear.rotation.x = -0.24;
    outline(rear, ink, 0.018);
    outline(block(parent, white, x, 0.45, 0.566, 0.218, 0.9, 0.26, 0.04), ink, 0.019);
    outline(block(parent, white, x, 0.92, 0, 0.38, 0.144, 1.968, 0.067), ink, 0.02);
    oval(parent, screw, side * 0.84, 0.405, 0.9, 0.043, 0.043, 0.014);
    for (const z of [0.566, -1.03]) shadow(parent, x, 0.018, z, 0.33, 0.24, 0.52, 0x663c36);
  }
}

export function createAndrew(room) {
  const seat = group(room, chair.x, rise, chair.z);
  seat.rotation.y = -0.48;
  seat.scale.setScalar(0.67);
  lawnChair(seat);
  const andrew = createPenguin(seat, { guest: true });
  andrew.root.position.set(0, seatHeight, 0.14);
  andrew.setPose('sit');
  andrew.animate(0, 0, 0);
  return andrew;
}
