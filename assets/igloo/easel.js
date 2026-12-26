import * as THREE from './vendor/three.module.min.js';
import { block, group, material, mesh, outline, oval, shadow } from './geometry.js';
import { paintEditor } from './paint.js';

export function createEasel(room) {
  const stand = group(room, -2.28, 0, 5.94);
  stand.rotation.y = -0.17;
  const wood = material(0xc06a2c);
  const edge = material(0xffb644);
  const ink = 0x703016;

  shadow(stand, 0, 0.018, 0, 1.45, 0.75, 0.47, ink);
  const rear = block(stand, wood, 0, 1.02, -0.35, 0.17, 2.18, 0.16, 0.03);
  rear.rotation.x = 0.34;
  const rack = group(stand, 0, 0, 0.31);
  rack.rotation.x = -0.17;
  for (const side of [-1, 1]) {
    const leg = block(rack, wood, side * 0.46, 1.04, 0, 0.16, 2.17, 0.13, 0.025);
    leg.rotation.z = side * 0.28;
    outline(leg, ink, 0.018);
  }
  outline(block(rack, wood, 0, 1.63, 0, 0.18, 1.9, 0.17, 0.03), ink, 0.02);
  outline(block(rack, edge, 0, 0.7, 0.18, 2.22, 0.14, 0.53, 0.035), ink, 0.02);
  outline(block(rack, material(0xffefd2), 0, 1.51, 0.14, 1.98, 1.5, 0.13, 0.035), ink, 0.017);
  const paper = document.querySelector('#painting');
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  mesh(rack, new THREE.PlaneGeometry(1.92, 1.44), new THREE.MeshBasicMaterial({ map }), 0, 1.51, 0.21);
  outline(block(rack, edge, 0, 2.29, 0.16, 0.46, 0.13, 0.27, 0.025), ink, 0.018);
  oval(rack, material(0x754128), 0, 2.29, 0.31, 0.046, 0.046, 0.024);

  // Paint pots and brushes sit on the ledge in front of the canvas.
  for (const [i, color] of [0xf93642, 0xffd227, 0x1781ed].entries()) {
    const x = i * 0.24 - 0.86;
    mesh(rack, new THREE.CylinderGeometry(0.103, 0.086, 0.18, 14), material(color), x, 0.86, 0.33);
    mesh(rack, new THREE.TorusGeometry(0.103, 0.016, 6, 16), edge, x, 0.95, 0.33).rotation.x = Math.PI / 2;
  }
  const cup = material(0x369782);
  for (const side of [-1, 1]) {
    const brush = group(rack, 0.83, 0.87, 0.33);
    brush.rotation.z = side * 0.33;
    block(brush, wood, 0, 0.21, 0, 0.045, 0.46, 0.045, 0.01);
    oval(brush, material(side < 0 ? 0xd8413a : 0x405490), 0, 0.47, 0, 0.052, 0.097, 0.052);
  }
  mesh(rack, new THREE.CylinderGeometry(0.14, 0.11, 0.26, 16), cup, 0.83, 0.9, 0.33);

  const center = rack.localToWorld(new THREE.Vector3(0, 1.45, 0.21));
  const editor = paintEditor(paper, () => { map.needsUpdate = true; });
  return {
    ...editor,
    position: stand.position,
    hit(raycaster, padding) {
      return raycaster.ray.distanceToPoint(center) <= padding ||
        raycaster.intersectObject(stand, true).some(hit => !hit.object.material.transparent);
    }
  };
}
