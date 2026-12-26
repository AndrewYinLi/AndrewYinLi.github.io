import { width, height, readPixels, mergeStroke, draw, flood } from './pixels.js';

const colors = [
  ['White', '#ffffff'], ['Black', '#14141c'], ['Gray', '#808080'], ['Brown', '#874621'],
  ['Maroon', '#800000'], ['Green', '#008040'], ['Navy', '#000080'], ['Purple', '#800080'],
  ['Silver', '#c0c0c0'], ['Red', '#f52228'], ['Orange', '#ff8800'], ['Yellow', '#ffec00'],
  ['Lime', '#49df20'], ['Cyan', '#00dcee'], ['Blue', '#175bff'], ['Pink', '#ff65b6']
];
const tools = ['Pencil', 'Brush', 'Eraser', 'Fill', 'Eyedropper', 'Line', 'Rectangle', 'Ellipse'];
const localKey = 'sandcastle.painting';

function choices(id, labels, select) {
  const parent = document.getElementById(id);
  const buttons = labels.map((label, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => choose(i));
    parent.append(button);
    return button;
  });
  function choose(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    select(index);
  }
  return { buttons, choose };
}

export function paintEditor(paper, refresh) {
  const dialog = document.getElementById('easel');
  const status = document.getElementById('art-status');
  const ctx = paper.getContext('2d', { alpha: false });
  const image = ctx.createImageData(width, height);
  const rgba = colors.map(([, hex]) => {
    const rgb = parseInt(hex.slice(1), 16);
    return [rgb >> 16, rgb >> 8 & 255, rgb & 255, 255];
  });
  let pixels = new Uint8Array(width * height);
  let gesture, write, pending = 0;
  let tool, color, radius;

  const palette = choices('palette', colors.map(([name]) => name), i => {
    color = i;
    document.getElementById('current-color').style.backgroundColor = colors[i][1];
  });
  palette.buttons.forEach((button, i) => { button.style.backgroundColor = colors[i][1]; });
  palette.choose(1);
  const toolbox = choices('paint-tools', tools, i => {
    tool = tools[i];
    document.getElementById('tool-name').textContent = tool;
    document.getElementById('brushes').style.visibility =
      ['Pencil', 'Fill', 'Eyedropper'].includes(tool) ? 'hidden' : 'visible';
  });
  toolbox.buttons.forEach((button, i) => { button.style.backgroundPosition = 'center -' + 24 * i + 'px'; });
  toolbox.choose(0);
  const brushes = choices('brushes', ['1 pixel', '3 pixels', '7 pixels'], i => { radius = [0, 1, 3][i]; });
  brushes.buttons.forEach((button, i) => button.style.setProperty('--size', [1, 3, 7][i] + 'px'));
  brushes.choose(1);

  function render() {
    // One canvas upload per preview, even on a fully painted board.
    for (let i = 0; i < pixels.length; i++) {
      const ink = gesture?.stroke.get(i) ?? pixels[i];
      image.data.set(rgba[ink], i * 4);
    }
    ctx.putImageData(image, 0, 0);
    refresh();
  }
  render();

  function receive(rows) {
    pixels = readPixels(rows);
    render();
  }

  // Keep offline work separate so it can never overwrite the shared picture.
  function localOnly() {
    let rows = {};
    try { rows = JSON.parse(localStorage.getItem(localKey)) || {}; } catch { /* Storage disabled. */ }
    receive(rows);
    status.textContent = 'Local only';
    write = merge => {
      rows = merge(rows);
      receive(rows);
      try { localStorage.setItem(localKey, JSON.stringify(rows)); }
      catch { status.textContent = 'This session only'; }
    };
  }

  async function connect() {
    try {
      const { connectPainting } = await import('./chat-store.js');
      const save = await connectPainting(receive, localOnly);
      status.textContent = 'Live · shared';
      write = async merge => {
        pending++;
        status.textContent = 'Saving…';
        try {
          await save(merge);
          if (pending === 1) status.textContent = 'Saved · shared';
        } catch {
          status.textContent = 'Stroke not saved';
        } finally {
          pending--;
        }
      };
    } catch { localOnly(); }
  }

  function point(event) {
    const rect = paper.getBoundingClientRect();
    const axis = (v, size) => Math.max(0, Math.min(size - 1, Math.floor(v * size)));
    return {
      x: axis((event.clientX - rect.left) / rect.width, width),
      y: axis((event.clientY - rect.top) / rect.height, height)
    };
  }

  function extend(event) {
    if (gesture?.id !== event.pointerId) return;
    const next = point(event);
    const freehand = ['Pencil', 'Brush', 'Eraser'].includes(gesture.tool);
    if (!freehand) gesture.stroke.clear();
    draw(gesture.stroke, gesture.tool, gesture.start, next, gesture.color, gesture.radius);
    if (freehand) gesture.start = next;
    render();
  }

  function finish() {
    if (!gesture) return;
    const { stroke } = gesture;
    gesture = null;
    if (stroke.size) write(rows => mergeStroke(rows, stroke));
  }

  paper.addEventListener('pointerdown', event => {
    if (!write || gesture || !event.isPrimary || event.button !== 0) return;
    const start = point(event);
    const index = start.y * width + start.x;
    if (tool === 'Eyedropper') {
      palette.choose(pixels[index]);
      toolbox.choose(0);
      return;
    }
    if (tool === 'Fill') {
      const stroke = flood(pixels, index, color);
      if (stroke.size) write(rows => mergeStroke(rows, stroke));
      return;
    }
    paper.setPointerCapture(event.pointerId);
    gesture = { id: event.pointerId, tool, start, stroke: new Map(),
      color: tool === 'Eraser' ? 0 : color, radius: tool === 'Pencil' ? 0 : radius };
    extend(event);
  });
  paper.addEventListener('pointermove', extend);
  paper.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    extend(event);
    finish();
  });
  paper.addEventListener('lostpointercapture', event => {
    if (gesture?.id === event.pointerId) finish();
  });
  dialog.addEventListener('close', finish);
  dialog.querySelector('#close-art').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  return { dialog, connect };
}
