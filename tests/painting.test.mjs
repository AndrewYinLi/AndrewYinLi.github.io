import test from 'node:test';
import assert from 'node:assert/strict';
import { width, height, readPixels, mergeStroke, draw, flood } from '../assets/igloo/pixels.js';

test('replaying a stroke on the latest picture preserves other work on the same row', () => {
  const first = mergeStroke(null, new Map([[0, 15], [width - 1, 1]]));
  const second = mergeStroke(first, new Map([[2, 10], [width * height - 1, 9]]));
  assert.equal(first.y0[2], '0');
  assert.equal(second.y0, 'f0a' + '0'.repeat(width - 4) + '1');
  assert.equal(readPixels(second).at(-1), 9);
  const erased = mergeStroke(second, new Map([[0, 0]]));
  assert.equal(readPixels(erased)[0], 0);
  assert.equal(readPixels(erased)[2], 10);
});

test('a fill respects edges, enclosed shapes and the selected color', () => {
  const border = new Map();
  draw(border, 'Rectangle', { x: 0, y: 0 }, { x: 4, y: 5 }, 7, 0);
  const pixels = readPixels(mergeStroke({}, border));
  assert.equal(flood(pixels, width + 1, 12).size, 12);
  assert.equal(flood(pixels, 0, 7).size, 0);
  assert.equal(flood(pixels, width - 1, 3).size, width * height - 30);
});

test('freehand drawing connects samples and clips the brush at canvas edges', () => {
  const stroke = new Map();
  draw(stroke, 'Brush', { x: 0, y: 0 }, { x: 0, y: 95 }, 8, 3);
  assert.equal(stroke.size, height * 4);
  assert.ok([...stroke.keys()].every(i => i >= 0 && i < width * height && i % width <= 3));
  const ellipse = new Map();
  draw(ellipse, 'Ellipse', { x: 16, y: 16 }, { x: 64, y: 64 }, 12, 0);
  assert.equal(ellipse.get(40 * width + 16), 12);
  assert.equal(ellipse.has(40 * width + 40), false);
});
