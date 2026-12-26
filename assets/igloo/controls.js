import * as THREE from './vendor/three.module.min.js';
import { chatUI } from './chat-ui.js';

export function controls(canvas, penguin, andrew, stopWalking, jacuzzi, leaveTub) {
  const bar = document.querySelector('#toolbar');
  const field = document.querySelector('#chat');
  const speech = document.querySelector('#speech');
  const reply = document.querySelector('#reply');
  const sit = document.querySelector('#sit');
  const balloon = document.querySelector('#balloon');
  const head = new THREE.Vector3();
  const andrewHead = andrew.root.localToWorld(new THREE.Vector3(0, 2.08, -0.26));
  let speechTimer, replyTimer;

  function setAim(active) {
    balloon.setAttribute('aria-pressed', String(active));
    canvas.classList.toggle('aiming', active);
    if (active) stopWalking();
  }

  sit.addEventListener('click', () => {
    setAim(false);
    if (jacuzzi.jumping) return;
    if (jacuzzi.soaking) return leaveTub();
    stopWalking();
    penguin.setPose(penguin.isSitting ? 'stand' : 'sit');
  });
  balloon.addEventListener('click', () => setAim(!canvas.classList.contains('aiming')));
  field.addEventListener('focus', () => {
    stopWalking();
    setAim(false);
  });
  chatUI(bar, field, response => {
    setAim(false);
    speech.textContent = response.text;
    speech.hidden = false;
    clearTimeout(speechTimer);
    speechTimer = setTimeout(() => { speech.hidden = true; }, 5000);
    if (response.reply) {
      clearTimeout(replyTimer);
      reply.hidden = true;
      replyTimer = setTimeout(() => {
        reply.textContent = response.reply;
        reply.hidden = false;
        replyTimer = setTimeout(() => { reply.hidden = true; }, 5000);
      }, 600);
    }
  });
  window.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      field.blur();
      setAim(false);
    } else if (event.key === 'Enter' && event.target === document.body) {
      event.preventDefault();
      field.focus();
    }
  });
  canvas.addEventListener('pointerdown', () => document.activeElement.blur());

  function bubble(element, camera, anchor, height) {
    head.copy(anchor);
    head.y += height;
    head.project(camera);
    const x = (head.x + 1) * canvas.clientWidth / 2;
    const y = (1 - head.y) * canvas.clientHeight / 2;
    const half = element.offsetWidth / 2;
    const h = element.offsetHeight;
    const center = THREE.MathUtils.clamp(x, half + 7, canvas.clientWidth - half - 7);
    return { element, x, center, half, h, bottom: Math.max(y - 11, h + 4) };
  }

  function place({ element, x, center, half, bottom }) {
    element.style.left = center + 'px';
    element.style.top = bottom + 'px';
    element.style.setProperty('--tail', THREE.MathUtils.clamp(x - center, 17 - half, half - 17) + 'px');
  }

  function update(camera) {
    const action = jacuzzi.soaking ? 'Exit' : penguin.isSitting ? 'Stand' : 'Sit';
    if (sit.textContent !== action) sit.textContent = action;
    if (speech.hidden && reply.hidden) return;
    const a = !speech.hidden && bubble(speech, camera, penguin.root.position, 1.47);
    const b = !reply.hidden && bubble(reply, camera, andrewHead, 0);
    // Slide the bubbles apart when standing beside Andrew, keeping each tail on its speaker.
    if (a && b && a.bottom > b.bottom - b.h - 12 && b.bottom > a.bottom - a.h - 12) {
      const gap = a.half + b.half + 7;
      if (b.center - a.center < gap) {
        b.center = Math.min(canvas.clientWidth - b.half - 7, b.x + b.half - 17, a.center + gap);
        a.center = Math.max(a.half + 7, a.x - a.half + 17, b.center - gap);
        if (b.center - a.center < gap) b.bottom = Math.max(b.h + 4, a.bottom - a.h - 12);
      }
    }
    if (a) place(a);
    if (b) place(b);
  }

  return {
    bar, update, setAim,
    get aiming() { return canvas.classList.contains('aiming'); },
    get typing() { return document.activeElement instanceof HTMLInputElement; }
  };
}
