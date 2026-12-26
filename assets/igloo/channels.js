import * as THREE from './vendor/three.module.min.js';
import { group, material, mesh, outline, oval, shadow } from './geometry.js';

const { sin, cos, PI } = Math;
const flat = color => new THREE.MeshBasicMaterial({ color });

function studio(background) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  const camera = new THREE.OrthographicCamera(-4, 4, 2.25, -2.25, 0.1, 60);
  camera.position.z = 12;
  const light = new THREE.DirectionalLight(0xfff4e4, 2.4);
  light.position.set(-4, 6, 5);
  scene.add(light, new THREE.HemisphereLight(0xffffff, 0xabc9ed, 1.94));
  return { scene, camera };
}

function tube(parent, surface, points, radius) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return mesh(parent, new THREE.TubeGeometry(path, 18, radius, 8), surface);
}

function walrusTeam(scene, scarfColor) {
  const team = group(scene);
  const hide = material(0xa05636);
  const flipper = material(0x713720);
  const muzzle = material(0xe8a565);
  const ivory = material(0xfff6d6);
  const fur = material(0xffffff);
  const ice = material(0xb1c9e6);
  const black = material(0x131523);
  const scarf = material(scarfColor);

  shadow(team, 0, 0.02, 0.08, 1.26, 1.92, 0.65);
  oval(team, hide, 0, 0.56, -0.17, 0.79, 0.56, 1.25);
  const head = group(team, 0, 0.96, 0.85);
  oval(head, hide, 0, 0, 0, 0.68, 0.6, 0.6);
  oval(head, black, 0, 0.068, 0.807, 0.145, 0.094, 0.09);

  // Narrow the tips and curve them forward so both tusks show in profile.
  const tusk = new THREE.CylinderGeometry(0.108, 0.019, 0.73, 12, 8);
  const pos = tusk.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = 0.5 - pos.getY(i) / 0.73;
    pos.setZ(i, pos.getZ(i) + 0.18 * t * t);
  }
  tusk.computeVertexNormals();

  const bear = group(team, 0, 1.05, -0.34);
  oval(bear, fur, 0, 0.41, 0, 0.46, 0.61, 0.43);
  const face = group(bear, 0, 1.31, 0.06);
  face.rotation.y = -0.21;
  // Keep the pale silhouettes legible as the snowy treetops pass behind them.
  outline(oval(face, fur, 0, 0, 0, 0.61, 0.54, 0.54), 0x557ea3, 0.063);
  oval(face, ice, 0, -0.12, 0.51, 0.277, 0.195, 0.19);
  oval(face, black, 0, -0.045, 0.676, 0.145, 0.11, 0.09);
  oval(bear, scarf, 0, 0.87, 0, 0.515, 0.14, 0.49);
  const tail = group(bear, -0.24, 0.87, -0.24);
  tube(tail, scarf, [[0, 0, 0], [-0.21, 0.02, -0.33], [-0.32, 0.22, -0.76], [-0.51, 0.17, -1.12]], 0.104);

  const paddles = [];
  for (const side of [-1, 1]) {
    const paddle = group(team, side * 0.6, 0.28, 0.36);
    oval(paddle, flipper, side * 0.334, 0, -0.12, 0.51, 0.118, 0.28);
    paddles.push(paddle);
    oval(team, flipper, side * 0.23, 0.24, -1.35, 0.24, 0.115, 0.52).rotation.y = -side * 0.4;
    oval(head, black, side * 0.28, 0.167, 0.53, 0.074, 0.085, 0.061);
    oval(head, muzzle, side * 0.21, -0.067, 0.611, 0.27, 0.213, 0.206);
    const tooth = mesh(head, tusk, ivory, side * 0.308, -0.478, 0.685);
    tooth.rotation.z = side * 0.09;
    outline(tooth, 0x756561, 0.028);
    for (let i = 0; i < 3; i++) {
      oval(head, flipper, side * (0.18 + 0.081 * i), -0.083 - 0.047 * (i % 2), 0.81 - i * 0.009, 0.021, 0.021, 0.021);
    }

    outline(oval(face, fur, side * 0.417, 0.387, -0.028, 0.182, 0.19, 0.149), 0x557ea3, 0.16);
    oval(face, ice, side * 0.417, 0.406, 0.079, 0.107, 0.112, 0.052);
    oval(face, black, side * 0.229, 0.086, 0.493, 0.069, 0.079, 0.046);
    oval(bear, fur, side * 0.583, -0.02, 0.043, 0.2, 0.39, 0.22).rotation.z = side * 0.59;
    oval(bear, fur, side * 0.43, 0.503, 0.37, 0.165, 0.403, 0.178).rotation.x = -0.86;
  }

  return (time, side, lead) => {
    const stroke = time * 7 + side;
    team.position.set(side * (1.75 + 0.31 * lead) - 0.12, 0, side * lead * 1.12);
    team.rotation.y = 0.61 + 0.045 * sin(stroke);
    head.position.y = 0.96 + 0.069 * cos(stroke);
    bear.rotation.z = 0.09 * sin(stroke);
    bear.position.y = 1.05 + 0.058 * cos(stroke - 0.7);
    tail.rotation.x = 0.15 * sin(stroke * 2);
    paddles[0].rotation.y = 0.53 * sin(stroke);
    paddles[1].rotation.y = -paddles[0].rotation.y;
  };
}

export function walrusRace() {
  const { scene, camera } = studio(0x57caff);
  camera.position.y = 5.45;
  camera.lookAt(0, 1.52, 0);
  mesh(scene, new THREE.BoxGeometry(40, 0.1, 25), flat(0xd8f3ff), 0, -0.05, 1);
  const peak = material(0x66a4d7);
  const snow = flat(0xffffff);
  for (let i = 0; i < 6; i++) {
    const h = 1.64 + 0.78 * sin(i * 4);
    mesh(scene, new THREE.ConeGeometry(2.25, h, 6), peak, i * 2 - 5, h / 2, -8.65);
    mesh(scene, new THREE.ConeGeometry(0.83, h * 0.36, 6), snow, i * 2 - 5, h * 0.82, -8.65);
  }

  // The camera travels beside the racers. Trees and tracks stream downhill.
  const pines = [];
  const pine = material(0x067c83);
  for (let i = 0; i < 7; i++) {
    const tree = group(scene);
    for (let j = 0; j < 2; j++) {
      mesh(tree, new THREE.ConeGeometry(0.55 - j * 0.11, 1.24, 8), pine, 0, 0.8 + j * 0.53, 0);
      mesh(tree, new THREE.ConeGeometry(0.44 - j * 0.09, 0.95, 8), snow, 0, 0.99 + j * 0.53, 0);
    }
    pines.push(tree);
  }
  const streaks = [];
  const track = flat(0x9fd7f4);
  for (let i = 0; i < 34; i++) {
    const streak = mesh(scene, new THREE.BoxGeometry(0.061, 0.01, 0.52 + (i % 4) * 0.24), i % 2 ? snow : track);
    streak.rotation.y = 0.53;
    streaks.push(streak);
  }
  const blue = walrusTeam(scene, 0x1059de);
  const red = walrusTeam(scene, 0xf12036);
  function update(t) {
    const lead = sin(t * 1.58);
    blue(t, -1, lead);
    red(t, 1, lead);
    pines.forEach((tree, i) => {
      const x = 6 - (i * 1.72 + t * 3.9) % 12;
      tree.position.set(x, 0, -6.74 + 0.32 * sin(i) + x * 0.18);
    });
    streaks.forEach((streak, i) => {
      const z = 6 - (i * 3.41 + t * 11) % 14;
      streak.position.set((i * 7.65) % 15 - 7.5 + z * 0.586, 0.011, z);
    });
  }
  return { scene, camera, update };
}

// A shallow beveled extrusion keeps the lapels, jaws and hair readable on a small screen.
function cutout(parent, surface, points, depth = 0.09, bevel = 0.025) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3
  });
  return mesh(parent, geo, surface);
}

export function fishNews() {
  const { scene, camera } = studio(0x55adb2);
  const yellow = material(0xffdf1e);
  const fin = material(0xf8970a);
  const ivory = material(0xfffaff);
  const dark = material(0x171727);
  const jacket = material(0x08090d);
  const tie = material(0x1571ed);
  const reporter = group(scene, -0.36);
  const head = group(reporter, 0, -0.9, 0);

  // Two hinged lips rise from the tapered top of the fish's head.
  const profile = [[0, -0.67], [1.28, -0.54], [1.31, 0.02], [1.21, 0.68],
    [0.98, 1.53], [0.74, 2.08], [0.49, 2.26], [0, 2.28]];
  mesh(head, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 48), yellow);
  const jaw = group(head, -0.04, 2.15);
  cutout(jaw, yellow, [[-0.66, -0.23], [-0.59, 0.56], [-0.45, 0.6], [0.17, -0.1]], 0.5, 0.08);
  cutout(head, yellow, [[-0.08, 2.09], [0.1, 2.85], [0.26, 2.83], [0.72, 1.96]], 0.5, 0.09);
  oval(head, material(0x564733), -0.46, 1.75, 0.74, 0.24, 0.24, 0.107);
  oval(head, material(0xe9bf68), -0.47, 1.75, 0.81, 0.199, 0.199, 0.08);
  oval(head, dark, -0.5, 1.76, 0.87, 0.138, 0.142, 0.059);
  oval(head, ivory, -0.545, 1.82, 0.934, 0.041, 0.041, 0.017);
  for (const side of [-1, 1]) {
    const arm = cutout(reporter, fin, [[side * 1.1, -0.5], [side * 2.44, -0.84], [side * 1.34, -1.18]], 0.16, 0.08);
    arm.position.z = -0.45;
  }
  oval(reporter, jacket, 0, -2.12, 0, 1.59, 1.5, 1.36);
  cutout(reporter, ivory, [[-1.18, -0.84], [1.18, -0.84], [0.52, -2.5], [-0.52, -2.5]]).position.z = 1.38;
  for (const side of [-1, 1]) {
    cutout(reporter, ivory, [[side * 1.24, -0.64], [0, -0.99], [side * 0.42, -1.55], [side * 1.2, -1.14]]).position.z = 1.5;
  }
  cutout(reporter, tie, [[0, -0.96], [0.206, -1.17], [0.077, -1.37], [0.218, -2.3],
    [-0.218, -2.3], [-0.077, -1.37], [-0.206, -1.17]]).position.z = 1.65;

  const mic = group(scene, 1.82, -0.62, 1.8);
  mic.rotation.z = 0.13;
  mesh(mic, new THREE.CylinderGeometry(0.124, 0.087, 1.69, 16), dark, 0, -0.84);
  oval(mic, material(0x374262), 0, 0.14, 0, 0.33, 0.39, 0.33);
  const grille = material(0x879db2);
  for (let i = -2; i <= 2; i++) {
    mesh(mic, new THREE.TorusGeometry(0.33 - 0.016 * i * i, 0.015, 6, 20), grille, 0, 0.14 + i * 0.117).rotation.x = PI / 2;
  }

  const bubbles = [];
  const gleam = flat(0x92e1dd);
  for (let i = 0; i < 12; i++) {
    const r = 0.04 + 0.039 * (i % 4);
    bubbles.push(mesh(scene, new THREE.TorusGeometry(r, 0.013, 6, 24), gleam, 0, 0, -3));
  }
  function update(t) {
    head.rotation.z = 0.072 + 0.067 * sin(2.5 * t);
    head.rotation.y = -0.13 + 0.11 * sin(1.67 * t);
    jaw.rotation.z = 0.04 + 0.68 * sin(8.5 * t) * cos(2.3 * t);
    mic.rotation.z = 0.11 + 0.1 * sin(t * 3.2);
    bubbles.forEach((bubble, i) => {
      bubble.position.x = (i % 2 ? -1 : 1) * (2.75 + 0.73 * cos(i * 7) + 0.12 * sin(t + i));
      bubble.position.y = (i * 1.37 + t * 0.61) % 5 - 2.5;
    });
  }
  return { scene, camera, update };
}

function silhouette(parent, tall) {
  const ink = flat(0x0c0b1d);
  const figure = group(parent, tall ? -1.11 : 1.1, -2.19, 0);
  if (!tall) figure.scale.set(-0.78, 0.78, 0.78);
  const torso = group(figure, 0, 1.44);
  for (const side of [-1, 1]) {
    tube(figure, ink, [[side * 0.21, 1.55, 0], [side * 0.28, 0.76, 0], [side * 0.34, 0.13, 0]], tall ? 0.098 : 0.135);
    oval(figure, ink, side * 0.34 + 0.1, 0.117, 0, 0.26, 0.117, 0.18);
  }
  if (tall) {
    cutout(torso, ink, [[-0.63, -0.57], [-0.31, 1.2], [0.29, 1.2], [0.46, -0.45], [-0.05, -0.14]], 0.3);
  } else {
    oval(torso, ink, 0, 0.55, 0, 0.5, 0.91, 0.46);
  }
  const head = group(torso, 0.08, 1.67);
  oval(head, ink, 0, 0, 0, tall ? 0.44 : 0.69, 0.63, 0.52);
  if (tall) {
    // Broad, rounded afro with a scalloped edge that reads in silhouette.
    const afro = new THREE.SphereGeometry(1, 64, 48);
    const p = afro.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const angle = Math.atan2(y, x);
      const curl = 1 + 0.044 * cos(15 * angle) + 0.018 * sin(9 * angle);
      p.setXYZ(i, x * 0.76 * curl, y * 0.604 * curl, p.getZ(i) * 0.64);
    }
    mesh(head, afro, ink, -0.17, 0.44);
  } else {
    // A swept mohawk follows the crown down to the nape.
    cutout(head, ink, [
      [0.47, 0.33], [0.45, 1.1], [0.21, 0.83], [0.08, 1.35],
      [-0.11, 0.87], [-0.46, 1.27], [-0.42, 0.71], [-0.93, 0.98],
      [-0.65, 0.44], [-1.09, 0.55], [-0.63, -0.08], [0, 0.17]
    ], 0.16, 0.015);
  }
  const nose = tall ? 0.43 : 0.65;
  oval(head, ink, nose, -0.055, 0, tall ? 0.23 : 0.14, 0.093, 0.094).rotation.z = -0.3;
  const chin = oval(head, ink, nose - 0.124, -0.38, 0, 0.235, 0.112, 0.2);
  const arms = [-1, 1].map(side => {
    const arm = group(torso, side * 0.25, 1.06);
    tube(arm, ink, [[0, 0, 0], [side * 0.44, -0.4, 0], [side * 0.97, -0.07, 0]], 0.089);
    oval(arm, ink, side * 1.03, -0.04, 0, 0.155, 0.148, 0.11);
    tube(arm, ink, [[side * 1.02, -0.03, 0], [side * 1.12, 0.065, 0], [side * 1.28, 0.136, 0]], 0.058);
    return arm;
  });
  return t => {
    const talk = Math.max(0, sin(2.65 * t + (tall ? 0 : PI)));
    torso.rotation.z = 0.08 - talk * 0.26;
    head.rotation.z = (tall ? -0.09 : 0.18) + 0.16 * talk * sin(t * 14);
    chin.position.y = -0.32 - talk * (0.1 + 0.08 * sin(t * 22));
    arms[1].rotation.z = -0.61 + talk * (1.32 + 0.35 * sin(t * 12));
    arms[0].rotation.z = 0.8 - talk * (0.98 + 0.46 * sin(t * 9));
  };
}

export function portalDebate() {
  const { scene, camera } = studio(0x201c51);
  const stars = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 180; i++) positions.push(4 * sin(i * 31), 2.25 * sin(i * 53), -6);
  stars.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xb4c9fa, size: 2.3 })));

  // Twisted rings form a receding funnel behind the two performers.
  const tunnel = group(scene, 0, -0.26, -2);
  tunnel.scale.x = 1.24;
  const swirl = group(tunnel);
  mesh(tunnel, new THREE.CircleGeometry(2.47, 96), flat(0xf52226), 0, 0, -1);
  const colors = [0xff9270, 0xc00828, 0xff4531, 0x980c2c, 0xffdbbd].map(flat);
  for (let i = 0; i < 22; i++) {
    const arc = new THREE.PlaneGeometry(1, 1, 60, 1);
    const p = arc.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const t = p.getX(j) + 0.5;
      const a = i * 2.4 + t * 3.7;
      const r = (0.33 + i * 0.097) * (0.46 + 0.54 * t) + p.getY(j) * (0.14 + i % 3 * 0.12) * sin(PI * t);
      p.setXYZ(j, r * sin(a), r * cos(a), -0.84 + i * 0.036);
    }
    mesh(swirl, arc, colors[i % 5]);
  }
  const rim = flat(0xff6655);
  mesh(swirl, new THREE.TorusGeometry(2.39, 0.073, 8, 96), rim);
  for (let i = 0; i < 42; i++) {
    const a = i * 2.4, r = 1.84 + 0.6 * sin(i * 47);
    const spark = oval(swirl, colors[4], sin(a) * r, cos(a) * r, 0.08, 0.086, 0.039, 0.04);
    spark.rotation.z = -a;
  }
  const left = silhouette(scene, true);
  const right = silhouette(scene, false);
  function update(time) {
    swirl.rotation.z = -time * 0.86;
    left(time);
    right(time);
  }
  return { scene, camera, update };
}
