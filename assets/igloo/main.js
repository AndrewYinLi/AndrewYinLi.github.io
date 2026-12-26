import * as THREE from './vendor/three.module.min.js';
import { createPenguin } from './penguin.js';
import { createAndrew } from './andrew.js';
import { playerCard } from './card/card.js';
import { buildRoom } from './room.js';
import { outside, sea } from './outside.js';
import { createIsland } from './iceberg.js';
import { chair, constrainFloor, constrainStairs, floorHeight, route, tub, tubAccess } from './floors.js';
import { createJacuzzi } from './jacuzzi.js';
import { controls } from './controls.js';
import { createBalloons } from './balloons.js';
import { createTelevision } from './television.js';
import { ninjaScene } from './ninjas.js';
import { createEasel } from './easel.js';

// A cached page from before the easel still imports this file unversioned.
// Refetch its markup once before trying to initialize the missing canvas.
if (!document.getElementById('painting')) {
  const url = new URL(location.href);
  if (!url.searchParams.has('retry')) {
    url.searchParams.set('retry', Date.now());
    location.replace(url);
  }
  throw new Error('Missing the easel canvas in the sandcastle page.');
}

const canvas = document.querySelector('canvas');
const game = document.querySelector('main');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 160);
const elevation = THREE.MathUtils.degToRad(29);
const centerY = 2.35;
camera.position.set(0, centerY + 66 * Math.sin(elevation), 66 * Math.cos(elevation));
camera.lookAt(0, centerY, 0);

const island = createIsland(scene, sea);
const { palms, daylight } = outside(scene, camera, island.land);
const room = new THREE.Group();
island.land.add(room);
const { barriers, stage, surfaces, flags, rampart, sandfall, windowProp } = buildRoom(room, renderer);
const ninjas = ninjaScene(island.land, room, rampart);
const easel = createEasel(room);
const television = createTelevision(stage);
const andrew = createAndrew(room);
const nameLabel = document.querySelector('#andrew');
// Keep the tag anchored to the seat's resting position, even on a mid-flip resize.
const seatLabel = andrew.root.localToWorld(new THREE.Vector3(0, -1.2, 0.24));
const penguin = createPenguin(island.land);
penguin.root.scale.setScalar(0.63);
const jacuzzi = createJacuzzi(room, penguin);
const balloons = createBalloons(island.land, penguin);
const position = penguin.root.position;
position.set(-6.62, 0, 1.56);

function resize() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const usableHeight = Math.max(1, height - document.querySelector('#toolbar').offsetHeight);
  const scale = Math.max(27.2 / width, 17.32 / usableHeight);
  camera.right = width * scale / 2;
  camera.top = usableHeight * scale / 2;
  camera.left = -camera.right;
  camera.bottom = camera.top - height * scale;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  television.render(renderer, 0);
  renderer.render(scene, camera);
  const label = seatLabel.clone().project(camera);
  nameLabel.style.left = (1 + label.x) * width / 2 + 'px';
  nameLabel.style.top = (1 - label.y) * height / 2 + 'px';
  nameLabel.style.fontSize = THREE.MathUtils.clamp(0.3 / scale, 11, 20) + 'px';
  nameLabel.style.setProperty('--seat-size', 2.25 / scale + 'px');
}
// Build the first frame while the server picker is visible.
window.addEventListener('resize', resize);
resize();

const raycaster = new THREE.Raycaster();
const speakerCenters = television.speakers.map(speaker => speaker.localToWorld(new THREE.Vector3(0, 1.1, 0.25)));
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0));
const pointer = new THREE.Vector2();
let path = [];
let enterOnArrival = false;
let afterJump = null;
let speed = 0;
let targetSpeed = 0;
const next = new THREE.Vector3();
const direction = new THREE.Vector3();
let dragPointer = null;

// Keep the whole penguin in either room, with clearance for the door and windowsill.
function constrain(point) {
  constrainFloor(point);
  for (const barrier of barriers) {
    const clearance = barrier.distanceToPoint(point);
    if (clearance < 0) point.addScaledVector(barrier.normal, -clearance);
  }
}

function roomHit() {
  return raycaster.intersectObject(room, true).find(hit => !hit.object.material.transparent);
}

function visiblePalm() {
  let closest, distance = Infinity;
  for (const palm of palms) {
    const hit = palm.hit(raycaster);
    if (hit < distance) {
      closest = palm;
      distance = hit;
    }
  }
  if (closest && !(roomHit()?.distance < distance)) return closest;
}

function pointRay(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
  raycaster.setFromCamera(pointer, camera);
  const tvHit = raycaster.intersectObject(television.tv, true)[0];
  if (ui.aiming || tvHit) return { tvHit };
  const touchScale = event.pointerType === 'touch' ? 2 * camera.right / canvas.clientWidth : 0;
  const padding = 15 * touchScale;
  if (daylight.hit(raycaster, 22 * touchScale)) return { prop: daylight };
  if (windowProp.hit(raycaster, padding)) return { prop: windowProp };
  if (easel.hit(raycaster, 20 * touchScale)) return { easelHit: true };
  const prop = ninjas.hit(raycaster, padding) ? ninjas :
    flags.find(flag => flag.hit(raycaster, padding)) ?? visiblePalm();
  // Keep a 40px touch target even when the whole island fits a narrow phone.
  const speakerHit = raycaster.intersectObjects(television.speakers, true).some(hit => !hit.object.material.transparent)
    || (padding > 0 && speakerCenters.some(center => raycaster.ray.distanceToPoint(center) <= 20 * touchScale));
  const tubHit = raycaster.intersectObjects(jacuzzi.targets, false).length > 0;
  return { prop, speakerHit, tubHit };
}

function walkTo(target, enter = false) {
  if (jacuzzi.jumping) {
    afterJump = { target, enter };
    return;
  }
  if (jacuzzi.soaking) {
    if (!enter) {
      jacuzzi.hop(false, target);
      afterJump = { target, enter };
    }
    return;
  }
  enterOnArrival = enter;
  target.y = 0;
  constrain(target);
  constrainStairs(target, target);
  // Choose the pace once from the direct ground distance to the destination.
  const distance = Math.hypot(target.x - position.x, target.z - position.z);
  targetSpeed = THREE.MathUtils.lerp(3.5, 6.8, THREE.MathUtils.smoothstep(distance, 2.5, 9.5));
  path = route(position, target);
}

function aim() {
  const hit = raycaster.intersectObjects(surfaces, false)[0];
  walkTo(hit?.point ?? raycaster.ray.intersectPlane(floor, new THREE.Vector3()));
}

let following = false;
let facing = 0;
const screenPoint = new THREE.Vector3();
function face(x, z) {
  const eighth = Math.PI / 4;
  facing = Math.round(Math.atan2(x, z) / eighth) * eighth;
}

function stopWalking() {
  path = [];
  afterJump = null;
  enterOnArrival = false;
  dragPointer = null;
  speed = 0;
}

let ui, card;

function leaveTub() {
  walkTo(tubAccess({ x: tub.x, z: tub.z + 1 }));
}

function throwBalloon(tvHit) {
  const hit = tvHit ?? roomHit();
  const target = hit?.point ?? raycaster.ray.intersectPlane(floor, new THREE.Vector3());
  ui.setAim(false);
  stopWalking();
  following = false;
  face(target.x - position.x, target.z - position.z);
  const normal = hit?.face.normal.clone().transformDirection(hit.object.matrixWorld);
  // A hit on any part of the TV or fireplace belongs to its parent model.
  let object = hit?.object;
  while (object && !object.userData.onBalloon) object = object.parent;
  balloons.launch(target, normal, object?.userData.onBalloon);
}

function pauseForDialog() {
  stopWalking();
  following = false;
  ui.setAim(false);
}

function walkUp(target, range, open, destination = target) {
  let visited = false;
  return (requested = false) => {
    const distance = Math.hypot(position.x - target.x, position.z - target.z);
    // Closing a dialog shouldn't reopen it until another click or a fresh approach.
    if (requested || distance > range + 0.5) visited = false;
    if (distance <= range) {
      if (!visited) open();
      visited = true;
    } else if (requested) {
      stopWalking();
      following = false;
      walkTo(new THREE.Vector3(destination.x, 0, destination.z));
    }
  };
}

const approachAndrew = walkUp(chair, 2.05, () => card.open());
// Stand alongside the easel so the penguin can be seen when the editor closes.
const approachEasel = walkUp(easel.position, 1.62, () => {
  pauseForDialog();
  face(easel.position.x - position.x, easel.position.z - position.z);
  easel.dialog.showModal();
}, { x: easel.position.x - 1.4, z: easel.position.z + 0.4 });

function walk(dt) {
  speed = THREE.MathUtils.damp(speed, targetSpeed, 24, dt);
  let step = speed * dt;
  while (path.length && step > 0) {
    direction.subVectors(path[0], next);
    const remaining = direction.length();
    if (path.length === 1 && remaining > 0.01) {
      step = Math.min(step, remaining * (1 - Math.exp(-24 * dt)));
    }
    if (remaining > step) {
      next.addScaledVector(direction, step / remaining);
      break;
    }
    next.copy(path.shift());
    step -= remaining;
  }
}

let rumble = 1.5, taps = 0, lastTap = -Infinity;
function tapSpeaker() {
  const now = performance.now();
  taps = now - lastTap < 650 ? taps + 1 : 1;
  lastTap = now;
  rumble = 0;
  if (taps === 10) {
    stopWalking();
    following = false;
    game.inert = true;
    canvas.style.cursor = 'default';
    island.start();
  }
}

function updateRumble(dt, time) {
  if (rumble >= 1.5) return;
  rumble += dt;
  const strength = Math.max(0, 1 - rumble) ** 0.7;
  const pulse = strength * Math.sin(18 * Math.PI * time);
  television.shake(pulse * (1 + 0.1 * (taps - 1)));
  sandfall(rumble);
  // Move the canvas and its controls together. A little overscan hides the edges.
  if (strength > 0) {
    const size = Math.min(innerWidth, innerHeight);
    const amplitude = Math.min(4, size * 0.0045) * (1 + 0.43 * (taps - 1));
    const x = amplitude * pulse;
    const y = amplitude * 0.72 * strength * Math.sin(24 * Math.PI * time);
    game.style.transform = `translate(${x}px, ${y}px) scale(${1 + 2.1 * amplitude * strength / size})`;
  } else {
    game.style.transform = '';
  }
}

let idle = 0;
function movePlayer(dt, time) {
  next.set(position.x, 0, position.z);
  if (path.length) walk(dt);
  const distance = Math.hypot(next.x - position.x, next.z - position.z);
  if (!path.length) speed = 0;
  if (distance > 0.0001) {
    face(next.x - position.x, next.z - position.z);
    idle = 0;
  } else {
    idle += dt;
    if (following && !penguin.isPosing && !path.length) {
      screenPoint.copy(position);
      screenPoint.y += 0.65;
      screenPoint.project(camera);
      const dx = (pointer.x - screenPoint.x) * canvas.clientWidth;
      const dy = (screenPoint.y - pointer.y) * canvas.clientHeight;
      if (Math.hypot(dx, dy) > 8) face(dx, dy);
    }
  }
  next.y = THREE.MathUtils.damp(position.y, floorHeight(next), 23, dt);
  position.copy(next);
  penguin.root.rotation.y = facing;
  penguin.animate(dt, time, distance);
  if (enterOnArrival && !path.length) {
    enterOnArrival = false;
    jacuzzi.hop(true);
  }
}

function update(dt, time) {
  updateRumble(dt, time);
  if (island.active) {
    island.update(dt);
    if (!island.active) {
      taps = 0;
      game.inert = false;
    }
    return;
  }
  if (!jacuzzi.jumping && !jacuzzi.soaking) movePlayer(dt, time);
  jacuzzi.update(dt, time);
  if (!jacuzzi.jumping && afterJump) {
    const { target, enter } = afterJump;
    afterJump = null;
    walkTo(target, enter);
  }
  andrew.animate(dt, time, 0);
  for (const flag of flags) flag.update(dt);
  for (const palm of palms) palm.update(dt);
  daylight.update(dt);
  windowProp.update(dt, time, daylight.night);
  ninjas.update(dt, time);
  approachAndrew();
  approachEasel();
  balloons.update(dt);
  ui.update(camera);
}

export function play() {
  ui = controls(canvas, penguin, andrew, stopWalking, jacuzzi, leaveTub);
  card = playerCard(pauseForDialog);
  easel.connect();
  document.getElementById('welcome').hidden = false;
  nameLabel.addEventListener('click', () => approachAndrew(true));
  ui.bar.hidden = false;
  nameLabel.hidden = false;
  canvas.addEventListener('pointerdown', event => {
    if (island.active || !event.isPrimary || event.button !== 0) return;
    const { tvHit, speakerHit, prop, tubHit, easelHit } = pointRay(event);
    following = event.pointerType === 'mouse';
    if (ui.aiming) {
      throwBalloon(tvHit);
      return;
    }
    if (easelHit) {
      approachEasel(true);
      return;
    }
    if (tvHit || prop || speakerHit) {
      if (jacuzzi.soaking || jacuzzi.jumping) leaveTub();
      else if (enterOnArrival) stopWalking();
      if (tvHit) television.changeChannel();
      if (prop) prop.activate();
      if (speakerHit) tapSpeaker();
      idle = 0;
      return;
    }
    if (tubHit) {
      following = false;
      walkTo(tubAccess(position), true);
      return;
    }
    dragPointer = event.pointerId;
    canvas.setPointerCapture(dragPointer);
    aim();
  });
  canvas.addEventListener('pointermove', event => {
    if (island.active) return;
    const { tvHit, speakerHit, prop, tubHit, easelHit } = pointRay(event);
    following = event.pointerType === 'mouse';
    canvas.style.cursor = tvHit || tubHit || prop || speakerHit || easelHit ? 'pointer' : 'default';
    if (dragPointer === event.pointerId && !tvHit) aim();
  });
  canvas.addEventListener('pointerleave', () => { following = false; });
  canvas.addEventListener('lostpointercapture', event => {
    if (event.pointerId === dragPointer) dragPointer = null;
  });

  let last = performance.now();
  let elapsed = 0;
  renderer.setAnimationLoop(now => {
    // Limit idle rendering while the television and fire are running.
    if (idle > 2.2 && !ninjas.active && !path.length && !jacuzzi.jumping && !penguin.isPosing && !balloons.active && now - last < 40) return;
    const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.18);
    last = now;
    elapsed += dt;
    update(dt, elapsed);
    television.render(renderer, elapsed);
    renderer.render(scene, camera);
  });
}
