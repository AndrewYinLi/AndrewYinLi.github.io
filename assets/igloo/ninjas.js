import * as THREE from './vendor/three.module.min.js';
import { group, material, mesh, oval, shadow } from './geometry.js';
import { createPenguin } from './penguin.js';

const { PI, sin, cos } = Math;
const { lerp, smoothstep } = THREE.MathUtils;
const cloth = material(0x10101b);
const seam = material(0x363543);

function dress(body) {
  function wrap(y, width, radius) {
    const profile = [[radius - 0.06, -0.5], [radius, -0.46], [radius + 0.01, -0.3],
      [radius, 0.35], [radius - 0.012, 0.5], [radius - 0.08, 0.5]];
    const band = new THREE.LatheGeometry(profile.map(([r, v]) => new THREE.Vector2(r, width * v)), 36);
    mesh(body, band, cloth, 0, y, 0).scale.z = 0.88;
  }
  wrap(1.85, 0.18, 0.43);
  wrap(0.69, 0.17, 0.715);
  for (const [x, y, z] of [[-0.41, 0.71, 0.53], [0, 1.86, -0.37]]) {
    oval(body, seam, x, y, z, 0.106, 0.1, 0.088);
    for (const side of [-1, 1]) {
      const sign = Math.sign(z);
      const points = [[x, y, z], [x + 0.09 * side, y - 0.19, z + 0.08 * sign],
        [x + 0.16 * side, y - 0.35 + 0.06 * side, z + 0.12 * sign]];
      const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
      mesh(body, new THREE.TubeGeometry(path, 8, 0.041, 6), cloth);
    }
  }
  const eyes = group(body, 0, 1.85, 0.363);
  eyes.rotation.x = -0.43;
  oval(eyes, material(0xfffdf2), 0, 0, 0, 0.22, 0.109, 0.058);
  for (const side of [-1, 1]) {
    oval(eyes, cloth, side * 0.084, 0, 0.054, 0.039, 0.058, 0.024);
  }
  oval(body, cloth, 0, 1.704, 0.438, 0.236, 0.161, 0.185);
  oval(body, material(0x85858b), 0, 1.72, 0.46, 0.216, 0.141, 0.18);
  return eyes;
}

function throwingStar(room) {
  const root = group(room, -3.65, 0.29, 5.14);
  root.rotation.set(-0.32, -0.22, -0.26);
  const shape = new THREE.Shape();
  shape.moveTo(0.63, 0);
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2;
    shape.quadraticCurveTo(0.08 * cos(a) - 0.045 * sin(a), 0.08 * sin(a) + 0.045 * cos(a),
      -0.63 * sin(a), 0.63 * cos(a));
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.094, 0, 2 * PI, true);
  shape.holes.push(hole);
  const star = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06, bevelSize: 0.024, bevelThickness: 0.024, bevelSegments: 2
  });
  const steel = material(0xcedff6, 50);
  mesh(root, star, [material(0x34415c, 36), steel]);
  mesh(root, new THREE.TorusGeometry(0.12, 0.017, 6, 32), steel, 0, 0, 0.085);
  const edge = new THREE.Shape();
  edge.moveTo(0.57, 0);
  edge.lineTo(0.17, 0.146);
  edge.lineTo(0.152, 0);
  const facet = new THREE.ShapeGeometry(edge);
  const silver = material(0x8599b8);
  for (let i = 0; i < 4; i++) mesh(root, facet, silver, 0, 0, 0.086).rotation.z = PI / 2 * i;
  shadow(room, -3.65, 0.019, 5.05, 0.78, 0.28, 0.55, 0x85481e);
  const glint = group(root, 0.43, 0.058, 0.108);
  const shine = new THREE.MeshBasicMaterial({ color: 0xfffdec });
  for (let i = 0; i < 2; i++) {
    mesh(glint, new THREE.OctahedronGeometry(1), shine).scale.set(i ? 0.146 : 0.033, i ? 0.033 : 0.2, 0.025);
  }
  return { root, glint };
}

// A soft column of speed lines trails the airborne model on takeoff.
function streaks() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 100; i++) {
    const x = 64 + 40 * (Math.random() + Math.random() + Math.random() - 1.5);
    const fade = ctx.createLinearGradient(0, 0, 0, 256);
    fade.addColorStop(0, '#11152600');
    fade.addColorStop(0.55 + 0.26 * Math.random(), i % 9 ? '#1013234d' : '#e5e8ff60');
    fade.addColorStop(1, '#16162800');
    ctx.fillStyle = fade;
    ctx.fillRect(x, 0, 1 + Math.random() * 3, 256);
  }
  return new THREE.CanvasTexture(canvas);
}

function ninja(scene, landing, side, map) {
  const stage = group(scene, landing.x, landing.y, landing.z);
  const spin = group(stage);
  const disguise = { color: side < 0 ? 0x33333b : 0x173775, dress };
  const { root, limbs } = createPenguin(spin, { disguise });
  const shade = shadow(stage, 0, 0.012, 0, 0.49, 0.36, 0.52, 0x63301a);
  const blur = mesh(stage, new THREE.PlaneGeometry(1.55, 1), new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false
  }));
  stage.visible = false;

  return t => {
    stage.visible = t >= 0 && t < 3.21;
    if (!stage.visible) return;
    const peek = smoothstep(t, 0, 0.43) - 0.21 * smoothstep(t, 0.97, 1.16);
    const flip = THREE.MathUtils.clamp((t - 1.16) / 0.77, 0, 1);
    const tuck = sin(PI * flip) ** 2;
    const settle = smoothstep(t, 1.93, 2.03) - smoothstep(t, 2.03, 2.25);
    const crouch = smoothstep(t, 2.52, 2.76);
    const launch = smoothstep(t, 2.76, 3.01);
    const stretch = 1 - 0.21 * settle - 0.18 * crouch + 2.25 * launch;
    const scale = 0.62;
    // Rotate around the center of mass while moving from behind the wall to its top.
    const lift = lerp(-2.65 + peek * 1.14, 0, flip) + 5.36 * flip * (1 - flip);
    spin.position.set(side * 0.6 * (1 - flip), lift + scale * stretch + launch * 4.1, -0.93 * (1 - flip));
    spin.rotation.x = 2 * PI * smoothstep(flip, 0, 1);
    root.visible = t < 3.01;
    root.position.y = -scale * stretch;
    root.scale.set(scale * (1 - launch * 0.6), scale * stretch, scale);
    root.rotation.y = side * (0.46 * sin(6 * t) * (1 - flip) - 0.25);
    for (const limb of limbs) {
      limb.arm.rotation.z = limb.side * (0.2 + 0.72 * sin(PI * flip) - 0.5 * launch);
      limb.arm.rotation.x = -1.25 * tuck + 0.55 * launch;
      limb.foot.position.y = 0.15 + tuck * 0.34;
      limb.foot.rotation.x = -tuck * 0.95 + 0.9 * launch;
    }
    shade.material.opacity = 0.52 * smoothstep(flip, 0.8, 1) * (1 - launch);
    blur.visible = t > 2.76;
    blur.scale.y = 1.2 + 6 * launch;
    blur.position.set(0, blur.scale.y * 0.5 + 1.1 * smoothstep(t, 3, 3.21), 0.12);
    blur.material.opacity = smoothstep(t, 2.76, 2.87) * (1 - smoothstep(t, 2.95, 3.21));
  };
}

export function ninjaScene(scene, room, rampart) {
  const { root, glint } = throwingStar(room);
  const trail = streaks();
  const left = ninja(scene, rampart[1], -1, trail);
  const right = ninja(scene, rampart.at(-2), 1, trail);
  const delay = 0.34;
  let age = Infinity;
  return {
    get active() { return age < 3.21 + delay; },
    hit(raycaster, padding) {
      return raycaster.ray.distanceToPoint(root.position) < Math.max(0.54, padding)
        || raycaster.intersectObject(root, true).length > 0;
    },
    activate() { if (!this.active) age = 0; },
    update(dt, time) {
      glint.scale.setScalar(sin(time * 1.2) ** 64);
      if (!this.active) return;
      age += dt;
      root.rotation.z = -0.26 + 0.13 * sin(42 * age) * Math.max(0, 1 - 2 * age);
      left(age);
      right(age - delay);
    }
  };
}
