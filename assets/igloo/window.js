import * as THREE from './vendor/three.module.min.js';
import { block, group, material, mesh, oval } from './geometry.js';
import { gradient } from './outside.js';

function yacht(scene) {
  const boat = group(scene, -1.05, 0, -42);
  boat.rotation.y = 0.24;
  const hull = material(0xf6fcff);
  const glass = material(0x113a5a);
  function deck(surface, depth, points) {
    const profile = new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
    const geometry = new THREE.ExtrudeGeometry(profile, {
      depth, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2
    });
    mesh(boat, geometry, surface, 0, 0, -depth / 2);
  }
  deck(hull, 1.74, [[-4.4, -0.15], [3.36, -0.15], [4.8, 1.13], [1.1, 0.9], [-4.64, 0.7]]);
  deck(glass, 1.78, [[-4.4, 0.04], [3.28, 0.04], [3.57, 0.3], [-4.4, 0.21]]);
  deck(hull, 1.47, [[-3.84, 0.69], [3.38, 0.82], [1.58, 1.87], [-2.97, 1.87]]);
  deck(glass, 1.5, [[-3.16, 1.1], [2.69, 1.16], [1.7, 1.68], [-2.82, 1.59]]);
  deck(hull, 1.12, [[-2.73, 1.85], [1.44, 1.85], [0.38, 2.48], [-2.1, 2.48]]);
  deck(glass, 1.14, [[-1.84, 1.94], [1.05, 1.94], [0.36, 2.32], [-1.63, 2.32]]);
  block(boat, hull, -0.91, 2.51, 0, 3.7, 0.13, 1.3);
  block(boat, glass, -0.93, 3, 0, 0.1, 1.4, 0.1, 0.03).rotation.z = 0.19;
  oval(boat, hull, -1.68, 2.81, 0, 0.3, 0.33, 0.3);
  for (let i = 0; i < 4; i++) oval(boat, glass, 0.63 + i * 0.57, 0.6, 0.88, 0.17, 0.09, 0.04);

  const foam = new THREE.MeshBasicMaterial({ color: 0xc9ffff });
  oval(boat, foam, -5.7, 0.02, 0, 7.5, 0.02, 1.42);
  for (const side of [-1, 1]) {
    oval(boat, foam, -6.1, 0.02, side * 2.2, 8.8, 0.04, 0.31).rotation.y = side * 0.21;
  }
}

function seascape() {
  const scene = new THREE.Scene();
  const light = new THREE.DirectionalLight(0xfff8e6, 2.25);
  light.position.set(-6, 8, 5);
  scene.add(light, new THREE.HemisphereLight(0xffffff, 0x93c8e9, 1.86));
  const unlit = new THREE.MeshBasicMaterial({ vertexColors: true });
  const sky = new THREE.PlaneGeometry(160, 100, 1, 40);
  sky.translate(0, 49, -160);
  gradient(sky, [[0, 0xe2faff], [15, 0x8fddff], [35, 0x3aaff4]], (p, i) => p.getY(i));
  mesh(scene, sky, unlit);
  const sea = new THREE.PlaneGeometry(160, 160, 1, 90).rotateX(-Math.PI / 2);
  sea.translate(0, 0, -80);
  gradient(sea, [[-150, 0x70c3e7], [-65, 0x047ebd], [-35, 0x039ec6], [-18, 0x28d9d0],
    [-8, 0x91f1d9]], (p, i) => p.getZ(i));
  mesh(scene, sea, unlit);

  // Distant headlands, clouds and glints spaced in world coordinates recede
  // naturally towards the horizon as seen through the opening.
  const hills = new THREE.MeshBasicMaterial({ color: 0x529db0 });
  const clouds = new THREE.MeshBasicMaterial({ color: 0xf3fcff });
  for (const side of [-1, 1]) {
    oval(scene, hills, 29 * side, -0.65, -122, 19, 3.7, 6);
    oval(scene, hills, 18 * side, -0.34, -129, 12, 1.76, 4);
    oval(scene, clouds, 20 * side, 6, -142, 12, 1.4, 1);
    oval(scene, clouds, 22 * side, 7, -142, 6, 2.65, 1);
  }
  const shimmer = new THREE.MeshBasicMaterial({ color: 0xb8ffff, transparent: true, opacity: 0.57 });
  const fleck = new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2);
  for (let i = 0; i < 290; i++) {
    const distance = 10 + (i * 23.37 % 55);
    const x = distance * ((i * 0.618 % 1) - 0.5) * 0.62;
    mesh(scene, fleck, shimmer, x, 0.016, -distance).scale.set(0.13 + i % 7 * 0.075, 1, 0.065);
  }
  yacht(scene);
  const camera = new THREE.PerspectiveCamera(31, 5 / 6, 1, 200);
  camera.position.set(0, 6, 0);
  camera.lookAt(0, 1.95, -42);
  return { scene, camera };
}

const flat = color => new THREE.MeshBasicMaterial({ color });

function backdrop(stops) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 6, -6, 0.1, 40);
  camera.position.z = 16;
  const sky = gradient(new THREE.PlaneGeometry(10, 12, 1, 80), stops, (p, i) => p.getY(i));
  mesh(scene, sky, new THREE.MeshBasicMaterial({ vertexColors: true }), 0, 0, -10);
  return { scene, camera };
}

function blizzard() {
  const { scene, camera } = backdrop([[-3, 0xf5ffff], [0, 0xb0d2e9], [4, 0x486598]]);
  const light = new THREE.DirectionalLight(0xdbeeff, 1.8);
  light.position.set(-6, 7, 3);
  scene.add(light, new THREE.HemisphereLight(0xffffff, 0x93b4e5, 2));
  const snow = material(0xf0fcff);
  const ice = material(0x96bcdd);
  const fir = material(0x154366);
  const drift = flat(0xceebff);
  const cone = new THREE.ConeGeometry(1, 1, 8);
  for (const [x, h] of [[-4, 5], [-1.6, 6.2], [0.7, 4.5], [3.5, 6.8]]) {
    mesh(scene, cone, ice, x, h / 2 - 3, -6).scale.set(3, h, 1);
    mesh(scene, cone, snow, x, h * 0.81 - 3, -5.93).scale.set(1.14, h * 0.38, 0.4);
  }
  oval(scene, snow, -2, -3.4, -2, 9, 2.4, 1);
  for (const [x, y, size] of [[-3.1, -2.1, 1.1], [-0.8, -1.5, 0.55], [1.1, -2, 0.8], [2.8, -3, 1.3]]) {
    const tree = group(scene, x, y, 0);
    tree.scale.setScalar(size);
    for (let i = 0; i < 3; i++) {
      const r = 1.3 - i * 0.28;
      mesh(tree, cone, fir, 0, 1 + i, 0).scale.set(r, 2.1, r);
      mesh(tree, cone, snow, 0, 1.43 + i, 0).scale.set(r * 0.8, 1.52, r * 0.8);
    }
  }
  oval(scene, drift, 1, -5.1, 2, 10, 2.7, 1);
  oval(scene, snow, -3, -5.5, 3, 7, 2.3, 0.5);
  const flakes = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 8), flat(0xffffff), 230);
  const flake = new THREE.Object3D();
  scene.add(flakes);
  function update(time) {
    const wind = 6 * time + 0.45 * Math.sin(time * 4);
    for (let i = 0; i < flakes.count; i++) {
      const size = 0.04 + 0.025 * (i % 4);
      const speed = 0.7 + size * 6;
      flake.position.set(6 - (i * 7.41 + wind * speed) % 12, 7 - (i * 5.27 + time * speed * 4) % 14, 4);
      flake.rotation.z = 0.55;
      flake.scale.set(size * (i % 3 ? 1.1 : 3.8), size * 0.72, 1);
      flake.updateMatrix();
      flakes.setMatrixAt(i, flake.matrix);
    }
    flakes.instanceMatrix.needsUpdate = true;
  }
  return { scene, camera, update };
}

function space() {
  const { scene, camera } = backdrop([[-5, 0x122256], [-1, 0x532379], [3, 0x090e36]]);
  // Without a horizon, compensate fully for the pane's slope to keep planets round.
  scene.matrixAutoUpdate = false;
  scene.matrix.makeShear(0.28, 0, 0, 0, 0, 0);
  scene.matrixWorldNeedsUpdate = true;
  const star = flat(0xfffbdb);
  const disk = new THREE.CircleGeometry(1, 8);
  for (let i = 0; i < 130; i++) {
    const x = (i * 3.71 % 10) - 5, y = (i * i * 0.383 % 12) - 6;
    mesh(scene, disk, star, x, y, -6).scale.setScalar(i % 9 ? 0.055 : 0.11);
  }
  const sun = new THREE.DirectionalLight(0xfff3d7, 2.6);
  sun.position.set(-5, 6, 3);
  scene.add(sun, new THREE.HemisphereLight(0xe0eaff, 0x9b7bff, 1.3));
  const saturn = group(scene, -0.35, 0.1, 0);
  saturn.rotation.z = 0.41;
  saturn.rotateX(0.28);
  const bands = gradient(new THREE.SphereGeometry(1.69, 40, 48), [
    [-1.5, 0xe47942], [-0.7, 0xffce79], [-0.5, 0xda6c3d], [0, 0xffdd89],
    [0.6, 0xffad54], [0.8, 0xffe7a0], [1.2, 0xf49a56]
  ], (p, i) => p.getY(i));
  mesh(saturn, bands, new THREE.MeshLambertMaterial({ vertexColors: true }));
  for (const [inner, outer, color] of [[2, 2.66, 0xffdfab], [2.8, 3, 0xff9e6a]]) {
    mesh(saturn, new THREE.RingGeometry(inner, outer, 64), flat(color)).rotation.x = -Math.PI / 2;
  }
  oval(scene, material(0x13caff), 1.72, -2.32, 0, 0.91, 0.91, 0.91);
  oval(scene, material(0xff4f36), -1.99, 2.31, 0, 0.59, 0.59, 0.59);
  return { scene, camera };
}

function newYork() {
  const { scene, camera } = backdrop([[-5, 0x231f58], [-2.4, 0x6464ac], [-2.35, 0xffcf75],
    [0.5, 0xff966e], [2, 0xc25594], [4.6, 0x363277]]);
  const gold = flat(0xffe18b);
  const lit = flat(0xfff7c0);
  oval(scene, lit, 1.58, 0.95, -8, 1.14, 1.14, 1.14);
  const box = new THREE.BoxGeometry();
  const rect = (surface, x, y, z, w, h) => mesh(scene, box, surface, x, y, z).scale.set(w, h, 0.2);
  const distant = flat(0x80518a), mid = flat(0x41366c), front = flat(0x171d45);
  for (let i = 0; i < 20; i++) {
    const h = 1.45 + (i * 1.31 % 1.8);
    rect(distant, i * 0.54 - 5, -2.35 + h / 2, -6, 0.57, h);
  }
  function tower(x, w, top, z, color) {
    rect(color, x, (top - 2.35) / 2, z, w, top + 2.35);
    for (let i = 0; i < 3; i++) {
      for (let y = top - 0.25; y > -2.3; y -= 0.36) {
        if (Math.sin(i * 7 + y * 19 + x) > -0.4) rect(gold, x + (i - 1) * w * 0.28, y, z + 0.14, 0.105, 0.17);
      }
    }
  }
  // Empire State Building's setbacks, illuminated crown and antenna.
  tower(-0.85, 1.45, 1.06, -3, front);
  rect(front, -0.85, 1.32, -3, 1.02, 0.56);
  rect(gold, -0.85, 1.75, -3, 0.73, 0.35);
  rect(lit, -0.85, 2.14, -3, 0.34, 0.5);
  rect(lit, -0.85, 2.76, -3, 0.1, 0.82);
  tower(2.26, 0.92, 0.86, -2, mid);
  mesh(scene, new THREE.ConeGeometry(0.46, 1.13, 8), gold, 2.26, 1.42, -2);
  rect(mid, 2.26, 2.1, -2, 0.09, 0.66);
  for (const [x, w, h] of [[-4.6, 1.5, 0.8], [-3.1, 1, 0.16], [-2.1, 1.1, -0.6],
    [0.31, 1.14, 0.22], [1.54, 1.38, -0.6], [3.46, 1.12, 0.12], [4.59, 1.2, 1.15]]) {
    tower(x, w, h, 0, x < 0 ? mid : front);
  }
  for (let i = 0; i < 38; i++) {
    rect(i % 3 ? gold : lit, (i * 3.73 % 10) - 5, -2.52 - (i * 1.34 % 1.9), 1, 0.18 + i % 5 * 0.1, 0.06);
  }
  return { scene, camera };
}

function curtains(frame) {
  const velvet = material(0xf45b39);
  velvet.emissive.setHex(0x751d0c);
  velvet.side = THREE.DoubleSide;
  const gold = material(0xffc333);
  const panels = [-1, 1].map(side => {
    const fabric = new THREE.PlaneGeometry(1, 1, 40, 24);
    mesh(frame, fabric, velvet);
    const tie = block(frame, gold, side * 0.98 + 0.14, -0.24, 0.35, 0.3, 0.14, 0.16, 0.052);
    return { side, fabric, tie };
  });
  return closed => {
    for (const { side, fabric, tie } of panels) {
      tie.scale.setScalar(1 - THREE.MathUtils.smoothstep(closed, 0, 0.4));
      const { position, uv } = fabric.attributes;
      for (let i = 0; i < position.count; i++) {
        const u = uv.getX(i) - 0.5, t = 1 - uv.getY(i);
        const gathered = 0.19 + 0.53 * (Math.abs(t - 0.68) / 0.68) ** 0.85;
        const width = THREE.MathUtils.lerp(gathered, 1.28, closed);
        const folds = Math.cos(6 * Math.PI * u);
        // The panels sit in front of the glass, so offset their seam towards the viewer.
        const center = THREE.MathUtils.lerp(1.05 - gathered * 0.35, 0.62, closed);
        position.setXYZ(i, 0.14 + side * center + u * width,
          1.04 - (1.9 + 0.13 * closed) * t + 0.03 * folds * t,
          0.24 + 0.05 * folds * width + 0.05 * Math.sin(Math.PI * t));
      }
      position.needsUpdate = true;
      fabric.computeVertexNormals();
      fabric.computeBoundingSphere();
    }
  };
}

export function windowView(frame, renderer) {
  const pane = new THREE.PlaneGeometry(2.4, 2.04);
  const { position, uv } = pane.attributes;
  // Let the horizon recede with the sill, correcting part of the frame's
  // foreshortening so the distant view has a shallower slope than the trim.
  for (let i = 0; i < position.count; i++) {
    uv.setY(i, 0.5 + (position.getY(i) - 0.15 * position.getX(i)) / 2.4);
  }
  const target = new THREE.WebGLRenderTarget(320, 384, { samples: 2 });
  const glass = new THREE.MeshBasicMaterial({ map: target.texture });
  const moonlight = new THREE.Color(0x6080ce);
  mesh(frame, pane, glass, 0, 0, 0.075);
  const center = frame.localToWorld(new THREE.Vector3());
  const draw = curtains(frame);
  const views = [seascape, blizzard, space, newYork];
  const scenes = [];
  let index = 0, elapsed = 0, changing = false;
  const close = 0.42, open = 0.6, duration = 1.1;

  function render(time) {
    const view = scenes[index] ??= views[index]();
    view.update?.(time);
    renderer.setRenderTarget(target);
    renderer.render(view.scene, view.camera);
    renderer.setRenderTarget(null);
  }
  draw(0);
  render(0);
  return {
    hit(raycaster, padding) {
      return raycaster.intersectObject(frame, true).length > 0 ||
        (padding > 0 && raycaster.ray.distanceToPoint(center) <= padding);
    },
    activate() {
      if (changing) return;
      changing = true;
      elapsed = 0;
    },
    update(dt, time, night) {
      let refresh = false;
      if (changing) {
        const previous = elapsed;
        elapsed += dt;
        if (previous < close && elapsed >= close) {
          index = (index + 1) % views.length;
          refresh = true;
        }
        draw(THREE.MathUtils.smoothstep(elapsed, 0, close) - THREE.MathUtils.smoothstep(elapsed, open, duration));
        changing = elapsed < duration;
      }
      glass.color.setHex(0xffffff).lerp(moonlight, index === 0 ? night : 0);
      if (refresh || scenes[index].update) render(time);
    }
  };
}
