import * as THREE from './vendor/three.module.min.js';
import { block, outline } from './geometry.js';

// One repeating grain texture for the packed sand, sized in world units.
function sandGrain() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(512, 512);
  const rnd = () => THREE.MathUtils.seededRandom();
  for (let i = 0; i < pixels.data.length; i += 4) {
    const brightness = 229 + rnd() * 26;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = brightness;
    pixels.data[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  for (let i = 0; i < 380; i++) {
    const x = rnd() * 512, y = rnd() * 512;
    const size = 0.75 + rnd() * 1.55;
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = j === 0 ? '#ad66274a' : '#fffbdf99';
      ctx.beginPath();
      ctx.ellipse(x + j * 3, y + j * 2, size, size * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(1 / 5);
  texture.anisotropy = 4;
  return texture;
}

const grain = sandGrain();
export const sandInk = 0x90502a;

export function sand(color) {
  return new THREE.MeshLambertMaterial({ color, map: grain, emissive: 0x401b06 });
}

export const sunlit = sand(0xffd382);
export const packed = sand(0xe8a654);
export const trim = sand(0xf7bf66);

export function sandBlock(parent, surface, x, y, z, w, h, d, bevel = 0.055) {
  const brick = block(parent, surface, x, y, z, w, h, d, bevel);
  const { position, uv } = brick.geometry.attributes;
  // The rounded box has six UV islands. Map each face at the same density.
  const faceSize = position.count / 6;
  for (let i = 0; i < position.count; i++) {
    const axis = Math.floor(i / (2 * faceSize));
    const u = axis === 0 ? position.getZ(i) : position.getX(i);
    const v = axis === 1 ? position.getZ(i) : position.getY(i);
    uv.setXY(i, u + x + z, v + y);
  }
  outline(brick, sandInk, 0.025);
  return brick;
}
