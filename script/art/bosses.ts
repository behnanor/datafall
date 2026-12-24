import { Kit, C, THREE, box, cyl, ball, ring, cone, extrude } from './kit';

// The guardians of the boss fight: armoured plates in the shape of the boss, a glowing face and drifting shards.
const SHAPES: Record<string, string> = {
  hexagon: '50,15 85,32.5 85,67.5 50,85 15,67.5 15,32.5',
  diamond: '50,8 92,50 50,92 8,50',
  octagon: '35,12 65,12 88,35 88,65 65,88 35,88 12,65 12,35',
  triangle: '50,6 94,88 6,88',
  star: '50,6 62,36 94,38 69,58 78,90 50,72 22,90 31,58 6,38 38,36',
  square: '16,16 84,16 84,84 16,84',
};
const outline = (shape: string, scale: number) =>
  SHAPES[shape].split(' ').map(p => { const [x, y] = p.split(',').map(Number); return [(x - 50) / 42 * scale, (50 - y) / 42 * scale] as [number, number]; });

function guardian(k: Kit, shape: string, color: string, tier: number) {
  const pale = '#' + new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.45).getHexString();
  const faceY = shape === 'triangle' ? -0.3 : 0;
  k.solid(extrude(outline(shape, 1), 0.34, 0.04), { color, lit: 0.26, angle: 40, width: 1.3 });
  k.light(extrude(outline(shape, 0.84), 0.04), { at: [0, 0, 0.2], color, opacity: 0.5 });
  k.solid(extrude(outline(shape, 0.76), 0.3, 0.04), { at: [0, 0, 0.26], color, edge: pale, lit: 0.46, angle: 40 });
  k.solid(box(0.86, 0.5, 0.3, 0.05), { at: [0, faceY, 0.5], color, fill: '#0a0f20', edge: pale, angle: 30 });
  for (const s of [-1, 1]) {
    k.light(extrude([[0, -0.06], [0.28, 0.0], [0.28, 0.13], [0, 0.05]].map(([x, y]) => [x * s, y] as [number, number]), 0.05), { at: [s * 0.08, faceY + 0.04, 0.67], color: '#ffffff' });
    k.solid(box(0.2, 0.62, 0.42), { at: [s * 1.12, -0.05, 0.05], color, lit: 0.36 });
    k.light(box(0.04, 0.4, 0.3), { at: [s * 1.24, -0.05, 0.05], color: pale });
    k.solid(new THREE.OctahedronGeometry(0.13), { at: [s * 1.3, 0.72, 0.1], color, lit: 0.8 });
    k.solid(new THREE.OctahedronGeometry(0.1), { at: [s * 1.12, -0.86, 0.2], color, lit: 0.8 });
  }
  for (let i = 0; i < 4; i++) k.light(box(0.07, 0.07, 0.04), { at: [-0.165 + i * 0.11, faceY - 0.14, 0.67], color: pale });
  // Every tier adds a pair of horns.
  for (let i = 0; i < Math.min(3, tier); i++) for (const s of [-1, 1])
    k.solid(cone(0.1, 0.5 - i * 0.08, 5), { at: [s * (0.3 + i * 0.3), 1.0 - i * 0.2, 0], rot: [0, 0, -s * (0.25 + i * 0.35)], color, edge: pale, lit: 0.6 });
}

/** The last fight: the Core itself. */
function core(k: Kit, color: string) {
  const pale = '#ffedd5';
  k.solid(new THREE.IcosahedronGeometry(0.62, 1), { color, edge: pale, lit: 0.55, angle: 5 });
  k.light(ball(0.3), { at: [0, 0, 0.42], color: '#ffffff' });
  k.light(ring(0.42, 0.04), { at: [0, 0, 0.48], color: pale });
  k.solid(new THREE.TorusGeometry(1.02, 0.1, 4, 8), { rot: [Math.PI / 2.3, 0.25, 0], color, lit: 0.4 });
  k.solid(new THREE.TorusGeometry(1.26, 0.06, 4, 10), { rot: [Math.PI / 1.8, -0.5, 0.3], color: C.magenta, lit: 0.5 });
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * Math.PI * 2;
    k.solid(cone(0.13, 0.5, 4), { at: [Math.cos(t) * 0.92, Math.sin(t) * 0.92, 0], rot: [0, 0, t - Math.PI / 2], color, edge: pale, lit: 0.6 });
  }
}

const LIST: [shape: string, color: string][] = [
  ...['3b82f6', '8b5cf6', 'a855f7', 'd946ef', 'ec4899', 'f43f5e', 'ef4444', 'dc2626', 'b91c1c', '991b1b'].map(c => ['hexagon', c] as [string, string]),
  ['diamond', '38bdf8'], ['octagon', 'a3e635'], ['triangle', '10b981'], ['star', '6366f1'], ['square', 'e879f9'],
];

export const BOSSES: Record<string, (k: Kit) => void> = Object.fromEntries([
  ...LIST.map(([shape, color], i) => [`${shape}-${color}`, (k: Kit) => guardian(k, shape, `#${color}`, i < 10 ? Math.floor(i / 3) : 1)]),
  ['core', (k: Kit) => core(k, C.orange)],
  ['signal', (k: Kit) => core(k, C.cyan)],
  ['echo', (k: Kit) => core(k, C.violet)],
]);

/** Flying rewards. */
export const FLOATERS: Record<string, { build: (k: Kit) => void; yaw?: number; pitch?: number }> = {
  data: { build: k => {
    k.solid(cyl(0.42, 1.12, 0.24, 24), { at: [0, 0.08, 0], color: C.cyan, lit: 0.5, angle: 40 });
    k.solid(cyl(1.12, 0.5, 0.2, 24), { at: [0, -0.14, 0], color: C.blue, lit: 0.4, angle: 40 });
    k.light(new THREE.SphereGeometry(0.42, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), { at: [0, 0.2, 0], color: '#a5f3fc', opacity: 0.75 });
    for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; k.light(ball(0.07, 8), { at: [Math.cos(t) * 0.92, 0.06, Math.sin(t) * 0.92], color: '#ffffff' }); }
    k.light(cyl(0.3, 0.55, 0.5, 20, true), { at: [0, -0.5, 0], color: C.cyan, opacity: 0.35 });
  }, pitch: 0.4 },
  credits: { build: k => {
    k.solid(cyl(0.34, 0.4, 1.0, 12), { color: C.amber, lit: 0.55, angle: 40 });
    k.solid(cone(0.34, 0.6, 12), { at: [0, 0.8, 0], color: C.orange, lit: 0.6, angle: 40 });
    k.light(ball(0.16), { at: [0, 0.22, 0.32], color: '#ffffff' });
    for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2 + 0.5; k.solid(extrude([[0.34, 0.1], [0.78, -0.42], [0.78, -0.66], [0.34, -0.45]], 0.08), { rot: [0, t, 0], color: C.orange, lit: 0.5 }); }
    k.light(cone(0.28, 0.6, 12), { at: [0, -0.8, 0], rot: [Math.PI, 0, 0], color: '#fff3c4' });
  }, pitch: 0.2 },
  crit: { build: k => {
    k.solid(ball(0.72, 14).scale(1, 1.12, 0.92), { color: '#a3e635', edge: null, lit: 0.85 });
    for (const s of [-1, 1]) {
      k.solid(ball(0.27, 14).scale(0.8, 1.25, 0.5), { at: [s * 0.3, 0.06, 0.58], rot: [0, s * 0.35, -s * 0.35], color: '#050814', fill: '#050814', edge: null });
      k.light(ball(0.06, 8), { at: [s * 0.24, 0.2, 0.76], color: '#ffffff' });
      k.light(cyl(0.025, 0.025, 0.5, 6), { at: [s * 0.36, 0.92, 0], rot: [0, 0, -s * 0.4], color: '#d9f99d' });
      k.light(ball(0.1, 10), { at: [s * 0.46, 1.16, 0], color: C.amber });
    }
    k.light(box(0.26, 0.045, 0.04), { at: [0, -0.42, 0.64], color: '#1a2e05' });
  }, yaw: 0.3, pitch: 0.12 },
  autoclick: { build: k => {
    k.solid(box(0.62, 0.62, 0.3, 0.1), { at: [0, -0.05, 0], color: C.magenta, lit: 0.55, angle: 50 });
    k.solid(box(0.2, 0.72, 0.24, 0.08), { at: [-0.2, 0.55, 0], color: C.magenta, lit: 0.65, angle: 50 });
    for (let i = 0; i < 3; i++) k.solid(box(0.18, 0.26, 0.32, 0.06), { at: [0.02 + i * 0.19, 0.24, 0.05], color: C.magenta, lit: 0.6, angle: 50 });
    k.solid(cyl(0.3, 0.36, 0.24, 12), { at: [0, -0.5, 0], color: C.violet, lit: 0.4 });
    k.light(cone(0.28, 0.6, 12), { at: [0, -0.92, 0], rot: [Math.PI, 0, 0], color: '#fae8ff' });
    k.light(ring(0.16, 0.035, 20), { at: [-0.2, 1.02, 0], rot: [Math.PI / 2, 0, 0], color: '#ffffff' });
  }, yaw: 0.45, pitch: 0.2 },
  combo: { build: k => {
    k.solid(new THREE.IcosahedronGeometry(0.5, 0), { color: C.violet, edge: '#ede9fe', lit: 0.7 });
    k.light(ring(0.86, 0.045, 48), { rot: [Math.PI / 2.4, 0.3, 0], color: C.cyan });
    k.light(ring(0.98, 0.035, 48), { rot: [Math.PI / 1.7, -0.5, 0], color: C.magenta });
    for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2; k.light(ball(0.1, 10), { at: [Math.cos(t) * 0.86, Math.sin(t) * 0.36, Math.sin(t) * 0.78], color: '#ffffff' }); }
  } },
};
