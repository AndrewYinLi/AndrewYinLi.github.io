import * as THREE from './vendor/three.module.min.js';
import { group, material, mesh, outline, oval, shadow } from './geometry.js';
import { floorHeight } from './floors.js';
import { throwWindup } from './penguin.js';

const up = new THREE.Vector3(0, 1, 0);
const latex = material(0x04cbea, 52);
latex.specular.setHex(0xa3efff);
const droplet = new THREE.SphereGeometry(1, 8, 6);
const foam = new THREE.MeshBasicMaterial({ color: 0xc6ffff });

function balloon(parent) {
  const root = group(parent);
  const curve = new THREE.SplineCurve([
    [0, -0.23], [0.18, -0.14], [0.204, 0.014], [0.154, 0.135], [0.05, 0.245], [0.03, 0.29]
  ].map(([r, y]) => new THREE.Vector2(r, y)));
  const shape = mesh(root, new THREE.LatheGeometry(curve.getPoints(20), 24), latex);
  outline(shape, 0x06518b, 0.019);
  oval(root, latex, 0, 0.28, 0, 0.067, 0.045, 0.067);
  mesh(root, new THREE.CylinderGeometry(0.085, 0.025, 0.088, 14), latex, 0, 0.333, 0);
  oval(root, foam, -0.097, 0.097, 0.145, 0.036, 0.059, 0.018).rotation.z = -0.5;
  return root;
}

function splash(parent) {
  const root = group(parent);
  const ripple = mesh(root, new THREE.RingGeometry(0.82, 1, 40),
    new THREE.MeshBasicMaterial({ color: 0x8dfaff, transparent: true, depthWrite: false }), 0, 0.035, 0);
  ripple.rotation.x = -Math.PI / 2;
  const drops = new THREE.InstancedMesh(droplet, material(0xffffff), 22);
  const drop = new THREE.Object3D();
  const white = new THREE.Color(0xc6ffff);
  const blue = new THREE.Color(0x1bbfff);
  for (let i = 0; i < drops.count; i++) drops.setColorAt(i, i % 3 ? blue : white);
  drops.frustumCulled = false;
  root.add(drops);
  function animate(t) {
    ripple.scale.setScalar(0.2 + 0.79 * Math.sqrt(t));
    ripple.material.opacity = 1 - t;
    for (let i = 0; i < drops.count; i++) {
      const angle = 2.4 * i;
      const radius = t * (0.62 + 0.27 * (i % 4));
      const speed = 1.36 + (i % 5) * 0.45;
      const height = t * (speed - 3.2 * t);
      drop.position.set(radius * Math.sin(angle), height, radius * Math.cos(angle));
      const size = height > 0 ? (0.1 + 0.02 * (i % 3)) * (1 - t) : 0;
      drop.scale.set(size * 0.72, size * 1.6, size * 0.72);
      drop.rotation.set(0, angle, 0, 'YXZ');
      drop.rotateX(Math.atan2(radius, height - 3.2 * t * t));
      drop.updateMatrix();
      drops.setMatrixAt(i, drop.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  }
  return { root, animate };
}

export function createBalloons(scene, penguin) {
  const shots = [];

  function makeShot() {
    const root = group(scene);
    const shot = {
      root, balloon: balloon(root), burst: splash(root), start: new THREE.Vector3(),
      shade: shadow(root, 0, 0, 0, 0.28, 0.24, 0.37, 0x703320)
    };
    shots.push(shot);
    return shot;
  }

  // Prepare the first balloon before the player aims, then reuse completed throws.
  makeShot().root.visible = false;

  function launch(target, normal = up, onImpact) {
    const shot = shots.find(s => !s.root.visible) ?? makeShot();
    shot.onImpact = onImpact;
    shot.burst.root.position.copy(target);
    shot.burst.root.quaternion.setFromUnitVectors(up, normal);
    shot.root.visible = true;
    shot.time = -throwWindup;
    shot.duration = 0;
    penguin.setPose('throw');
  }

  function update(dt) {
    for (const shot of shots) {
      const { root, balloon, shade, burst, start } = shot;
      if (!root.visible) continue;
      const target = burst.root.position;
      shot.time += dt;
      if (!shot.duration) {
        penguin.hand.getWorldPosition(start);
        if (shot.time >= 0) shot.duration = Math.min(0.76, 0.2 + 0.035 * start.distanceTo(target));
      }
      const t = shot.duration ? Math.min(shot.time / shot.duration, 1) : 0;
      balloon.visible = shade.visible = t < 1;
      burst.root.visible = t === 1;
      if (t < 1) {
        balloon.position.lerpVectors(start, target, t);
        balloon.position.y += 17 * shot.duration ** 2 * t * (1 - t);
        balloon.rotation.z = -0.24 + Math.PI * 2 * t * Math.sign(start.x - target.x);
        const wobble = 0.09 * Math.sin(t * Math.PI * 6);
        balloon.scale.set(1 - wobble, 1 + wobble, 1 - wobble);
        shade.position.copy(balloon.position);
        shade.position.y = floorHeight(balloon.position) + 0.024;
      } else {
        if (shot.onImpact) {
          shot.onImpact();
          shot.onImpact = undefined;
        }
        const age = (shot.time - shot.duration) / 0.4;
        if (age >= 1) root.visible = false;
        else burst.animate(age);
      }
    }
  }
  return { launch, update, get active() { return shots.some(shot => shot.root.visible); } };
}
