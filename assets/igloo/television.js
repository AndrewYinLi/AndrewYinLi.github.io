import * as THREE from './vendor/three.module.min.js';
import { block, group, material, mesh, outline, oval, shadow } from './geometry.js';
import { walrusRace, fishNews, portalDebate } from './channels.js';

const ink = 0x121b2c;
const charcoal = material(0x263346);
const steel = material(0x728297, 36);
const silver = material(0xdce2ec, 32);
const black = material(0x0d1323);
silver.side = THREE.DoubleSide;

const speakerOffset = 2.69;

function speaker(parent, side) {
  const cabinet = group(parent, side * speakerOffset, 0, -3.69);
  cabinet.rotation.y = -side * 0.18;
  shadow(cabinet, 0, 0.016, 0.1, 0.91, 0.73, 0.63);
  outline(block(cabinet, charcoal, 0, 1.11, 0, 1.13, 2.19, 0.8, 0.085), ink, 0.036);
  block(cabinet, steel, 0, 1.12, 0.39, 1.05, 2.07, 0.07, 0.03);
  block(cabinet, black, 0, 1.12, 0.43, 1, 2.01, 0.05, 0.022);
  for (const [y, size] of [[1.48, 1.12], [0.59, 0.76]]) {
    const driver = group(cabinet, 0, y, 0.46);
    driver.scale.setScalar(size);
    mesh(driver, new THREE.TorusGeometry(0.347, 0.031, 10, 40), steel);
    mesh(driver, new THREE.TorusGeometry(0.286, 0.036, 10, 40), charcoal);
    const cone = new THREE.CylinderGeometry(0.272, 0.12, 0.105, 40, 1, true);
    mesh(driver, cone, silver, 0, 0, 0.035).rotation.x = Math.PI / 2;
    oval(driver, black, 0, 0, 0.07, 0.136, 0.136, 0.084);
  }
  return cabinet;
}

function smokePlume(fire) {
  const plume = group(fire, 0, 0.48, 0.56);
  const cloud = new THREE.SphereGeometry(1, 12, 8);
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const vapor = new THREE.MeshLambertMaterial({
      color: i % 2 ? 0x959ca5 : 0xc4c8cf, transparent: true, depthWrite: false
    });
    return mesh(plume, cloud, vapor);
  });
  return age => {
    plume.visible = age < 1.7;
    if (!plume.visible) return;
    puffs.forEach((puff, i) => {
      const t = THREE.MathUtils.clamp((age - i * 0.065) / 1.15, 0, 1);
      const size = 0.12 + 0.32 * t;
      puff.position.set((i % 3 - 1) * 0.49 + 0.19 * Math.sin(6 * t + i * 0.7),
        t * (1.85 + 0.28 * Math.cos(i)), 0.45 * Math.sqrt(t));
      puff.scale.set(size * 1.15, size, size);
      puff.material.opacity = 0.74 * Math.sin(Math.PI * t) * (1 - t ** 2);
    });
  };
}

function hearth(parent) {
  const fire = group(parent, 0, 0, -3.91);
  const stone = material(0xa4a3ab);
  const stoneEdge = 0x484655;
  const timber = material(0x994326);
  shadow(fire, 0, 0.011, 0.1, 2.8, 1.18, 0.68);
  outline(block(fire, stone, 0, 0.13, 0, 3.82, 0.23, 1.49), stoneEdge, 0.03);
  block(fire, material(0x421f26), 0, 0.94, -0.42, 3.4, 1.44, 0.66);
  block(fire, material(0x25121b), 0, 0.88, -0.06, 2.44, 1.25, 0.1, 0.04);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      outline(block(fire, stone, side * 1.43, 0.442 + i * 0.419, 0, 0.56, 0.4, 1.02), stoneEdge, 0.022);
    }
  }
  outline(block(fire, timber, 0, 1.622, 0, 3.86, 0.25, 1.29), 0x472334, 0.034);

  const glow = shadow(fire, 0, 0.018, 0.78, 2.14, 1.2, 0.46, 0xffb34c);
  const warmth = new THREE.PointLight(0xff7a24, 2, 2.57);
  warmth.position.set(0, 0.8, 0.78);
  fire.add(warmth);
  const flames = [];
  for (let i = -3; i <= 3; i++) {
    const tuft = group(fire, i * 0.275, 0.37, 0.2);
    for (const [r, h, z, color] of [[0.305, 1, 0, 0xff5e0a], [0.207, 0.69, 0.17, 0xffdf37]]) {
      const shape = new THREE.SphereGeometry(1, 16, 10);
      const pos = shape.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const t = (pos.getY(j) + 1) / 2;
        const taper = r * (1.15 - t);
        pos.setXYZ(j, pos.getX(j) * taper + 0.12 * t ** 3, h * t, pos.getZ(j) * taper);
      }
      mesh(tuft, shape, new THREE.MeshBasicMaterial({ color }), 0, 0, z);
    }
    flames.push(tuft);
  }
  for (const side of [-1, 1]) {
    const log = group(fire, side * 0.36, 0.395, 0.48);
    log.rotation.z = side * 0.155;
    log.rotation.y = -side * 0.21;
    mesh(log, new THREE.CylinderGeometry(0.13, 0.14, 1.31, 10), timber).rotation.z = Math.PI / 2;
    oval(log, material(0xf4a16c), side * 0.66, 0, 0, 0.012, 0.105, 0.105);
  }
  const smoke = smokePlume(fire);
  let extinguishedAt = -Infinity;
  fire.userData.onBalloon = () => {
    extinguishedAt = performance.now();
  };
  return time => {
    const age = (performance.now() - extinguishedAt) / 1000;
    smoke(age);
    const strength = THREE.MathUtils.smoothstep(age, 2, 2.28);
    glow.material.opacity = strength * (0.43 + 0.06 * Math.sin(time * 7));
    warmth.intensity = strength * (2.1 + 0.32 * Math.sin(time * 8) + 0.16 * Math.sin(time * 15));
    flames.forEach((f, i) => {
      f.visible = strength > 0;
      const height = 1.03 - 0.15 * Math.abs(i - 3) + 0.14 * Math.sin(time * 8 + i * 4) + 0.08 * Math.cos(time * 13 - i * 3);
      f.scale.y = strength * height;
      f.rotation.z = 0.16 * Math.cos(time * 6 + i) + 0.075 * (i - 3);
    });
  };
}

export function createTelevision(scene) {
  const flicker = hearth(scene);
  const speakers = [speaker(scene, -1), speaker(scene, 1)];

  function shake(pulse) {
    speakers.forEach((cabinet, i) => {
      const side = i === 0 ? -1 : 1;
      cabinet.rotation.z = side * 0.072 * pulse;
      cabinet.position.x = side * (speakerOffset - 0.06 * pulse);
      cabinet.position.y = 0.055 * Math.abs(pulse);
    });
  }

  const tv = group(scene, 0, 2.984, -3.88);
  tv.rotation.x = -0.17;
  const frame = block(tv, charcoal, 0, 0, 0, 4.02, 2.42, 0.28, 0.12);
  outline(frame, ink, 0.036);
  block(tv, black, 0, 0.04, 0.14, 3.867, 2.185, 0.065, 0.03);
  block(tv, steel, 0, -1.104, 0.147, 0.35, 0.043, 0.03, 0.014);
  oval(tv, new THREE.MeshBasicMaterial({ color: 0x6effae }), 1.782, -1.106, 0.15, 0.03, 0.03, 0.015);
  for (const side of [-1, 1]) {
    block(tv, black, side * 1.36, -1.233, 0, 0.45, 0.115, 0.4, 0.043);
  }

  // All three programs share a single TV screen. Only the active scene is drawn.
  const width = window.devicePixelRatio > 1 ? 640 : 384;
  const target = new THREE.WebGLRenderTarget(width, width * 9 / 16, { samples: 2 });
  const screen = new THREE.MeshBasicMaterial({ map: target.texture, toneMapped: false });
  mesh(tv, new THREE.PlaneGeometry(3.76, 2.115), screen, 0, 0.04, 0.18);
  const channels = [walrusRace, fishNews, portalDebate];
  const programs = [];
  let channel = 0;
  function changeChannel() {
    channel = (channel + 1) % channels.length;
  }
  tv.userData.onBalloon = changeChannel;
  function render(renderer, time) {
    flicker(time);
    const program = programs[channel] ??= channels[channel]();
    program.update(time);
    renderer.setRenderTarget(target);
    renderer.render(program.scene, program.camera);
    renderer.setRenderTarget(null);
  }
  return { tv, speakers, changeChannel, render, shake };
}
