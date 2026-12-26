import * as THREE from './vendor/three.module.min.js';

export function group(parent, x = 0, y = 0, z = 0) {
  const object = new THREE.Group();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function material(color, shininess = 14) {
  return new THREE.MeshPhongMaterial({ color, shininess, specular: 0x151c29 });
}

export function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

const sphere = new THREE.SphereGeometry(1, 32, 20);
export function oval(parent, surface, x, y, z, rx, ry, rz) {
  const object = mesh(parent, sphere, surface, x, y, z);
  object.scale.set(rx, ry, rz);
  return object;
}

function roundedBox(width, height, depth, radius) {
  const size = new THREE.Vector3(width, height, depth);
  const inset = size.clone().multiplyScalar(0.5).subScalar(radius);
  const min = inset.clone().negate();
  const steps = 1;
  const bevel = 2;
  const count = steps + 2 * bevel;
  const geometry = new THREE.BoxGeometry(1, 1, 1, count, count, count);
  const { position, normal } = geometry.attributes;

  function axis(value, half) {
    const i = Math.round((value + 0.5) * count);
    if (i < bevel) return -half - radius * (1 - i / bevel);
    if (i > count - bevel) return half + radius * (1 - (count - i) / bevel);
    return half * (2 * (i - bevel) / steps - 1);
  }

  const p = new THREE.Vector3();
  const center = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.set(axis(position.getX(i), inset.x), axis(position.getY(i), inset.y), axis(position.getZ(i), inset.z));
    center.copy(p).clamp(min, inset);
    n.subVectors(p, center).normalize();
    p.copy(center).addScaledVector(n, radius);
    position.setXYZ(i, p.x, p.y, p.z);
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return geometry;
}

export function block(parent, surface, x, y, z, w, h, d, bevel = 0.06) {
  return mesh(parent, roundedBox(w, h, d, bevel), surface, x, y, z);
}

// Elliptical patches of contact shadow stay soft even on devices without shadow maps.
const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 128;
const ctx = shadowCanvas.getContext('2d');
const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
fade.addColorStop(0, '#fff');
fade.addColorStop(0.5, 'rgba(255,255,255,.62)');
fade.addColorStop(1, 'rgba(255,255,255,0)');
ctx.fillStyle = fade;
ctx.fillRect(0, 0, 128, 128);
const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
const plane = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);

export function shadow(parent, x, y, z, rx, rz, opacity, color = 0x315b99) {
  const surface = new THREE.MeshBasicMaterial({
    color, map: shadowTexture, transparent: true, depthWrite: false, opacity
  });
  const object = mesh(parent, plane, surface, x, y, z);
  object.scale.set(rx, 1, rz);
  return object;
}

// An expanded back face draws a fine ink line around the silhouette.
export function outline(object, color, width) {
  const { position, normal } = object.geometry.attributes;
  const outer = position.clone();
  const vertex = new THREE.Vector3();
  const direction = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    direction.fromBufferAttribute(normal, i);
    vertex.addScaledVector(direction, width);
    outer.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', outer);
  geometry.setIndex(object.geometry.index);
  mesh(object, geometry, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }));
}
