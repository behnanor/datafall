import { Kit, THREE, box, cyl } from './kit';

/** Pictures without a colour of their own: the game tints the body and the lights (loot boxes, machine casings). */
export const PROPS: Record<string, (k: Kit) => void> = {
  crate: k => {
    const o = { color: '#ffffff', lit: 0.62, fill: '#8f98ad', metal: 0.2 };
    k.solid(box(1.5, 0.92, 1.15), { ...o, at: [0, -0.32, 0] });
    k.solid(box(1.62, 0.36, 1.27), { ...o, at: [0, 0.38, 0] });
    k.solid(box(1.2, 0.12, 0.86), { ...o, at: [0, 0.62, 0] });
    for (const x of [-0.7, 0.7]) for (const z of [-0.54, 0.54]) k.solid(box(0.24, 1.0, 0.24), { ...o, at: [x, -0.32, z] });
    k.light(box(1.51, 0.07, 1.16), { at: [0, 0.165, 0], color: '#ffffff' });
    k.solid(cyl(0.26, 0.26, 0.12, 6), { ...o, at: [0, 0.1, 0.66], rot: [Math.PI / 2, 0, 0] });
    k.light(cyl(0.15, 0.15, 0.06, 6), { at: [0, 0.1, 0.73], rot: [Math.PI / 2, 0, 0], color: '#ffffff' });
    k.light(new THREE.OctahedronGeometry(0.17), { at: [0, 0.8, 0], color: '#ffffff' });
    for (const x of [-0.35, 0.35]) k.light(box(0.06, 0.5, 0.04), { at: [x, -0.42, 0.59], color: '#ffffff' });
  },
  casing: k => {
    const o = { color: '#ffffff', fill: '#8f98ad', metal: 0.2 };
    k.solid(box(1.1, 0.16, 1.1), { ...o, at: [0, -0.92, 0] });
    for (let i = 0; i < 3; i++) {
      k.solid(box(0.92, 0.46, 0.92), { ...o, at: [0, -0.58 + i * 0.56, 0] });
      k.light(box(0.93, 0.05, 0.93), { at: [0, -0.3 + i * 0.56, 0], color: '#ffffff' });
      for (let j = 0; j < 3; j++) k.light(box(0.14, 0.1, 0.03), { at: [-0.24 + j * 0.24, -0.58 + i * 0.56, 0.47], color: '#ffffff' });
      k.light(box(0.03, 0.06, 0.6), { at: [0.47, -0.58 + i * 0.56, 0], color: '#ffffff' });
    }
    k.solid(box(0.6, 0.14, 0.6), { ...o, at: [0, 0.88, 0] });
  },
};
