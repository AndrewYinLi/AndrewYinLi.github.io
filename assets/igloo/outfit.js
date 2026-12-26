import * as THREE from './vendor/three.module.min.js';
import { group, material, mesh, oval } from './geometry.js';

const { sin, cos, PI } = Math;
const { lerp } = THREE.MathUtils;
const button = material(0xffefac);
const frame = material(0x100f18, 40);
const gold = material(0xffc550, 52);
gold.specular.setHex(0xffeec5);

// The front panels and sleeves share a print with large, widely spaced blooms.
function hibiscusPrint(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  function flower(x, y, radius, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(radius, radius);
    for (let i = 0; i < 5; i++) {
      ctx.rotate(2 * PI / 5);
      ctx.fillStyle = '#fffef2';
      ctx.beginPath();
      ctx.moveTo(0, -0.05);
      ctx.bezierCurveTo(-0.22, -0.39, -0.74, -0.64, -0.28, -0.95);
      ctx.bezierCurveTo(0.29, -1.23, 0.6, -0.67, 0, -0.05);
      ctx.fill();
    }
    ctx.fillStyle = '#fccc48';
    ctx.beginPath();
    ctx.arc(0, 0, 0.14, 0, 2 * PI);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 8; i++) {
    const x = 80 + i * 160;
    const flip = i % 2 ? -1 : 1;
    flower(x, 185 - flip * 72, 61, i * 1.7);
    flower(x - flip * 21, 180 + flip * 96, 41, i * 2.6);
    flower(x + flip * 56, 188 + flip * 38, 21, i * 0.6);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
}

function hawaiianShirt(color, edge, lapels, garland) {
  const collar = material(lapels);
  collar.side = THREE.DoubleSide;
  return { fabric: hibiscusPrint(color), trim: material(edge), collar, garland };
}

export const greenShirt = hawaiianShirt('#2a9d1e', 0x12541f, 0x58bc30, [0xff2698, 0xff9020]);
export const redShirt = hawaiianShirt('#dc1127', 0x820d24, 0xff4136, [0x16ebde, 0xffeb37]);

function panel(parent, surface, cols, rows, point) {
  const geometry = new THREE.PlaneGeometry(1, 1, cols, rows);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const p = point(uv.getX(i), uv.getY(i), uv, i);
    position.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
  return mesh(parent, geometry, surface);
}

function piping(parent, surface, points, radius, closed = false) {
  const path = new THREE.CatmullRomCurve3(points, closed);
  mesh(parent, new THREE.TubeGeometry(path, points.length * 2, radius, 8, closed), surface);
}

// The lei rests on the same curved surface as the collar. Batch the petals
// and flower centers together so the whole garland takes one draw call.
function lei(body, fit, colors) {
  const count = 24;
  const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), material(0xffffff), count * 6);
  const blossom = new THREE.Object3D();
  const petal = new THREE.Object3D();
  const tint = new THREE.Color();
  function add(i, color) {
    petal.updateMatrix();
    flowers.setMatrixAt(i, petal.matrix.premultiply(blossom.matrix));
    flowers.setColorAt(i, tint.setHex(color));
  }
  for (let i = 0; i < count; i++) {
    const a = 2 * PI * i / count;
    const front = Math.max(0, cos(a));
    blossom.position.copy(fit(a, 8.32 - 2.72 * front, 0.088 + 0.05 * front));
    blossom.rotation.set(-0.43, a, i * 0.7, 'YXZ');
    blossom.updateMatrix();
    petal.scale.set(0.082, 0.064, 0.045);
    for (let j = 0; j < 5; j++) {
      const theta = j * 2 * PI / 5;
      petal.position.set(0.064 * cos(theta), 0.064 * sin(theta), 0);
      petal.rotation.z = theta;
      add(i * 6 + j, colors[i % colors.length]);
    }
    petal.scale.set(0.045, 0.045, 0.035);
    petal.position.set(0, 0, 0.034);
    add(i * 6 + 5, 0xffc223);
  }
  body.add(flowers);
}

export function shirt(body, profile, depth, { fabric, trim, collar, garland }) {
  // Sample the same contour as the feathers. Ease out at the hem and cut a V
  // between the two lapels, leaving the cream bib visible above the buttons.
  function fit(angle, level, lift = 0) {
    const { x: r, y } = profile.getPoint(level / (profile.points.length - 1));
    const ease = 0.035 + 0.056 * Math.max(0, (5.2 - level) / 1.7) ** 2;
    return new THREE.Vector3((r + ease + lift) * sin(angle), y, (r * depth + ease + lift) * cos(angle));
  }
  const neck = a => 6.12 + 1.88 * Math.min(1, Math.abs(a) / 0.83);
  const hem = a => 3.48 + 0.39 * Math.max(0, 1 - Math.abs(a) / 0.2);
  panel(body, fabric, 112, 24, (u, v, uv, i) => {
    const a = (u - 0.5) * 2 * PI;
    const p = fit(a, lerp(hem(a), neck(a), v));
    uv.setY(i, (p.y - 0.43) / 1.14);
    return p;
  });
  for (const edge of [hem, neck]) {
    const ring = Array.from({ length: 80 }, (_, i) => {
      const a = (i / 80 - 0.5) * 2 * PI;
      return fit(a, edge(a));
    });
    piping(body, trim, ring, 0.014, true);
  }
  const seam = t => fit(0, lerp(hem(0), neck(0), t), 0.006);
  piping(body, trim, Array.from({ length: 12 }, (_, i) => seam(i / 11)), 0.012);
  for (const t of [0.17, 0.49, 0.81]) {
    const p = seam(t);
    oval(body, button, p.x, p.y, p.z + 0.01, 0.029, 0.029, 0.015);
  }

  for (const side of [-1, 1]) {
    function lapel(u, v) {
      const a = lerp(0.035, 0.95, u);
      const tip = 1 - Math.abs(u - 0.5) * 2;
      const level = lerp(6.14, 8.02, u) + 0.13 * v - tip * (1 - v) * 1.01;
      return fit(side * a, level, 0.028 + tip * (1 - v) * 0.053);
    }
    panel(body, collar, 20, 6, lapel);
    piping(body, trim, Array.from({ length: 21 }, (_, i) => lapel(i / 20, 0)), 0.012);
  }
  lei(body, fit, garland);
}

export function sleeve(shoulder, side, wingPoint, { fabric, trim }) {
  // Flare the cuff slightly and rake it towards the tip on the inside.
  function cut(u, v) {
    const a = (u - 0.5) * 2 * PI;
    const t = lerp(0.46 - 0.075 * side * sin(a), -0.045, v);
    const width = Math.sqrt(Math.max(0, 1 - ((t - 0.46) / 0.505) ** 2));
    return wingPoint(t, width * sin(a), width * cos(a), 0.054);
  }
  panel(shoulder, fabric, 40, 18, (u, v, uv, i) => {
    uv.setXY(i, (side > 0 ? 0.56 : 0.44) + (u - 0.5) * 0.35, 0.14 + 0.51 * v);
    return cut(u, v);
  });
  piping(shoulder, trim, Array.from({ length: 40 }, (_, i) => cut(i / 40, 0)), 0.014, true);
}

export function sunglasses(body, aviators) {
  const glasses = group(body, 0, 1.874, 0.4);
  glasses.rotation.x = -0.36;
  const shape = new THREE.Shape();
  const metal = aviators ? gold : frame;
  if (aviators) {
    // A teardrop cut that sweeps up towards the nose, with a second brow bar.
    shape.moveTo(-0.174, 0.026);
    shape.bezierCurveTo(-0.202, 0.125, -0.005, 0.147, 0.084, 0.134);
    shape.bezierCurveTo(0.223, 0.117, 0.22, -0.143, 0.083, -0.157);
    shape.bezierCurveTo(-0.035, -0.18, -0.149, -0.046, -0.174, 0.026);
    piping(glasses, gold, [-0.13, 0, 0.13].map(x => new THREE.Vector3(x, 0.111, -0.014)), 0.014);
  } else {
    shape.moveTo(-0.184, 0.065);
    shape.bezierCurveTo(-0.176, 0.116, 0.164, 0.128, 0.186, 0.083);
    shape.bezierCurveTo(0.19, -0.071, 0.147, -0.121, 0.02, -0.121);
    shape.bezierCurveTo(-0.097, -0.121, -0.164, -0.099, -0.184, 0.065);
  }
  const rim = new THREE.ExtrudeGeometry(shape, {
    depth: 0.034, bevelSegments: 3, bevelSize: 0.012, bevelThickness: 0.01
  });
  const lens = new THREE.ShapeGeometry(shape);
  const tint = material(aviators ? 0x133450 : 0x06070c, 55);
  const shine = new THREE.MeshBasicMaterial({ color: aviators ? 0x9cdef6 : 0x929eac });
  piping(glasses, metal, [[-0.081, 0.024], [0, 0.043], [0.081, 0.024]]
    .map(([x, y]) => new THREE.Vector3(x, y, aviators ? 0.001 : 0.017)), aviators ? 0.016 : 0.026);

  for (const side of [-1, 1]) {
    const half = group(glasses, side * 0.218, 0, -0.064);
    half.rotation.y = side * 0.31;
    half.scale.x = side;
    mesh(half, rim, metal);
    const glass = mesh(half, lens, tint, 0, 0, 0.046);
    if (aviators) glass.scale.set(0.95, 0.94, 1);
    else glass.scale.set(0.87, 0.79, 1);
    for (const [x, w] of [[-0.055, 0.035], [0.006, 0.013]]) {
      const glint = mesh(half, new THREE.PlaneGeometry(w, 0.117), shine, side * x, 0.008, 0.047);
      glint.rotation.z = -side * 0.58;
    }
    piping(half, metal, [
      new THREE.Vector3(0.176, 0.052, 0.012), new THREE.Vector3(0.224, 0.083, -0.092),
      new THREE.Vector3(0.277, 0.09, -0.26), new THREE.Vector3(0.254, 0.029, -0.4)
    ], aviators ? 0.016 : 0.024);
  }
}
