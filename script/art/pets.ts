import { Kit, C, THREE, box, cyl, ball, ring, cone, extrude, tube, type V3 } from './kit';

// Companions of the character. They look to the right of the picture; the game mirrors them.
type Pet = { build: (k: Kit) => void; pitch?: number; yaw?: number };
const mirror = (f: (s: 1 | -1) => void) => { f(-1); f(1); };
const pale = (color: string, t = 0.55) => '#' + new THREE.Color(color).lerp(new THREE.Color('#ffffff'), t).getHexString();

/** Four short legs with glowing paws. */
const legs = (k: Kit, color: string, x: number, z: number, y = -0.78, h = 0.42) => {
  for (const sx of [-x, x]) for (const sz of [-z, z]) {
    k.solid(box(0.24, h, 0.26, 0.06), { at: [sx, y, sz], color, lit: 0.4, angle: 50 });
    k.light(box(0.2, 0.05, 0.22), { at: [sx, y - h / 2 - 0.02, sz], color: pale(color) });
  }
};
const eyes = (k: Kit, color: string, x: number, y: number, z: number, r = 0.11) => mirror(s => {
  k.solid(ball(r * 1.5, 14).scale(1, 1.15, 0.5), { at: [s * x, y, z], rot: [0, s * 0.25, 0], color: '#050814', fill: '#050814', edge: null });
  k.light(ball(r, 12).scale(1, 1.1, 0.5), { at: [s * x, y, z + r * 0.62], color });
  k.light(ball(r * 0.36, 8), { at: [s * x - 0.03, y + 0.05, z + r * 1.25], color: '#ffffff' });
});

export const PETS: Record<string, Pet> = {
  cosmic_dog: { build: k => {
    const c = C.violet;
    legs(k, c, 0.28, 0.36);
    k.solid(box(0.84, 0.66, 1.16, 0.2), { at: [0, -0.3, -0.05], color: c, lit: 0.42, angle: 40 });
    k.solid(box(0.92, 0.8, 0.78, 0.22), { at: [0, 0.42, 0.5], color: c, lit: 0.5, angle: 40 });
    k.solid(box(0.44, 0.32, 0.34, 0.1), { at: [0, 0.24, 0.98], color: c, lit: 0.68, angle: 40 });
    k.light(ball(0.09, 10), { at: [0, 0.34, 1.16], color: C.pink });
    eyes(k, '#ffffff', 0.24, 0.52, 0.88);
    mirror(s => k.solid(box(0.16, 0.56, 0.34, 0.06), { at: [s * 0.52, 0.5, 0.4], rot: [0.1, 0, s * 0.22], color: C.magenta, lit: 0.4, angle: 40 }));
    k.light(tube([[0, -0.1, -0.6], [0, 0.2, -0.86], [0, 0.5, -0.8]], 0.06), { color: C.magenta });
    k.light(ring(0.44, 0.05, 28), { at: [0, 0.02, 0.38], rot: [Math.PI / 2 - 0.3, 0, 0], color: C.cyan });
    for (const [x, y, z] of [[0.43, -0.2, -0.3], [0.43, -0.4, 0.05], [-0.43, -0.2, -0.1], [-0.43, -0.42, -0.34], [0.2, 0.05, -0.4]] as V3[]) k.light(ball(0.045, 8), { at: [x, y, z], color: '#ffffff' });
  } },
  geo_cat: { build: k => {
    const c = '#9fb4d8';
    legs(k, c, 0.26, 0.32);
    k.solid(new THREE.DodecahedronGeometry(0.62).scale(0.78, 0.66, 1.08), { at: [0, -0.3, -0.05], color: c, lit: 0.42, angle: 5 });
    k.solid(new THREE.IcosahedronGeometry(0.6, 0).scale(1.02, 0.86, 0.86), { at: [0, 0.42, 0.42], color: c, lit: 0.52, angle: 5 });
    mirror(s => k.solid(cone(0.2, 0.42, 4), { at: [s * 0.34, 0.96, 0.36], rot: [0, 0, -s * 0.18], color: c, lit: 0.62 }));
    eyes(k, C.green, 0.23, 0.46, 0.86, 0.12);
    k.light(cone(0.06, 0.08, 4), { at: [0, 0.27, 0.98], rot: [Math.PI, 0, 0], color: C.pink });
    k.light(tube([[0, -0.2, -0.6], [0.1, 0.2, -0.95], [0, 0.62, -0.78]], 0.055), { color: C.green });
  } },
  cyber_fox: { build: k => {
    const c = C.orange;
    legs(k, c, 0.25, 0.36);
    k.solid(box(0.7, 0.58, 1.14, 0.18), { at: [0, -0.32, -0.05], color: c, lit: 0.62, angle: 40 });
    k.solid(box(0.86, 0.7, 0.66, 0.18), { at: [0, 0.4, 0.44], color: c, lit: 0.7, angle: 40 });
    k.solid(cone(0.26, 0.56, 5), { at: [0, 0.26, 0.98], rot: [Math.PI / 2, 0, 0], color: '#ffe4cc', fill: '#f3d3b8', edge: null });
    k.light(ball(0.075, 10), { at: [0, 0.27, 1.26], color: '#1b1026' });
    eyes(k, C.cyan, 0.25, 0.5, 0.78);
    mirror(s => {
      k.solid(cone(0.23, 0.6, 4), { at: [s * 0.32, 0.98, 0.36], rot: [0, 0, -s * 0.16], color: c, lit: 0.72 });
      k.light(cone(0.1, 0.34, 4), { at: [s * 0.31, 0.92, 0.48], rot: [0.12, 0, -s * 0.16], color: '#ffedd5' });
    });
    k.solid(ball(0.36, 10).scale(0.8, 0.8, 1.6), { at: [0, 0.02, -0.92], rot: [0.75, 0, 0], color: c, lit: 0.66, angle: 30 });
    k.light(ball(0.2, 10), { at: [0, 0.4, -1.26], color: '#ffedd5' });
  } },
  holo_bird: { build: k => {
    const c = C.cyan;
    k.solid(ball(0.6, 10).scale(0.86, 0.9, 1.1), { at: [0, -0.1, 0], color: c, lit: 0.42, angle: 12 });
    k.solid(ball(0.42, 10), { at: [0, 0.6, 0.36], color: c, lit: 0.55, angle: 12 });
    k.solid(cone(0.14, 0.4, 5), { at: [0, 0.56, 0.86], rot: [Math.PI / 2, 0, 0], color: C.amber, lit: 0.85 });
    eyes(k, '#ffffff', 0.2, 0.7, 0.66, 0.08);
    mirror(s => {
      for (let i = 0; i < 3; i++) k.solid(extrude([[0, 0], [0.86 - i * 0.16, 0.3 - i * 0.24], [0.6 - i * 0.12, -0.02 - i * 0.24]].map(([x, y]) => [x * s, y] as [number, number]), 0.06), { at: [s * 0.44, 0.1 - i * 0.12, -0.1 - i * 0.1], rot: [0, s * 0.35, 0], color: i % 2 ? C.blue : c, lit: 0.6 });
    });
    for (const a of [-0.25, 0, 0.25]) k.light(box(0.1, 0.03, 0.6), { at: [a, -0.16, -0.86], rot: [0.3, a, 0], color: '#a5f3fc' });
    for (const a of [-0.1, 0.06, 0.2]) k.light(cone(0.05, 0.28, 4), { at: [a - 0.05, 1.08, 0.28], rot: [-0.3, 0, -a], color: C.magenta });
    mirror(s => k.light(cyl(0.03, 0.03, 0.34, 6), { at: [s * 0.18, -0.76, 0.1], color: C.amber }));
  } },
  robo_bunny: { build: k => {
    const c = '#b7c5e0';
    k.solid(ball(0.6, 12).scale(1, 0.92, 1.08), { at: [0, -0.52, -0.08], color: c, lit: 0.5, angle: 20 });
    k.solid(box(0.94, 0.8, 0.76, 0.24), { at: [0, 0.22, 0.28], color: c, lit: 0.58, angle: 40 });
    mirror(s => {
      k.solid(box(0.24, 0.86, 0.18, 0.08), { at: [s * 0.24, 0.94, 0.14], rot: [-0.12, 0, -s * 0.14], color: c, lit: 0.55, angle: 40 });
      k.light(box(0.09, 0.58, 0.04), { at: [s * 0.24, 0.94, 0.25], rot: [-0.12, 0, -s * 0.14], color: C.pink });
      k.solid(box(0.3, 0.2, 0.56, 0.08), { at: [s * 0.3, -0.98, 0.24], color: c, lit: 0.6, angle: 40 });
    });
    eyes(k, C.cyan, 0.24, 0.28, 0.66, 0.13);
    k.light(ball(0.06, 8), { at: [0, 0.08, 0.7], color: C.pink });
    k.light(ring(0.18, 0.04, 20), { at: [0, -0.5, 0.56], color: C.cyan });
    k.light(ball(0.2, 10), { at: [0, -0.5, -0.76], color: '#e2f3ff' });
  } },
  data_snake: { build: k => {
    const c = C.green;
    const path: V3[] = [[-0.5, -0.86, -0.9], [0.6, -0.86, -0.7], [0.72, -0.84, 0.1], [-0.2, -0.82, 0.36], [-0.72, -0.76, -0.1], [-0.3, -0.5, -0.46], [0.1, 0, -0.3], [0, 0.46, 0.1]];
    k.solid(tube(path, 0.24, 60), { color: c, edge: null, lit: 0.62 });
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
    for (let i = 1; i < 15; i++) {
      const p = curve.getPoint(i / 15), t = curve.getTangent(i / 15);
      const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t));
      k.light(ring(0.25, 0.025, 20), { at: [p.x, p.y, p.z], rot: [q.x, q.y, q.z], color: i % 2 ? '#a7f3d0' : C.cyan });
    }
    k.solid(box(0.62, 0.42, 0.8, 0.18), { at: [0, 0.62, 0.36], color: c, lit: 0.72, angle: 40 });
    eyes(k, C.amber, 0.24, 0.74, 0.62, 0.09);
    mirror(s => k.light(tube([[0, 0.5, 0.76], [s * 0.02, 0.46, 0.96], [s * 0.1, 0.44, 1.08]], 0.022, 8), { color: C.pink }));
  }, pitch: 0.4 },
  pixel_dragon: { build: k => {
    const c = '#ef4444';
    legs(k, c, 0.25, 0.3, -0.8, 0.36);
    k.solid(box(0.72, 0.64, 1.0), { at: [0, -0.32, -0.05], color: c, lit: 0.62 });
    k.light(box(0.4, 0.4, 0.04), { at: [0, -0.34, 0.47], color: C.amber, opacity: 0.8 });
    k.solid(box(0.74, 0.6, 0.6), { at: [0, 0.4, 0.4], color: c, lit: 0.7 });
    k.solid(box(0.5, 0.28, 0.36), { at: [0, 0.26, 0.86], color: c, lit: 0.82 });
    mirror(s => {
      k.light(box(0.07, 0.07, 0.03), { at: [s * 0.13, 0.32, 1.05], color: '#1b0a10' });
      k.light(box(0.15, 0.18, 0.04), { at: [s * 0.2, 0.5, 0.72], color: C.amber });
      k.solid(box(0.14, 0.34, 0.14), { at: [s * 0.24, 0.84, 0.26], color: C.amber, lit: 0.75 });
      for (let i = 0; i < 3; i++) k.solid(box(0.26, 0.42 - i * 0.1, 0.08), { at: [s * (0.48 + i * 0.25), 0.24 + i * 0.18, -0.2], color: i === 2 ? C.amber : C.orange, lit: 0.6 });
    });
    for (let i = 0; i < 3; i++) k.solid(box(0.34 - i * 0.08, 0.3 - i * 0.06, 0.28), { at: [0, -0.36 + i * 0.14, -0.7 - i * 0.24], color: i === 2 ? C.amber : c, lit: 0.62 });
    for (let i = 0; i < 3; i++) k.light(box(0.1, 0.14, 0.14), { at: [0, 0.06, 0.2 - i * 0.28], color: C.amber });
  } },
  void_cat: { build: k => {
    const c = '#7c3aed', dark = '#120a26';
    for (const sx of [-0.24, 0.24]) for (const sz of [-0.36, 0.34]) { k.solid(box(0.2, 0.46, 0.22, 0.06), { at: [sx, -0.78, sz], color: c, fill: dark, angle: 50 }); k.light(box(0.18, 0.05, 0.2), { at: [sx, -1.02, sz], color: '#d8b4fe' }); }
    k.solid(box(0.68, 0.56, 1.14, 0.2), { at: [0, -0.32, -0.05], color: c, fill: dark, angle: 40 });
    k.solid(box(0.86, 0.72, 0.68, 0.22), { at: [0, 0.4, 0.42], color: c, fill: dark, angle: 40 });
    mirror(s => { k.solid(cone(0.2, 0.44, 4), { at: [s * 0.3, 0.92, 0.38], rot: [0, 0, -s * 0.16], color: c, fill: dark }); k.light(ball(0.15, 12).scale(1, 1.2, 0.4), { at: [s * 0.21, 0.45, 0.77], color: '#d8b4fe' }); k.light(ball(0.05, 8).scale(0.6, 2, 0.6), { at: [s * 0.21, 0.45, 0.84], color: '#1a0b33' }); });
    k.light(tube([[0, -0.2, -0.6], [-0.14, 0.24, -0.98], [0.06, 0.7, -0.84], [0.2, 0.86, -0.66]], 0.06), { color: '#a855f7' });
    for (const [x, y, z] of [[0.36, -0.2, -0.3], [0.36, -0.42, 0.2], [-0.36, -0.24, 0], [-0.36, -0.4, -0.4], [0.1, -0.02, -0.4], [0.3, 0.7, 0.62]] as V3[]) k.light(ball(0.035, 8), { at: [x, y, z], color: '#ffffff' });
  } },
  quantum_hamster: { build: k => {
    const c = '#d6a8ff';
    k.solid(ball(0.72, 14).scale(1, 0.92, 1), { at: [0, -0.16, 0], color: c, edge: null, lit: 0.72 });
    k.solid(ball(0.46, 14).scale(1, 0.94, 0.4), { at: [0, -0.3, 0.56], color: '#fff', fill: '#f3e8ff', edge: null });
    mirror(s => {
      k.solid(ball(0.17, 10), { at: [s * 0.42, 0.5, 0.06], color: c, lit: 0.8, edge: null });
      k.light(ball(0.09, 10), { at: [s * 0.42, 0.52, 0.18], color: C.pink });
      k.solid(ball(0.1, 8), { at: [s * 0.26, -0.3, 0.72], color: c, lit: 0.85, edge: null });
      k.solid(ball(0.13, 8).scale(1, 0.6, 1.4), { at: [s * 0.28, -0.82, 0.3], color: C.pink, lit: 0.8, edge: null });
    });
    eyes(k, C.cyan, 0.25, 0.16, 0.6, 0.1);
    k.light(ball(0.06, 8), { at: [0, 0.02, 0.74], color: C.pink });
    k.light(ring(1.12, 0.035, 56), { rot: [Math.PI / 2.3, 0.3, 0], color: C.cyan }); k.light(ring(1.12, 0.03, 56), { rot: [Math.PI / 1.75, -0.4, 0], color: C.magenta });
    k.light(ball(0.1, 10), { at: [1.05, 0.12, 0.35], color: '#ffffff' });
  } },

  // Ascension companions: small spirits that hover next to the character.
  ascension_spark: { build: k => {
    k.solid(new THREE.OctahedronGeometry(0.62).scale(0.82, 1.2, 0.82), { color: C.amber, edge: '#fef3c7', lit: 0.8 });
    mirror(s => k.light(ball(0.1, 10).scale(1, 1.6, 0.5), { at: [s * 0.18, 0.06, 0.48], color: '#fffbeb' }));
    for (let i = 0; i < 3; i++) { const t = Math.PI * (0.02 + i * 0.5) + Math.PI; k.solid(new THREE.OctahedronGeometry(0.17).scale(0.7, 1.4, 0.7), { at: [Math.cos(t) * 0.94, Math.sin(t) * 0.2, Math.sin(t) * 0.94], color: C.amber, edge: '#fff7d6', lit: 0.85 }); }
  }, yaw: 0 },
  ascension_ember: { build: k => {
    const flame = (r: number, h: number) => new THREE.LatheGeometry([[0, -0.7], [0.55, -0.52], [0.72, -0.12], [0.52, 0.34], [0.2, 0.74], [0, 1.1]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 9);
    k.solid(flame(1, 1), { color: '#f97316', edge: '#fdba74', lit: 0.85, angle: 14 });
    k.light(ball(0.3, 14).scale(1, 0.6, 0.4), { at: [0, -0.46, 0.5], color: '#fde68a' });
    mirror(s => { k.light(ball(0.11, 10).scale(1, 1.6, 0.5), { at: [s * 0.22, 0.02, 0.66], color: '#ffffff' }); k.solid(cone(0.16, 0.5, 5), { at: [s * 0.62, 0.36, 0], rot: [0, 0, -s * 0.25], color: '#f97316', edge: '#fde68a', lit: 0.8 }); });
  }, yaw: -0.3 },
  ascension_phantom: { build: k => {
    const c = C.cyan;
    k.solid(ball(0.7, 14), { at: [0, 0.3, 0], color: c, edge: null, lit: 0.62 });
    k.solid(cyl(0.7, 0.86, 0.9, 16, true), { at: [0, -0.16, 0], color: c, lit: 0.55, angle: 60 });
    for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2; k.solid(cone(0.3, 0.44, 5), { at: [Math.cos(t) * 0.6, -0.78, Math.sin(t) * 0.6], rot: [Math.PI, 0, 0], color: c, edge: '#a5f3fc', lit: 0.7 }); }
    mirror(s => { k.light(ball(0.16, 12).scale(1, 1.35, 0.5), { at: [s * 0.26, 0.36, 0.64], color: '#06283a' }); k.light(ball(0.06, 8), { at: [s * 0.24, 0.45, 0.74], color: '#ffffff' }); });
    k.light(ball(0.08, 10), { at: [0, 0.06, 0.72], color: '#06283a' });
  }, yaw: -0.4 },
  ascension_nexus: { build: k => {
    k.solid(new THREE.DodecahedronGeometry(0.66), { color: C.violet, edge: '#ede9fe', lit: 0.6, angle: 5 });
    k.light(ball(0.24, 14), { at: [0, 0, 0.6], color: '#ffffff' }); k.light(ring(0.36, 0.05, 32), { at: [0, 0, 0.6], color: C.magenta });
    k.light(ring(1.06, 0.045, 56), { rot: [Math.PI / 2.2, 0.35, 0], color: C.cyan });
    for (let i = 0; i < 3; i++) { const t = i / 3 * Math.PI * 2; k.solid(box(0.2, 0.2, 0.2), { at: [Math.cos(t) * 1.04, Math.sin(t) * 0.32, Math.sin(t) * 0.98], color: C.cyan, lit: 0.8 }); }
  }, yaw: -0.3 },
  ascension_oracle: { build: k => {
    k.solid(ball(0.74, 20), { color: '#c4b5fd', fill: '#e9e2ff', edge: null });
    k.solid(ball(0.4, 16).scale(1, 1, 0.4), { at: [0, 0, 0.62], color: '#a21caf', fill: '#86198f', edge: null }); k.light(ring(0.37, 0.05, 32), { at: [0, 0, 0.7], color: '#f0abfc' });
    k.light(ball(0.17, 12).scale(1, 1, 0.5), { at: [0, 0, 0.76], color: '#1a0626' }); k.light(ball(0.08, 8), { at: [-0.13, 0.16, 0.82], color: '#ffffff' });
    k.solid(new THREE.TorusGeometry(0.94, 0.09, 4, 24, Math.PI), { rot: [0, 0, 0], color: C.violet, lit: 0.6 });
    for (let i = 0; i < 5; i++) { const t = (0.14 + i * 0.18) * Math.PI; k.solid(cone(0.1, 0.36, 4), { at: [Math.cos(t) * 1.14, Math.sin(t) * 1.14, 0], rot: [0, 0, t - Math.PI / 2], color: C.magenta, lit: 0.7 }); }
  }, yaw: -0.35, pitch: 0.15 },
  ascension_infinity: { build: k => {
    const pts = Array.from({ length: 64 }, (_, i) => { const t = i / 64 * Math.PI * 2, d = 1 + Math.sin(t) ** 2; return new THREE.Vector3(1.2 * Math.cos(t) / d, 1.35 * Math.sin(t) * Math.cos(t) / d, 0.22 * Math.sin(t)); });
    const curve = new THREE.CatmullRomCurve3(pts, true);
    k.solid(new THREE.TubeGeometry(curve, 160, 0.17, 10, true), { color: C.violet, edge: null, lit: 0.8 });
    const colors = [C.amber, C.pink, C.violet, C.cyan];
    for (let i = 0; i < 24; i++) { const p = curve.getPoint(i / 24); k.light(ball(0.075, 8), { at: [p.x, p.y, p.z + 0.15], color: colors[Math.floor(i / 6)] }); }
    k.solid(new THREE.OctahedronGeometry(0.26), { color: C.amber, edge: '#ffffff', lit: 0.9, at: [0, 0, 0.1] });
    mirror(s => k.light(ball(0.13, 10), { at: [s * 0.76, 0, 0], color: '#ffffff' }));
  }, yaw: -0.25, pitch: 0.15 },
};
