// Small modelling kit for the pre-rendered neon art (icons, ships, characters). Runs in a headless browser: see render.mjs.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

export { THREE };
export type Layer = 'body' | 'glow';
export type V3 = [number, number, number];

THREE.ColorManagement.enabled = false;

/** Glow parts live on layer 1 as well, so the bloom pass can draw them alone. */
const GLOW = 1;

export const C = {
  cyan: '#22d3ee', blue: '#3b82f6', amber: '#fbbf24', orange: '#fb923c', red: '#f87171', violet: '#a78bfa',
  magenta: '#e879f9', pink: '#f472b6', green: '#34d399', white: '#e2f3ff', ink: '#141c33', steel: '#33415f',
};

export class Kit {
  group = new THREE.Group();
  lineMaterials: LineMaterial[] = [];
  constructor(private lineWidth = 1) {}

  private place(o: THREE.Object3D, at: V3, rot: V3, parent: THREE.Object3D) {
    o.position.set(...at);
    o.rotation.set(...rot);
    parent.add(o);
    return o;
  }

  /** Dark shaded solid with bright edges. */
  solid(geo: THREE.BufferGeometry, opts: {
    at?: V3; rot?: V3; color?: string; edge?: string | null; fill?: string; lit?: number; angle?: number; width?: number; metal?: number; parent?: THREE.Object3D;
  } = {}) {
    const { at = [0, 0, 0], rot = [0, 0, 0], color = C.cyan, edge = color, fill, lit = 0.22, angle = 28, width = 1, metal = 0.35, parent = this.group } = opts;
    const base = new THREE.Color(fill ?? C.ink);
    if (!fill) base.lerp(new THREE.Color(color), lit);
    const holder = new THREE.Group();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: base, roughness: 0.38, metalness: metal, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    holder.add(mesh);
    if (edge) {
      const lines = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, angle));
      const material = new LineMaterial({ color: new THREE.Color(edge).getHex(), linewidth: this.lineWidth * width });
      this.lineMaterials.push(material);
      const seg = new LineSegments2(lines, material);
      seg.layers.enable(GLOW);
      holder.add(seg);
    }
    return this.place(holder, at, rot, parent);
  }

  /** Emissive shape: always full brightness, feeds the bloom. */
  light(geo: THREE.BufferGeometry, opts: { at?: V3; rot?: V3; color?: string; opacity?: number; parent?: THREE.Object3D } = {}) {
    const { at = [0, 0, 0], rot = [0, 0, 0], color = C.cyan, opacity = 1, parent = this.group } = opts;
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide }));
    mesh.layers.enable(GLOW);
    mesh.userData.light = true;
    return this.place(mesh, at, rot, parent);
  }
}

export const box = (w: number, h: number, d: number, r = 0) => r ? new RoundedBoxGeometry(w, h, d, 4, r) : new THREE.BoxGeometry(w, h, d);
export const cyl = (rt: number, rb: number, h: number, n = 24, open = false) => new THREE.CylinderGeometry(rt, rb, h, n, 1, open);
export const ball = (r: number, n = 24) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
export const ring = (r: number, t: number, n = 48, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 10, n, arc);
export const cone = (r: number, h: number, n = 24) => new THREE.ConeGeometry(r, h, n);
export const extrude = (points: [number, number][], depth: number, bevel = 0) => {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(p => new THREE.Vector2(...p))), {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 12,
  });
  return geo.translate(0, 0, -depth / 2);
};
export const tube = (points: V3[], r: number, n = 40) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), n, r, 8);

let renderer: THREE.WebGLRenderer | null = null;

export interface Shot { width: number; height: number; scale: number; view: number; yaw?: number; pitch?: number; center?: V3; bloom?: number; bloomRadius?: number;
  /** Draw only one part, for pictures that the game tints: the solids with their edges, or the lights with their bloom. */
  only?: 'body' | 'light' }

/** Renders the model with its bloom on a transparent background. */
export function shoot(kit: Kit, shot: Shot): HTMLCanvasElement {
  const { width, height, scale, view, yaw = 0.6, pitch = 0.42, center = [0, 0, 0], bloom = 0.85, bloomRadius = 0.05 } = shot;
  const W = Math.round(width * scale), H = Math.round(height * scale), SS = 2;
  renderer ??= new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setPixelRatio(1);
  renderer.setSize(W * SS, H * SS, false);
  renderer.setClearColor(0, 0);
  for (const m of kit.lineMaterials) { m.resolution.set(W * SS, H * SS); m.linewidth *= SS * scale; }

  const scene = new THREE.Scene();
  scene.add(kit.group);
  scene.add(new THREE.HemisphereLight(0x9fc4ff, 0x1a1030, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 3.1); key.position.set(-3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x67e8f9, 2.4); rim.position.set(6, 2, -4); scene.add(rim);
  const low = new THREE.DirectionalLight(0xe879f9, 1.1); low.position.set(3, -5, 3); scene.add(low);
  const vh = view, vw = view * W / H;
  const cam = new THREE.OrthographicCamera(-vw / 2, vw / 2, vh / 2, -vh / 2, 0.1, 1000);
  const c = new THREE.Vector3(...center);
  cam.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(200).add(c);
  cam.lookAt(c);
  scene.traverse(o => { if ((o as THREE.Light).isLight) o.layers.enable(GLOW); });

  if (shot.only) scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (shot.only === 'body') { if (mesh.userData.light) mesh.visible = false; }
    else if (mesh instanceof LineSegments2) mesh.visible = false;
    else if (mesh.userData.light) mesh.renderOrder = 1; // after the invisible solids that hide them
    else (mesh.material as THREE.Material).colorWrite = false;
  });

  const grab = () => {
    renderer!.render(scene, cam);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const g = out.getContext('2d')!; g.imageSmoothingQuality = 'high';
    g.drawImage(renderer!.domElement, 0, 0, W, H);
    return out;
  };
  const beauty = grab();
  // Bloom source: glow parts only, hidden behind the solids like in the real picture.
  scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !mesh.layers.isEnabled(GLOW)) (mesh.material as THREE.Material).colorWrite = false;
  });
  const glow = grab();
  scene.traverse(o => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !mesh.layers.isEnabled(GLOW) && shot.only !== 'light') (mesh.material as THREE.Material).colorWrite = true;
  });

  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const g = out.getContext('2d')!;
  const blur = (r: number, a: number) => { g.filter = `blur(${r}px)`; g.globalAlpha = a; g.drawImage(glow, 0, 0); g.filter = 'none'; g.globalAlpha = 1; };
  if (shot.only !== 'body') blur(Math.min(W, H) * bloomRadius, bloom * 0.7);
  g.drawImage(beauty, 0, 0);
  g.globalCompositeOperation = 'lighter';
  if (shot.only !== 'body') blur(Math.min(W, H) * bloomRadius * 0.35, bloom * 0.8);
  g.globalCompositeOperation = 'source-over';
  scene.remove(kit.group);
  return out;
}
