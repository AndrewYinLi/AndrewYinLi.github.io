// Each hex digit is one palette index. Unpainted rows are implicitly white.
export const width = 128, height = 96;
const blank = '0'.repeat(width);

export function readPixels(rows) {
  const pixels = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const row = rows['y' + y];
    if (!row) continue;
    for (let x = 0; x < width; x++) pixels[y * width + x] = parseInt(row[x], 16);
  }
  return pixels;
}

// Firebase may retry this operation with a newer painting. Only replace pixels
// touched by this stroke, including when two people drew on the same row.
export function mergeStroke(rows, stroke) {
  const next = { ...rows };
  const changed = new Map();
  for (const [i, color] of stroke) {
    const key = 'y' + Math.floor(i / width);
    if (!changed.has(key)) changed.set(key, (next[key] ?? blank).split(''));
    changed.get(key)[i % width] = color.toString(16);
  }
  for (const [key, row] of changed) next[key] = row.join('');
  return next;
}

export function flood(pixels, start, color) {
  const stroke = new Map();
  const source = pixels[start];
  if (source === color) return stroke;
  const stack = [start];
  while (stack.length) {
    const i = stack.pop();
    if (pixels[i] !== source || stroke.has(i)) continue;
    stroke.set(i, color);
    if (i % width) stack.push(i - 1);
    if (i % width < width - 1) stack.push(i + 1);
    stack.push(i - width, i + width);
  }
  return stroke;
}

export function draw(stroke, tool, from, to, color, radius) {
  function dab(x, y) {
    const cx = Math.round(x), cy = Math.round(y);
    for (let v = -radius; v <= radius; v++) {
      for (let u = -radius; u <= radius; u++) {
        if (u * u + v * v > radius * radius) continue;
        if (cx + u < 0 || cx + u >= width || cy + v < 0 || cy + v >= height) continue;
        stroke.set((cy + v) * width + cx + u, color);
      }
    }
  }
  function line(x, y, dx, dy) {
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (let i = 0; i <= steps; i++) dab(x + dx * i / steps, y + dy * i / steps);
  }
  const { x, y } = from;
  const dx = to.x - x, dy = to.y - y;
  if (tool === 'Rectangle') {
    line(x, y, dx, 0);
    line(x, y, 0, dy);
    line(x, to.y, dx, 0);
    line(to.x, y, 0, dy);
  } else if (tool === 'Ellipse' && dx && dy) {
    const steps = Math.ceil(Math.PI * Math.max(Math.abs(dx), Math.abs(dy)) * 2);
    for (let i = 0; i < steps; i++) {
      const a = 2 * Math.PI * i / steps;
      dab(x + dx * (1 + Math.cos(a)) / 2, y + dy * (1 + Math.sin(a)) / 2);
    }
  } else {
    line(x, y, dx, dy);
  }
}
