import { Kit, C, THREE, box, cyl, ball, ring, cone, extrude, tube, type V3 } from './kit';

const star = (n: number, a: number, b: number): [number, number][] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const t = Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? b : a;
    return [Math.cos(t) * r, Math.sin(t) * r];
  });
const poly = (n: number, r: number, turn = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => [Math.cos(turn + (i * 2 * Math.PI) / n) * r, Math.sin(turn + (i * 2 * Math.PI) / n) * r]);

/** Every icon fits a 2 x 2 x 2 box around the origin. */
export const ICONS: Record<string, { build: (k: Kit) => void; yaw?: number; pitch?: number }> = {
  data: { build: k => {
    for (let i = 0; i < 3; i++) {
      k.solid(cyl(0.72, 0.72, 0.4, 40), { at: [0, -0.56 + i * 0.56, 0], color: C.cyan, lit: 0.42 });
      k.light(cyl(0.735, 0.735, 0.07, 40, true), { at: [0, -0.56 + i * 0.56, 0], color: '#a5f3fc' });
    }
  }, pitch: 0.5 },
  nodes: { build: k => {
    k.solid(box(1.25, 0.26, 1.25, 0.06), { color: C.amber, lit: 0.4, angle: 50 });
    k.solid(box(0.7, 0.2, 0.7), { at: [0, 0.2, 0], color: C.amber, lit: 0.62 });
    k.light(box(0.34, 0.04, 0.34), { at: [0, 0.32, 0], color: '#fef3c7' });
    for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) {
      k.light(box(0.12, 0.08, 0.26), { at: [i * 0.38, 0, s * 0.76], color: C.amber });
      k.light(box(0.26, 0.08, 0.12), { at: [s * 0.76, 0, i * 0.38], color: C.amber });
    }
  }, yaw: 0.78, pitch: 0.72 },
  crypto: { build: k => {
    k.solid(cyl(0.88, 0.88, 0.26, 6), { rot: [Math.PI / 2, Math.PI / 6, 0], color: C.red, lit: 0.42 });
    k.light(ring(0.58, 0.035, 6), { at: [0, 0, 0.15], color: '#fecaca', rot: [0, 0, Math.PI / 6] });
    k.solid(new THREE.OctahedronGeometry(0.36), { at: [0, 0, 0.2], color: '#fca5a5', lit: 0.8 });
  }, yaw: 0.5, pitch: 0.22 },
  prestige: { build: k => {
    k.solid(extrude(star(5, 0.95, 0.44), 0.26, 0.05), { color: C.amber, lit: 0.62, angle: 40 });
    k.light(extrude(star(5, 0.42, 0.2), 0.02), { at: [0, 0, 0.2], color: '#fff7d6' });
  }, yaw: 0.45, pitch: 0.18 },
  ascend: { build: k => {
    k.solid(extrude([[0, 1], [0.8, 0.18], [0.36, 0.18], [0.36, -0.3], [-0.36, -0.3], [-0.36, 0.18], [-0.8, 0.18]], 0.34), { color: C.violet, lit: 0.55 });
    k.light(box(0.74, 0.12, 0.34), { at: [0, -0.56, 0], color: C.magenta });
    k.light(box(0.74, 0.1, 0.34), { at: [0, -0.84, 0], color: C.magenta, opacity: 0.6 });
  }, yaw: 0.5, pitch: 0.2 },
  skill_tree: { build: k => {
    const n: V3[] = [[0, -0.75, 0], [0, 0.05, 0], [-0.7, 0.68, 0], [0.7, 0.68, 0], [0.72, -0.2, 0]];
    for (const [a, b] of [[0, 1], [1, 2], [1, 3], [0, 4]] as const) k.light(tube([n[a], n[b]], 0.05, 4), { color: C.green });
    n.forEach((p, i) => k.solid(new THREE.IcosahedronGeometry(i === 1 ? 0.32 : 0.24, 0), { at: p, color: C.green, lit: i === 1 ? 0.75 : 0.5 }));
  }, yaw: 0.4, pitch: 0.15 },
  relic_forge: { build: k => {
    k.solid(cyl(0.5, 0.78, 0.4, 6), { at: [0, -0.72, 0], color: C.red, lit: 0.3 });
    k.light(ring(0.44, 0.04, 6), { at: [0, -0.5, 0], rot: [Math.PI / 2, 0, 0], color: '#fca5a5' });
    k.solid(new THREE.OctahedronGeometry(0.5).scale(1, 1.5, 1), { at: [0, 0.3, 0], color: C.cyan, lit: 0.65 });
  }, pitch: 0.35 },
  relic_node_body: { build: k => {
    k.solid(cyl(0.5, 0.5, 1.15, 8), { color: C.cyan, lit: 0.3 });
    for (const s of [-1, 1]) k.solid(cyl(s > 0 ? 0.42 : 0.62, s > 0 ? 0.62 : 0.42, 0.26, 8), { at: [0, s * 0.72, 0], color: C.violet, lit: 0.5 });
    k.light(cyl(0.515, 0.515, 0.6, 8, true), { color: C.cyan, opacity: 0.75 });
    k.light(new THREE.OctahedronGeometry(0.2), { at: [0, 0, 0.56], color: '#ffffff' });
  }, yaw: 0.4, pitch: 0.3 },
  relic_node_head: { build: k => {
    k.solid(extrude([[-0.8, -0.65], [0.8, -0.65], [0.95, 0.35], [0.46, -0.05], [0, 0.55], [-0.46, -0.05], [-0.95, 0.35]], 0.36, 0.03), { color: C.amber, lit: 0.6, angle: 40 });
    k.light(new THREE.OctahedronGeometry(0.18), { at: [0, -0.2, 0.25], color: C.cyan });
    k.light(ring(0.6, 0.05, 40), { at: [0, 0.85, 0], rot: [Math.PI / 2, 0, 0], color: C.cyan });
  }, yaw: 0.35, pitch: 0.25 },
  relic_node_accessory: { build: k => {
    for (const s of [-1, 1]) [0, 1, 2].forEach(i => k.solid(
      extrude([[0, 0], [0.95 - i * 0.14, 0.62 - i * 0.42], [1.02 - i * 0.16, 0.36 - i * 0.44], [0.1, -0.24]].map(([x, y]) => [x * s, y] as [number, number]), 0.1),
      { at: [s * 0.1, 0.2 - i * 0.22, -i * 0.12], rot: [0, s * 0.3, 0], color: i === 2 ? C.violet : C.cyan, lit: 0.55 - i * 0.08 }));
    k.solid(new THREE.OctahedronGeometry(0.28).scale(0.8, 1.6, 0.8), { color: C.violet, lit: 0.7 });
  }, yaw: 0.2, pitch: 0.12 },
  black_market: { build: k => {
    k.solid(box(1.35, 0.95, 1.0), { at: [0, -0.2, 0], color: C.pink, lit: 0.24 });
    k.solid(box(1.45, 0.3, 1.1), { at: [0, 0.42, 0], color: C.pink, lit: 0.42 });
    k.light(box(0.3, 0.36, 0.06), { at: [0, 0.12, 0.54], color: '#fbcfe8' });
    k.light(box(1.36, 0.05, 1.02), { at: [0, -0.42, 0], color: C.magenta });
  } },
  paragon: { build: k => {
    k.solid(extrude([[-0.85, -0.55], [0.85, -0.55], [1, 0.62], [0.48, 0.12], [0, 0.85], [-0.48, 0.12], [-1, 0.62]], 0.3, 0.03), { color: C.violet, lit: 0.55, angle: 40 });
    k.light(ball(0.16), { at: [0, -0.18, 0.22], color: C.amber });
    k.light(box(1.6, 0.08, 0.4), { at: [0, -0.68, 0], color: C.amber });
    for (const [x, y] of [[-1, 0.7], [0, 0.95], [1, 0.7]]) k.light(ball(0.1), { at: [x, y, 0], color: C.amber });
  }, yaw: 0.4, pitch: 0.15 },
  cosmetics: { build: k => {
    k.solid(extrude([[-0.42, 0.8], [-0.18, 0.62], [0.18, 0.62], [0.42, 0.8], [1, 0.42], [0.76, 0], [0.5, 0.12], [0.5, -0.85], [-0.5, -0.85], [-0.5, 0.12], [-0.76, 0], [-1, 0.42]], 0.3, 0.03), { color: C.magenta, lit: 0.5, angle: 40 });
    k.light(extrude(star(4, 0.32, 0.1), 0.03), { at: [0, -0.15, 0.22], color: '#fdf4ff' });
  }, yaw: 0.4, pitch: 0.15 },
  achievements: { build: k => {
    k.solid(new THREE.LatheGeometry([[0.04, -0.3], [0.2, -0.24], [0.52, 0.1], [0.6, 0.72], [0.54, 0.72], [0.4, 0.1]].map(p => new THREE.Vector2(...(p as [number, number]))), 30), { color: C.amber, lit: 0.62, angle: 50 });
    for (const s of [-1, 1]) k.light(ring(0.28, 0.05, 24), { at: [s * 0.66, 0.36, 0], color: C.amber });
    k.solid(cyl(0.09, 0.09, 0.4, 12), { at: [0, -0.46, 0], color: C.amber, lit: 0.5, edge: null });
    k.solid(box(0.8, 0.24, 0.8), { at: [0, -0.76, 0], color: C.amber, lit: 0.3 });
  }, yaw: 0.3, pitch: 0.28 },
  stats: { build: k => {
    [0.6, 1.0, 0.8, 1.5].forEach((h, i) => k.solid(box(0.34, h, 0.4), { at: [-0.72 + i * 0.48, -0.75 + h / 2, 0], color: i === 3 ? C.cyan : C.blue, lit: 0.5 }));
    k.light(box(2, 0.05, 0.6), { at: [0, -0.8, 0], color: C.cyan });
  }, yaw: 0.45, pitch: 0.3 },
  paths: { build: k => {
    [[-0.62, C.cyan], [0, C.amber], [0.62, C.red]].forEach(([x, c], i) => {
      for (let j = 0; j <= i + 1 - (i === 2 ? 1 : 0); j++) k.solid(box(0.42, 0.42, 0.42), { at: [x as number, -0.6 + j * 0.6, 0], color: c as string, lit: 0.55 });
    });
  } },
  leaderboard: { build: k => {
    [[-0.66, 0.6], [0, 1.1], [0.66, 0.4]].forEach(([x, h], i) => k.solid(box(0.6, h, 0.6), { at: [x, -0.8 + h / 2, 0], color: i === 1 ? C.amber : C.orange, lit: 0.4 }));
    k.light(extrude(star(5, 0.34, 0.15), 0.1), { at: [0, 0.68, 0], color: '#fde68a' });
  }, yaw: 0.4, pitch: 0.3 },
  settings: { build: k => {
    const teeth: [number, number][] = [];
    for (let i = 0; i < 8; i++) for (const [o, r] of [[-0.24, 0.66], [-0.16, 0.92], [0.16, 0.92], [0.24, 0.66]]) {
      const t = (i * Math.PI) / 4 + o; teeth.push([Math.cos(t) * r, Math.sin(t) * r]);
    }
    k.solid(extrude(teeth, 0.36), { color: '#94a3b8', lit: 0.5, edge: '#bae6fd' });
    k.light(ring(0.32, 0.06), { at: [0, 0, 0.2], color: C.cyan });
  }, yaw: 0.45, pitch: 0.2 },
  // Upgrades that have no machine in the room
  manual_override: { build: k => {
    k.solid(extrude([[-0.62, 0.95], [0.7, -0.02], [0.14, -0.1], [0.42, -0.74], [0.12, -0.88], [-0.18, -0.24], [-0.58, -0.6]], 0.28, 0.03), { color: C.amber, lit: 0.62, angle: 40 });
    k.light(ring(0.3, 0.035, 32), { at: [-0.62, 0.92, 0.1], color: '#fef3c7' });
  }, yaw: 0.35, pitch: 0.12 },
  zero_day: { build: k => {
    k.solid(ball(0.62, 28), { at: [0, -0.18, 0], color: C.orange, lit: 0.3, edge: null });
    k.light(ring(0.63, 0.035), { at: [0, -0.18, 0], rot: [Math.PI / 2, 0, 0], color: C.orange });
    k.light(ring(0.63, 0.035), { at: [0, -0.18, 0], rot: [0, 0.3, 0], color: C.orange });
    k.solid(cyl(0.2, 0.2, 0.2, 16), { at: [0.1, 0.5, 0], rot: [0, 0, -0.25], color: C.amber });
    k.light(tube([[0.14, 0.6, 0], [0.3, 0.82, 0], [0.56, 0.78, 0]], 0.04), { color: '#fde68a' });
    k.light(extrude(star(6, 0.24, 0.09), 0.03), { at: [0.64, 0.78, 0], color: '#fff7d6' });
  }, pitch: 0.25 },
  exploit_finder: { build: k => {
    k.solid(ring(0.56, 0.1), { at: [-0.18, 0.2, 0], color: C.amber, lit: 0.6, edge: null });
    k.light(ring(0.44, 0.025), { at: [-0.18, 0.2, 0.06], color: '#fef3c7' });
    k.light(new THREE.CircleGeometry(0.44, 40), { at: [-0.18, 0.2, 0], color: C.amber, opacity: 0.18 });
    k.solid(cyl(0.12, 0.12, 0.8, 14), { at: [0.52, -0.5, 0], rot: [0, 0, 0.785], color: C.amber, lit: 0.5 });
    k.light(new THREE.OctahedronGeometry(0.2), { at: [-0.18, 0.2, 0.05], color: C.red });
  }, yaw: 0.3, pitch: 0.12 },
  // v1.05 extra click upgrades
  packet_injector: { build: k => {
    k.solid(cyl(0.3, 0.3, 1.1, 24), { at: [0, 0.15, 0], rot: [0, 0, -0.7], color: C.cyan, lit: 0.45, angle: 40 });
    k.light(cyl(0.31, 0.31, 0.08, 24, true), { at: [0.14, 0.33, 0], rot: [0, 0, -0.7], color: '#a5f3fc' });
    k.light(cyl(0.31, 0.31, 0.08, 24, true), { at: [-0.06, 0.08, 0], rot: [0, 0, -0.7], color: '#a5f3fc' });
    k.solid(cone(0.14, 0.5, 16), { at: [0.6, -0.36, 0], rot: [0, 0, -0.7 - Math.PI / 2 + Math.PI], color: '#e2f3ff', lit: 0.7 });
    k.solid(box(0.7, 0.12, 0.3), { at: [-0.42, 0.66, 0], rot: [0, 0, -0.7], color: C.steel, lit: 0.5 });
    for (let i = 0; i < 3; i++) k.light(box(0.16, 0.16, 0.16), { at: [0.86 + i * 0.12, -0.72 - i * 0.12, 0], color: C.cyan, opacity: 1 - i * 0.28 });
  }, yaw: 0.35, pitch: 0.15 },
  keystroke_macro: { build: k => {
    for (let i = 0; i < 3; i++) {
      k.solid(box(0.92, 0.42, 0.92, 0.12), { at: [-0.5 + i * 0.5, -0.62 + i * 0.52, -0.2 + i * 0.1], color: C.violet, lit: 0.45 + i * 0.1, angle: 50 });
      k.light(box(0.5, 0.03, 0.5), { at: [-0.5 + i * 0.5, -0.4 + i * 0.52, -0.2 + i * 0.1], color: i === 2 ? '#f5d0fe' : C.magenta, opacity: 0.55 + i * 0.22 });
    }
    k.light(ring(0.36, 0.05, 32), { at: [0.5, 0.74, 0], rot: [Math.PI / 2, 0, 0], color: '#f5d0fe' });
  }, yaw: 0.6, pitch: 0.45 },
  kernel_breaker: { build: k => {
    k.solid(extrude(poly(6, 0.9, Math.PI / 6), 0.3, 0.04), { color: C.orange, lit: 0.45, angle: 40 });
    k.light(extrude(poly(6, 0.5, Math.PI / 6), 0.02), { at: [0, 0, 0.17], color: '#fed7aa', opacity: 0.4 });
    k.light(tube([[-0.2, 0.75, 0.2], [0.12, 0.2, 0.2], [-0.12, 0.02, 0.2], [0.24, -0.72, 0.2]], 0.06), { color: '#fff7d6' });
    for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) k.solid(box(0.08, 0.26, 0.08), { at: [s * 0.98 * Math.cos(i * 0.5), i * 0.42, 0], rot: [0, 0, Math.PI / 2], color: C.steel });
  }, yaw: 0.3, pitch: 0.15 },
  overflow_payload: { build: k => {
    k.solid(cyl(0.62, 0.5, 0.95, 28, true), { at: [0, -0.35, 0], color: C.red, lit: 0.4, edge: '#fecaca' });
    k.light(cyl(0.58, 0.58, 0.05, 28), { at: [0, 0.08, 0], color: '#fca5a5' });
    for (const [x, y, r] of [[0.0, 0.32, 0.26], [0.36, 0.22, 0.2], [-0.34, 0.26, 0.18], [0.62, -0.08, 0.15], [0.74, -0.5, 0.12], [-0.6, -0.2, 0.13]] as const)
      k.light(ball(r, 18), { at: [x, y, 0.1], color: '#fecaca' });
    k.light(extrude(star(6, 0.26, 0.1), 0.03), { at: [0.1, 0.78, 0.1], color: '#fff7d6' });
  }, pitch: 0.3 },
  quantum_keystroke: { build: k => {
    k.solid(box(0.95, 0.42, 0.95, 0.12), { at: [0, -0.3, 0], color: C.magenta, lit: 0.45, angle: 50 });
    k.light(box(0.55, 0.03, 0.55), { at: [0, -0.08, 0], color: '#f5d0fe' });
    k.light(ring(0.92, 0.03, 48), { at: [0, 0.1, 0], rot: [Math.PI / 2.4, 0, 0.3], color: C.cyan });
    k.light(ring(0.92, 0.03, 48), { at: [0, 0.1, 0], rot: [Math.PI / 2.4, 0, -0.9], color: C.magenta });
    k.light(ball(0.16, 16), { at: [0, 0.48, 0], color: '#ffffff' });
  }, yaw: 0.6, pitch: 0.4 },
  unlock_click_upgrades: { build: k => lock(k, C.amber) },
  unlock_crypto_mining: { build: k => lock(k, C.red) },
  // ARIA: a calm helmet with two light eyes and a signal ring.
  aria: { build: k => {
    k.solid(ball(0.86, 24).scale(1, 1.02, 0.94), { color: '#cfe6ff', fill: '#a9c4ea', edge: null, metal: 0.2 });
    k.solid(box(1.34, 0.72, 0.5, 0.24), { at: [0, 0.02, 0.62], color: C.cyan, fill: '#071124', angle: 60 });
    for (const s of [-1, 1]) {
      k.light(ring(0.15, 0.055, 24, Math.PI), { at: [s * 0.3, 0.02, 0.9], color: '#a5f3fc' });
      k.solid(cyl(0.24, 0.24, 0.2, 20), { at: [s * 0.9, 0, 0.06], rot: [0, 0, Math.PI / 2], color: C.cyan, lit: 0.5, angle: 40 });
      k.light(cyl(0.12, 0.12, 0.04, 16), { at: [s * 1.02, 0, 0.06], rot: [0, 0, Math.PI / 2], color: C.magenta });
    }
    k.light(box(0.09, 0.05, 0.62), { at: [0, 0.84, 0.16], rot: [0.2, 0, 0], color: C.cyan });
    k.light(ring(0.62, 0.045, 48), { at: [0, 1.12, 0], rot: [Math.PI / 2.25, 0, 0], color: C.cyan });
    k.solid(cyl(0.42, 0.62, 0.26, 24), { at: [0, -0.98, 0], color: C.violet, lit: 0.4, angle: 40 });
  }, yaw: 0.28, pitch: 0.12 },
};

function lock(k: Kit, color: string) {
  k.solid(box(1.2, 0.95, 0.5, 0.05), { at: [0, -0.4, 0], color, lit: 0.45, angle: 50 });
  k.light(ring(0.38, 0.07, 30, Math.PI), { at: [0, 0.25, 0], color });
  k.light(ball(0.13), { at: [0, -0.32, 0.27], color: '#fff' });
  k.light(box(0.09, 0.3, 0.04), { at: [0, -0.52, 0.27], color: '#fff' });
}

void cone; void poly;
