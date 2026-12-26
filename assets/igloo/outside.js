import * as THREE from './vendor/three.module.min.js';
import { group, material, mesh, oval, shadow } from './geometry.js';

const { PI, sin, cos } = Math;
export const sea = -0.93;
const beach = -0.61;

export function gradient(geometry, stops, coordinate) {
  const position = geometry.attributes.position;
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  const tint = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const t = coordinate(position, i);
    tint.setHex(stops[0][1]);
    for (let j = 1; j < stops.length; j++) {
      const f = THREE.MathUtils.smoothstep(t, stops[j - 1][0], stops[j][0]);
      tint.lerp(new THREE.Color(stops[j][1]), f);
    }
    colors.setXYZ(i, tint.r, tint.g, tint.b);
  }
  geometry.setAttribute('color', colors);
  return geometry;
}
const unlit = new THREE.MeshBasicMaterial({ vertexColors: true });

function nightSky(scene, camera) {
  const stars = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 8),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }), 640);
  const star = new THREE.Object3D();
  star.quaternion.copy(camera.quaternion);
  for (let i = 0; i < stars.count; i++) {
    star.position.set((i * 23.17 % 60) - 30, (i * i * 0.731 % 36) - 6, -24);
    star.scale.setScalar(0.016 + (i % 5) * 0.009);
    star.updateMatrix();
    stars.setMatrixAt(i, star.matrix);
  }
  scene.add(stars);

  const disk = group(scene, -5.69, -1.4, -22);
  disk.quaternion.copy(camera.quaternion);
  const sun = new THREE.MeshBasicMaterial({ color: 0xfff5b8 });
  oval(disk, sun, 0, 0, 0, 1.02, 1.02, 1.02);
  const glow = shadow(disk, 0, 0, -0.1, 2.25, 2.25, 0, 0x98ccff);
  glow.rotation.x = PI / 2;
  const craters = new THREE.MeshBasicMaterial({ color: 0x9fb6df, transparent: true, depthWrite: false });
  for (const [x, y, r] of [[-0.44, 0.32, 0.19], [-0.2, 0.56, 0.08], [0.36, -0.44, 0.23],
    [0.63, -0.12, 0.09], [-0.4, -0.46, 0.11]]) {
    mesh(disk, new THREE.CircleGeometry(r, 20), craters, x, y, 1.03);
  }
  const moon = new THREE.Color(0xf1f8ff);
  function setNight(t) {
    sun.color.setHex(0xfff5b8).lerp(moon, t);
    stars.visible = t > 0;
    glow.visible = t > 0;
    craters.visible = t > 0;
    stars.material.opacity = t;
    glow.material.opacity = 0.38 * t;
    craters.opacity = 0.54 * t;
  }
  return { disk, setNight };
}

function sky(scene) {
  const sky = new THREE.PlaneGeometry(180, 92, 1, 180);
  const height = (p, i) => p.getY(i);
  // Keep both palettes so reversing the transition always restores the same sky.
  gradient(sky, [[-7.7, 0x7067ac], [-3, 0x192961], [2, 0x101942], [15, 0x060b27]], height);
  const night = sky.attributes.color.array;
  gradient(sky, [
    [-7.7, 0xc6f9ff], [-1.5, 0x32bfff], [10, 0x0789df], [24, 0x016cc5]
  ], height);
  const colors = sky.attributes.color;
  const day = colors.array.slice();
  mesh(scene, sky, unlit, 0, 0, -26);
  const cloudMaterial = unlit.clone();
  const puff = gradient(new THREE.SphereGeometry(1, 18, 12), [
    [-1, 0xb8e8ff], [0.45, 0xfffef2]
  ], (p, i) => p.getY(i));
  function clouds(x, y, size) {
    const cloud = group(scene, x, y, -19);
    cloud.scale.setScalar(size);
    for (const [cx, cy, w, h] of [[0, 0, 2.7, 0.35], [-1.28, 0.25, 0.85, 0.58],
      [0, 0.52, 1.05, 0.92], [1.03, 0.29, 0.77, 0.54], [2.35, 0.07, 0.77, 0.23]]) {
      mesh(cloud, puff, cloudMaterial, cx, cy, 0).scale.set(w, h, h);
    }
  }
  clouds(-13.7, -2.04, 1.33);
  clouds(-7.88, -2.76, 0.92);
  clouds(6.83, -1.16, 1.23);
  clouds(14.4, -2.37, 0.76);
  clouds(-7, 5, 1.6);
  clouds(9, 12.4, 2.1);
  const dusk = new THREE.Color(0x525789);
  return t => {
    cloudMaterial.color.setHex(0xffffff).lerp(dusk, t);
    for (let i = 0; i < day.length; i++) colors.array[i] = THREE.MathUtils.lerp(day[i], night[i], t);
    colors.needsUpdate = true;
  };
}

function ocean(scene) {
  const floor = new THREE.PlaneGeometry(180, 110, 1, 180);
  floor.rotateX(-PI / 2);
  floor.translate(0, sea, 55 - 14.6);
  gradient(floor, [[-14.6, 0x087cc1], [-9, 0x00acd7], [1, 0x11c6cc],
    [9, 0x18d2cd], [18, 0x06b4d6], [40, 0x008ec1]], (p, i) => p.getZ(i));
  const water = unlit.clone();
  mesh(scene, floor, water);

  // Short, broken streaks of reflected light across the water.
  const flecks = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.69, depthWrite: false }), 1150);
  const transform = new THREE.Object3D();
  transform.rotation.x = -PI / 2;
  const rnd = () => THREE.MathUtils.seededRandom();
  for (let i = 0; i < flecks.count; i++) {
    const z = rnd() ** 1.8 * 79 - 14.5;
    transform.position.set((rnd() - 0.5) * 65, sea + 0.01, z);
    transform.scale.set(0.06 + rnd() ** 2 * 0.51, 0.017 + rnd() * 0.037, 1);
    transform.updateMatrix();
    flecks.setMatrixAt(i, transform.matrix);
    flecks.setColorAt(i, new THREE.Color(i % 4 === 0 ? 0xffffff : 0x76effa));
  }
  scene.add(flecks);
  const midnight = new THREE.Color(0x244993);
  return t => {
    water.color.setHex(0xffffff).lerp(midnight, t);
    flecks.material.opacity = 0.69 - 0.44 * t;
  };
}

function island(scene) {
  const curve = new THREE.CatmullRomCurve3([
    [-12.3, 0], [-11.85, -4.1], [-9.27, -5.8], [-4.35, -8.07], [0, -9.15],
    [5.4, -9.32], [8.86, -8.25], [11.72, -5.2], [12.15, -2.58], [11.8, 1.75],
    [10.04, 3.38], [7.9, 4.4], [5.4, 5.15], [3.9, 6.37], [1.7, 8.42],
    [-1.42, 9.31], [-6.1, 9.21], [-9.45, 7.91], [-11.76, 5.66]
  ].map(([x, z]) => new THREE.Vector3(x, beach, z)), true);

  // Concentric strips follow the same coastline from dry sand to sea foam.
  const bands = [
    [0, beach, 0xeeb05a], [0.86, beach, 0xffdb87], [0.965, beach, 0xffefa9],
    [0.99, -0.685, 0xffdf87], [1, -0.765, 0xf3bf74], [1.018, -0.84, 0xfff7cf],
    [1.034, -0.854, 0xf3ffff], [1.039, -0.86, 0x89f5e4], [1.085, -0.897, 0x52e5d8],
    [1.16, sea - 0.001, 0x24d2cc]
  ];
  const coast = new THREE.PlaneGeometry(1, 1, 240, bands.length - 1);
  const { position } = coast.attributes;
  const colors = [];
  for (const [scale, y, hex] of bands) {
    const color = new THREE.Color(hex);
    for (let i = 0; i <= 240; i++) {
      const { x, z } = curve.getPoint(1 - i / 240);
      const r = scale + Math.max(0, scale - 0.93) * (0.083 * sin(PI * i / 4) + 0.051 * cos(PI * i / 2));
      position.setXYZ(colors.length / 3, x * r, y, z * r);
      colors.push(color.r, color.g, color.b);
    }
  }
  coast.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const shore = unlit.clone();
  mesh(scene, coast, shore);
  return shore;
}

// A folded leaf with a central ridge and split tips along the edges.
function frond(length, width, lift, droop) {
  const leaf = new THREE.PlaneGeometry(1, 1, 2, 24);
  const { position } = leaf.attributes;
  for (let i = 0; i < position.count; i++) {
    const side = 2 * position.getX(i);
    const t = 0.5 - position.getY(i);
    const notch = i % 12 < 3 && t > 0.3 ? 0.35 : 1;
    const w = width * Math.sin(PI * t) ** 0.72;
    position.setXYZ(i, length * t + Math.abs(side) * w * 0.63 * notch,
      t * (lift - droop * t) - Math.abs(side) * w * 0.67, side * w * notch);
  }
  leaf.computeVertexNormals();
  return leaf;
}

const leaves = [0x1ca558, 0x65c33b, 0x269741, 0x84ca39].map(color =>
  new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
const bark = [material(0x90502d), material(0xb96c37)];
const coconut = material(0x7e411d);

function palm(scene, x, z, lean, height, spread) {
  const base = group(scene, x, beach, z);
  shadow(base, 0, 0.006, 0, 1.6, 0.9, 0.44, 0xa56528);
  const tree = group(base);
  const trunk = t => new THREE.Vector3(lean * (1.96 * t - 0.96 * t ** 2), height * t, 0);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 12; i++) {
    const a = trunk(i / 12), b = trunk((i + 1) / 12);
    const radius = (0.26 - i * 0.011) * spread;
    const ring = new THREE.CylinderGeometry(radius * 0.82, radius * 1.08, a.distanceTo(b) + 0.09, 11);
    const piece = mesh(tree, ring, bark[i % 2]);
    piece.position.lerpVectors(a, b, 0.5);
    piece.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
  }
  const crown = group(tree, lean, height, 0);
  crown.scale.setScalar(spread);
  for (let i = 0; i < 11; i++) {
    const high = i > 6;
    const length = (high ? 2.15 : 2.72) + 0.25 * sin(i * 4);
    const blade = frond(length, high ? 0.42 : 0.55, high ? 3.95 : 2.95, 3.7 + 0.39 * sin(i * 4.1));
    mesh(crown, blade, leaves[i % 4]).rotation.y = high ? i * PI / 2 + 0.74 : i * 2 * PI / 7 - 0.13;
  }
  const nuts = [[-0.26, -0.14], [0.23, -0.16], [0, -0.45]].map(([cx, cy]) => {
    const nut = oval(crown, coconut, cx, cy, 0.22, 0.26, 0.3, 0.25);
    return { nut, rest: nut.position.clone(), start: new THREE.Vector3() };
  });
  let sway = 1, drop = 2.3;
  return {
    hit(raycaster) {
      const hit = raycaster.intersectObject(tree, true)[0];
      return hit?.distance;
    },
    activate() {
      sway = 0;
      if (drop >= 2.3) drop = 0;
    },
    update(dt) {
      if (sway < 1) {
        sway = Math.min(1, sway + dt);
        const wave = sin(26 * sway) * (1 - sway) ** 1.5;
        tree.rotation.z = 0.085 * wave;
        crown.rotation.z = 0.22 * wave;
        crown.rotation.y = 0.17 * sin(19 * sway) * (1 - sway);
      }
      if (drop >= 2.3) return;
      drop = Math.min(2.3, drop + dt);
      nuts.forEach(({ nut, rest, start }, i) => {
        const t = drop - 0.09 - i * 0.12;
        if (t < 0) return;
        if (t >= 1.62) {
          if (nut.parent !== crown) {
            crown.add(nut);
            nut.position.copy(rest);
            nut.rotation.set(0, 0, 0);
          }
          nut.scale.set(0.26, 0.3, 0.25).multiplyScalar(THREE.MathUtils.smoothstep(t, 1.62, 1.95));
          return;
        }
        // Detach from the moving fronds at release, then bounce on the beach.
        if (nut.parent === crown) {
          base.attach(nut);
          start.copy(nut.position);
        }
        const radius = 0.26 * spread;
        const fall = Math.sqrt((start.y - radius) / 11);
        const bounce = t - fall;
        const landingX = Math.sign(x) * (11.6 + 0.42 * (i - 1)) - x;
        nut.position.set(THREE.MathUtils.lerp(start.x, landingX, Math.min(t / (fall + 0.14), 1)),
          t < fall ? start.y - 11 * t * t : radius + Math.max(0, 11 * bounce * (0.42 - bounce)),
          start.z + (0.25 + i * 0.39) * t);
        nut.rotation.z = Math.sign(x) * t * 7;
        nut.scale.set(0.26, 0.3, 0.25).multiplyScalar(spread * (1 - THREE.MathUtils.smoothstep(t, 1.38, 1.62)));
      });
    }
  };
}

export function outside(scene, camera, land) {
  const ambient = new THREE.HemisphereLight(0xf5fcff, 0xa5c4ff, 1.7);
  const key = new THREE.DirectionalLight(0xfff6e0, 2.05);
  key.position.set(-4, 9, 5);
  const fill = new THREE.DirectionalLight(0xd1e9ff, 1.1);
  fill.position.set(5, 4, 2);
  scene.add(ambient, key, fill);
  const setSky = sky(scene);
  const setOcean = ocean(scene);
  const shore = island(land);
  const { disk, setNight } = nightSky(scene, camera);
  setNight(0);
  const palms = [
    palm(land, -10.91, -2.26, 2.21, 7.47, 1.08),
    palm(land, -11.06, 0.76, -0.99, 5.66, 0.82),
    palm(land, 11.18, -3.32, -0.48, 7.23, 1.06)
  ];
  const tints = [
    [ambient.color, 0x677aca], [ambient.groundColor, 0x354587],
    [key.color, 0x8898dc], [fill.color, 0x42488b], [shore.color, 0x797ec2]
  ].map(([color, night]) => ({ color, day: color.clone(), night: new THREE.Color(night) }));
  let target = 0, progress = 0;
  const daylight = {
    night: 0,
    hit(raycaster, padding) {
      return raycaster.ray.distanceToPoint(disk.position) <= Math.max(1.02, padding);
    },
    activate() { target = 1 - target; },
    update(dt) {
      if (progress === target) return;
      progress = THREE.MathUtils.clamp(progress + (target ? dt : -dt), 0, 1);
      const t = THREE.MathUtils.smoothstep(progress, 0, 1);
      this.night = t;
      setNight(t);
      setSky(t);
      setOcean(t);
      for (const { color, day, night } of tints) color.lerpColors(day, night, t);
    }
  };
  return { palms, daylight };
}
