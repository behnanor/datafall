// The room character as separate parts (head, body, arm, leg). Each part is saved as three pictures:
// metal (fixed colours), paint (grey, takes the skin colour) and glow (takes the skin's light colour).
import { Kit, THREE, box, cyl, ball, ring } from './kit';

type Kind = 'metal' | 'paint' | 'glow' | 'visor';
export type PartName = 'head' | 'body' | 'armL' | 'armR' | 'legL' | 'legR';

/** Model space is the 40 x 55 px box of the character, y up, origin at the feet centre. */
const W = 72, H = 78, SCALE = 5;
const YAW = -0.5, PITCH = 0.2;

export function buildPart(name: PartName) {
  const g = new THREE.Group();
  const add = (kind: Kind, geo: THREE.BufferGeometry, at: [number, number, number], rot: [number, number, number] = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo);
    m.position.set(...at); m.rotation.set(...rot); m.userData.kind = kind;
    g.add(m);
  };
  if (name === 'head') {
    add('metal', cyl(3, 3.4, 4, 20), [0, 36.5, 0]);
    add('paint', box(21, 17, 18, 5.5), [0, 46, 0]);
    add('metal', box(17.6, 9.6, 3, 1.4), [0, 45.4, 8.2]);
    add('visor', box(16, 8, 1.4, 0.7), [0, 45.4, 9.6]);
    for (const s of [-1, 1]) {
      add('glow', box(3.4, 4.2, 0.6, 0.29), [s * 3.7, 45.5, 10.4]);
      add('metal', cyl(3.6, 3.6, 2.6, 20), [s * 11, 45.4, 0], [0, 0, Math.PI / 2]);
      add('glow', ring(2.2, 0.5, 24), [s * 12.4, 45.4, 0], [0, Math.PI / 2, 0]);
    }
    add('glow', box(1.8, 0.7, 13, 0.3), [0, 54.4, -0.4]);
  } else if (name === 'body') {
    add('metal', box(14, 6, 11, 2), [0, 14, 0]);
    add('metal', cyl(6.4, 7.4, 6, 20), [0, 18, 0]);
    add('paint', box(21, 15.5, 14, 4.4), [0, 27, 0]);
    add('metal', cyl(5, 5, 2, 28), [0, 27.6, 6.6], [Math.PI / 2, 0, 0]);
    add('glow', ring(3.7, 0.75, 30), [0, 27.6, 7.8]);
    add('glow', ball(1.7, 16), [0, 27.6, 7.4]);
    add('glow', box(14.4, 1, 11.4, 0.4), [0, 16.6, 0]);
    add('metal', box(12, 11, 4.4, 1.6), [0, 27.5, -8]);
    for (const s of [-1, 1]) add('glow', box(1, 7, 0.8, 0.35), [s * 7.6, 25, 6.8]);
  } else if (name.startsWith('arm')) {
    const s = name === 'armL' ? -1 : 1;
    add('paint', ball(4.7, 24), [s * 12.6, 31, 0]);
    add('metal', cyl(2.1, 2.1, 6, 16), [s * 13.5, 26, 0]);
    add('paint', box(6.2, 7.6, 6.6, 2.2), [s * 13.8, 20.6, 0.4]);
    add('glow', box(6.5, 1, 6.9, 0.4), [s * 13.8, 22.6, 0.4]);
    add('metal', ball(2.9, 18), [s * 13.8, 15.6, 0.8]);
  } else {
    const s = name === 'legL' ? -1 : 1;
    add('metal', cyl(2.5, 2.5, 6, 16), [s * 4.8, 11, 0]);
    add('paint', box(7.6, 7, 10.4, 2.4), [s * 4.9, 4.4, 1]);
    add('metal', box(8, 1.8, 11.2, 0.8), [s * 4.9, 0.9, 1.1]);
    add('glow', box(7.8, 0.8, 10.7, 0.3), [s * 4.9, 2.6, 1.05]);
  }
  return g;
}

const materials: Record<Kind, THREE.Material> = {
  metal: new THREE.MeshStandardMaterial({ color: 0x3a4663, roughness: 0.34, metalness: 0.55 }),
  paint: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.12 }),
  visor: new THREE.MeshStandardMaterial({ color: 0x070b18, roughness: 0.12, metalness: 0.3 }),
  glow: new THREE.MeshBasicMaterial({ color: 0xffffff }),
};
const hole = new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'void main(){gl_FragColor=vec4(0.0);}', blending: THREE.NoBlending });

let renderer: THREE.WebGLRenderer | null = null;

export function shootActor(): Record<string, HTMLCanvasElement> {
  const SS = 2, w = W * SCALE, h = H * SCALE;
  renderer ??= new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setSize(w * SS, h * SS, false);
  renderer.setClearColor(0, 0);
  const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1, 1000);
  const c = new THREE.Vector3(0, 27.5, 0);
  cam.position.set(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)).multiplyScalar(300).add(c);
  cam.lookAt(c);
  const out: Record<string, HTMLCanvasElement> = {};
  for (const name of ['head', 'body', 'armL', 'armR', 'legL', 'legR'] as PartName[]) {
    const scene = new THREE.Scene(), part = buildPart(name);
    scene.add(part);
    scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x231a3d, 1.35));
    const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(-6, 7, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fe8ff, 2.2); rim.position.set(7, 3, -3); scene.add(rim);
    for (const layer of ['metal', 'paint', 'glow'] as const) {
      part.traverse(o => {
        const m = o as THREE.Mesh; if (!m.isMesh) return;
        const kind = m.userData.kind as Kind;
        const wanted = layer === 'metal' ? kind === 'metal' || kind === 'visor' : kind === layer;
        m.material = wanted ? materials[kind] : hole;
      });
      renderer.render(scene, cam);
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
      const g = canvas.getContext('2d')!; g.imageSmoothingQuality = 'high';
      g.drawImage(renderer.domElement, 0, 0, w, h);
      out[`${name}-${layer}`] = canvas;
    }
  }
  // One sheet: a column per part, a row per layer.
  const sheet = document.createElement('canvas'); sheet.width = w * 6; sheet.height = h * 3;
  const g = sheet.getContext('2d')!;
  (['metal', 'paint', 'glow'] as const).forEach((layer, row) =>
    ['head', 'body', 'armL', 'armR', 'legL', 'legR'].forEach((name, col) => g.drawImage(out[`${name}-${layer}`], col * w, row * h)));
  return { operator: sheet };
}
void Kit;
