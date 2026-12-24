// The three shop ships that fly over the room.
import { Kit, C, THREE, box, cyl, ball, ring, cone, extrude } from './kit';

export const SHIPS: Record<string, (k: Kit) => void> = {
  // A forge platform that carries the relic crystal
  relic: k => {
    const hull = [[0.5, -0.5], [1.5, -0.32], [2.15, 0.02], [1.9, 0.2], [0.9, 0.26], [0, 0.26]].map(p => new THREE.Vector2(...(p as [number, number])));
    k.solid(new THREE.LatheGeometry(hull, 8), { color: C.red, lit: 0.2, edge: C.red, metal: 0.6 });
    k.light(ring(2.12, 0.05, 8), { at: [0, 0.06, 0], rot: [Math.PI / 2, 0, Math.PI / 8 * 0], color: '#fca5a5' });
    k.light(ring(1.55, 0.03, 48), { at: [0, 0.27, 0], rot: [Math.PI / 2, 0, 0], color: C.cyan });
    k.solid(cyl(0.62, 0.95, 0.34, 8), { at: [0, 0.42, 0], color: C.red, lit: 0.3 });
    k.light(cyl(0.5, 0.5, 0.05, 32), { at: [0, 0.62, 0], color: C.cyan });
    k.solid(new THREE.OctahedronGeometry(0.52).scale(1, 1.55, 1), { at: [0, 1.5, 0], color: C.cyan, lit: 0.72, width: 1.2 });
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a), z = Math.sin(a);
      k.solid(box(0.2, 0.9, 0.2), { at: [x * 1.25, 0.66, z * 1.25], rot: [z * -0.25, 0, x * 0.25], color: C.red, lit: 0.35 });
      k.light(ball(0.1), { at: [x * 1.36, 1.14, z * 1.36], color: C.cyan });
    }
    k.solid(cone(0.62, 0.6, 8), { at: [0, -0.8, 0], rot: [Math.PI, 0, 0], color: C.red, lit: 0.2 });
    k.light(cone(0.3, 1.0, 20), { at: [0, -1.35, 0], rot: [Math.PI, 0, 0], color: C.cyan, opacity: 0.55 });
  },
  // A smuggler: sharp, fast, a bit crooked
  market: k => {
    const nose = extrude([[2.7, 0.05], [1.1, 0.5], [-1.5, 0.56], [-1.9, 0.1], [-1.5, -0.42], [0.9, -0.36]], 0.85, 0.05);
    k.solid(nose, { color: C.magenta, lit: 0.2, angle: 35, metal: 0.6 });
    k.solid(extrude([[1.35, 0.5], [0.55, 0.98], [-0.35, 0.98], [-0.7, 0.55]], 0.52, 0.03), { color: C.cyan, lit: 0.62, angle: 35 });
    for (const s of [-1, 1]) {
      const wing = new THREE.ExtrudeGeometry(new THREE.Shape([[0.9, 0], [-0.9, 0], [-1.9, 1.75], [-1.15, 1.75]].map(p => new THREE.Vector2(...(p as [number, number])))), { depth: 0.13, bevelEnabled: false });
      k.solid(wing, { at: [0, s > 0 ? 0.02 : 0.15, s * 0.42], rot: [s * (Math.PI / 2 - 0.16), 0, 0], color: C.magenta, lit: 0.26 });
      k.solid(cyl(0.27, 0.34, 1.35, 12), { at: [-1.35, -0.02, s * 0.92], rot: [0, 0, Math.PI / 2], color: C.magenta, lit: 0.26 });
      k.light(cyl(0.24, 0.24, 0.05, 24), { at: [-2.06, -0.02, s * 0.92], rot: [0, 0, Math.PI / 2], color: '#a5f3fc' });
      k.light(cone(0.2, 1.1, 18), { at: [-2.6, -0.02, s * 0.92], rot: [0, 0, Math.PI / 2], color: C.cyan, opacity: 0.55 });
      k.light(box(1.5, 0.05, 0.05), { at: [0.4, 0.12, s * 0.5], color: C.cyan });
    }
    k.solid(extrude([[-1.0, 0.5], [-1.75, 1.45], [-2.05, 1.45], [-1.7, 0.5]], 0.1), { color: C.magenta, lit: 0.4 });
    k.solid(box(0.95, 0.42, 0.6), { at: [-0.25, -0.62, 0], color: C.amber, lit: 0.36 });
    k.light(box(0.2, 0.2, 0.63), { at: [-0.25, -0.62, 0], color: C.amber });
  },
  // A research station with rotating rings
  paragon: k => {
    k.solid(cyl(1.95, 2.15, 0.26, 48), { color: C.violet, lit: 0.26, metal: 0.6 });
    k.light(ring(2.16, 0.045, 80), { rot: [Math.PI / 2, 0, 0], color: C.magenta });
    k.light(ring(1.5, 0.03, 64), { at: [0, 0.15, 0], rot: [Math.PI / 2, 0, 0], color: C.amber });
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      k.light(box(0.16, 0.08, 0.05), { at: [Math.cos(a) * 2.07, 0, Math.sin(a) * 2.07], rot: [0, -a + Math.PI / 2, 0], color: '#fde68a' });
    }
    k.solid(cyl(0.7, 1.15, 0.42, 8), { at: [0, 0.34, 0], color: C.violet, lit: 0.4 });
    k.solid(ball(0.68, 26), { at: [0, 0.72, 0], color: C.amber, lit: 0.55, edge: null });
    k.light(ring(0.7, 0.03, 48), { at: [0, 0.74, 0], rot: [Math.PI / 2, 0, 0], color: '#fff3c4' });
    k.light(ring(1.12, 0.035, 64), { at: [0, 0.85, 0], rot: [1.05, 0.35, 0], color: C.amber });
    k.solid(cyl(0.05, 0.05, 1.1, 8), { at: [0, 1.75, 0], color: C.violet, lit: 0.6 });
    k.light(ball(0.12), { at: [0, 2.35, 0], color: C.amber });
    k.solid(cone(0.85, 0.75, 8), { at: [0, -0.5, 0], rot: [Math.PI, 0, 0], color: C.violet, lit: 0.26 });
    k.light(ball(0.17), { at: [0, -0.92, 0], color: C.magenta });
  },
};
