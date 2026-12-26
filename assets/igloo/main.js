import * as THREE from './vendor/three.module.min.js';
import { createPenguin } from './penguin.js';
import { createAndrew } from './andrew.js';
import { playerCard } from './card/card.js';
import { buildRoom } from './room.js';
import { chair, constrainFloor, constrainStairs, floorHeight, route, tub, tubAccess } from './floors.js';
import { createJacuzzi } from './jacuzzi.js';
import { controls } from './controls.js';
import { createBalloons } from './balloons.js';
import { createTelevision } from './television.js';
import { ninjaScene } from './ninjas.js';

const canvas = document.querySelector('canvas');
const game = document.querySelector('main');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 160);
const elevation = THREE.MathUtils.degToRad(29);
const centerY = 2.35;
camera.position.set(0, centerY + 66 * Math.sin(elevation), 66 * Math.cos(elevation));
camera.lookAt(0, centerY, 0);

const sky = new THREE.HemisphereLight(0xf5fcff, 0xa5c4ff, 1.7);
const key = new THREE.DirectionalLight(0xfff6e0, 2.05);
key.position.set(-4, 9, 5);
const fill = new THREE.DirectionalLight(0xd1e9ff, 1.1);
fill.position.set(5, 4, 2);
scene.add(sky, key, fill);

const room = new THREE.Group();
scene.add(room);
const { barriers, stage, surfaces, flags, palms, rampart, sandfall, windowProp } = buildRoom(room, renderer);
const ninjas = ninjaScene(scene, room, rampart);
const television = createTelevision(stage);
const andrew = createAndrew(room);
const nameLabel = document.querySelector('#andrew');
const penguin = createPenguin(scene);
penguin.root.scale.setScalar(0.63);
const jacuzzi = createJacuzzi(room, penguin);
const balloons = createBalloons(scene, penguin);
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
  // Center on Andrew's lap in his local coordinates, including the seat rotation.
  const label = andrew.root.localToWorld(new THREE.Vector3(0, -1.2, 0.24)).project(camera);
  nameLabel.style.left = (1 + label.x) * width / 2 + 'px';
  nameLabel.style.top = (1 - label.y) * height / 2 + 'px';
  nameLabel.style.fontSize = THREE.MathUtils.clamp(0.34 / scale, 11, 24) + 'px';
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
  if (windowProp.hit(raycaster, padding)) return { prop: windowProp };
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

let visitedAndrew = false;
function approachAndrew(requested = false) {
  const distance = Math.hypot(position.x - chair.x, position.z - chair.z);
  // After closing, wait for another explicit click or a fresh approach.
  if (requested || distance > 2.55) visitedAndrew = false;
  if (distance <= 2.05) {
    if (!visitedAndrew) card.open();
    visitedAndrew = true;
    return;
  }
  if (!requested) return;
  stopWalking();
  following = false;
  walkTo(new THREE.Vector3(chair.x, 0, chair.z));
}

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

let rumble = 1.5;
function updateRumble(dt) {
  if (rumble >= 1.5) return;
  rumble += dt;
  const strength = Math.max(0, 1 - rumble) ** 0.7;
  const pulse = strength * Math.sin(18 * Math.PI * rumble);
  television.shake(pulse);
  sandfall(rumble);
  // Move the canvas and its controls together. A little overscan hides the edges.
  if (strength > 0) {
    const amplitude = Math.min(4, Math.min(innerWidth, innerHeight) * 0.006);
    const x = amplitude * pulse;
    const y = amplitude * 0.72 * strength * Math.sin(24 * Math.PI * rumble);
    game.style.transform = `translate(${x}px, ${y}px) scale(${1 + 0.015 * strength})`;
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
  windowProp.update(dt, time);
  ninjas.update(dt, time);
  updateRumble(dt);
  approachAndrew();
  balloons.update(dt);
  ui.update(camera);
}

export function play() {
  ui = controls(canvas, penguin, andrew, stopWalking, jacuzzi, leaveTub);
  card = playerCard(() => {
    stopWalking();
    following = false;
    ui.setAim(false);
  });
  nameLabel.addEventListener('click', () => approachAndrew(true));
  ui.bar.hidden = false;
  nameLabel.hidden = false;
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    const { tvHit, speakerHit, prop, tubHit } = pointRay(event);
    following = event.pointerType === 'mouse';
    if (ui.aiming) {
      throwBalloon(tvHit);
      return;
    }
    if (tvHit || prop || speakerHit) {
      if (jacuzzi.soaking || jacuzzi.jumping) leaveTub();
      else if (enterOnArrival) stopWalking();
      if (tvHit) television.changeChannel();
      if (prop) prop.activate();
      if (speakerHit) rumble = 0;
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
    const { tvHit, speakerHit, prop, tubHit } = pointRay(event);
    following = event.pointerType === 'mouse';
    canvas.style.cursor = tvHit || tubHit || prop || speakerHit ? 'pointer' : 'default';
    if (dragPointer === event.pointerId && !tvHit) aim();
  });
  canvas.addEventListener('pointerleave', () => { following = false; });
  canvas.addEventListener('lostpointercapture', event => {
    if (event.pointerId === dragPointer) dragPointer = null;
  });
  window.addEventListener('keydown', event => {
    if (card.active || ui.typing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'KeyT' && !event.repeat) television.changeChannel();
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
