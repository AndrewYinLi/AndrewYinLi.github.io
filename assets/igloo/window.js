import * as THREE from './vendor/three.module.min.js';
import { block, group, material, mesh, oval } from './geometry.js';
import { gradient } from './outside.js';

function yacht(scene) {
  const boat = group(scene, -2.25, 0, -42);
  boat.rotation.y = -0.29;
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
  return scene;
}

export function windowView(frame, camera, renderer) {
  // Map the pane in camera space. Its frame is angled, but the sea stays level.
  const pane = new THREE.PlaneGeometry(2.4, 2.04);
  const { position, uv } = pane.attributes;
  camera.updateMatrixWorld();
  frame.updateWorldMatrix(true, false);
  const transform = new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse, frame.matrixWorld);
  const corners = Array.from({ length: position.count }, (_, i) =>
    new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(transform));
  const box = new THREE.Box3().setFromPoints(corners);
  const size = box.getSize(new THREE.Vector3());
  corners.forEach((p, i) => uv.setXY(i, (p.x - box.min.x) / size.x, (p.y - box.min.y) / size.y));

  // Both cameras are fixed. Render the perspective view just once.
  const aspect = size.x / size.y;
  const view = new THREE.PerspectiveCamera(42, aspect, 1, 200);
  view.position.set(0, 7, 0);
  view.lookAt(0, 0, -42);
  const target = new THREE.WebGLRenderTarget(Math.round(576 * aspect), 576, { samples: 2 });
  const scene = seascape();
  renderer.setRenderTarget(target);
  renderer.render(scene, view);
  renderer.setRenderTarget(null);
  const resources = new Set();
  scene.traverse(object => {
    if (object.isMesh) resources.add(object.geometry).add(object.material);
  });
  resources.forEach(resource => resource.dispose());
  mesh(frame, pane, new THREE.MeshBasicMaterial({ map: target.texture }), 0, 0, 0.075);
}
