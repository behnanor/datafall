import {
  AddEquation, BoxGeometry, BufferAttribute, BufferGeometry, ColorManagement, ConeGeometry, CustomBlending, CylinderGeometry, EdgesGeometry,
  DodecahedronGeometry, GLSL3, HalfFloatType, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter,
  LinearSRGBColorSpace, LineSegments, Matrix4, Mesh, OctahedronGeometry, OneFactor, OrthographicCamera, PlaneGeometry, Points,
  Scene, ShaderMaterial, TorusGeometry, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, ZeroFactor, DoubleSide,
  type IUniform, type Texture,
} from 'three';
import {
  FLOOR_GRID_SIZE, TILE_WIDTH, getTowerSize, parseColor, type MachineVariant, type RoomMachine,
} from '../roomLayout';
import type { OrbitalPlanetConfig } from '../CyberpunkRoom';
import { RoomSky } from './RoomSky';
import {
  MAX_CORE_TAPS, MAX_GRID_LINKS, MAX_MACHINES, MAX_RIPPLES, beamFrag, beamVert, compositeFrag, downFrag, floorFrag, floorVert, hazeFrag, holoFrag, holoVert,
  gridFrag, gridVert, lineFrag, particleFrag, particleVert, screenVert, towerFrag, towerVert, upFrag,
} from './shaders';

// The room as a real 3D scene, seen by a camera that matches the old isometric drawing pixel for pixel:
// one floor tile is one unit and covers 56x28 px, so the HTML character, the pets and the drag-and-drop of
// "Arrange Room" keep working on top of it.

const ELEVATION = Math.PI / 6;
const PX_PER_UNIT = TILE_WIDTH / Math.SQRT2;
const PX_PER_HEIGHT = PX_PER_UNIT * Math.cos(ELEVATION);
const MAX_LAYERS = MAX_MACHINES * 6;
const PARTICLES = 700;
const BLOOM_LEVELS = 5;
const BLOOM_GAIN = 0.52;
const HAZE_GAIN = 0.14;
const CLOCK_LIMIT = 4 * 3600;
const HAZE_INTERVAL = 0.1;
const LAYER_MIRRORED = 1;

interface MachineColors { primary: string; secondary: string; glow: string }

export interface RoomTheme {
  background: string;
  nebula1: string;
  nebula2: string;
  floorLight: string;
  floorDark: string;
  gridBorder: string;
  orbitalPlanet?: OrbitalPlanetConfig;
}

type Rgb = [number, number, number];

const rgb = (color: string): Rgb => {
  const { r, g, b } = parseColor(color);
  return [r / 255, g / 255, b / 255];
};

// Dark skins would give a machine that does not glow at all: lift them, keep the hue.
const neon = (color: string): Rgb => {
  const c = rgb(color);
  const peak = Math.max(...c, 0.001);
  const gain = Math.max(1, 0.85 / peak);
  // Pastel UI colours turn milky once they glow: deepen them the way a neon tube looks.
  const top = peak * gain;
  return c.map(v => top * Math.pow((v * gain) / top, 1.3)) as Rgb;
};

// Face pattern of each machine (see towerFrag): 0 rack, 1 mining rig, 2 energy tank, 3 blockchain wall, 4 molten vents.
const FACE_STYLE: Record<MachineVariant, number> = {
  data: 0, data_gold: 0, botnet: 0,
  mining1: 1, mining2: 1, mining3: 1, mining4: 1, mining5: 1,
  quantum: 2, ai: 2, neural: 2, singularity: 2,
  crypto: 3, defi: 3,
  overclock: 4, mining6: 4,
  relay: 0, hive: 0, photonic: 2, orbital: 2, mining_gpu: 1, mining_cryo: 1,
};

// Hologram over each machine. Mining rigs have a big fan there instead.
const createHologram = (variant: MachineVariant): { solid: BufferGeometry; spin: number; dark?: boolean } | null => {
  switch (variant) {
    case 'data': return { solid: new BoxGeometry(0.34, 0.24, 0.05).translate(0, 0.02, 0), spin: 0.7 };
    case 'data_gold': return { solid: new CylinderGeometry(0.2, 0.2, 0.26, 6), spin: 0.6 };
    case 'botnet': return { solid: new CylinderGeometry(0.24, 0.04, 0.14, 8, 1), spin: 1.1 };
    case 'neural': return { solid: new IcosahedronGeometry(0.21, 1), spin: 0.5 };
    case 'ai': return { solid: new IcosahedronGeometry(0.23, 0), spin: 0.8 };
    case 'quantum': return { solid: new OctahedronGeometry(0.25, 0).scale(0.8, 1.25, 0.8), spin: 1.2 };
    case 'crypto': return { solid: new BoxGeometry(0.27, 0.27, 0.27).rotateX(0.6).rotateZ(0.78), spin: 0.8 };
    case 'defi': return { solid: new CylinderGeometry(0.2, 0.2, 0.06, 20).rotateX(Math.PI / 2), spin: 1.6 };
    case 'singularity': return { solid: new TorusGeometry(0.25, 0.045, 8, 28).rotateX(1.15), spin: 1.4 };
    case 'overclock': return { solid: new OctahedronGeometry(0.22, 1), spin: 2.2 };
    case 'mining6': return { solid: new TorusGeometry(0.22, 0.06, 4, 6).rotateX(Math.PI / 2), spin: 2.4 };
    // v1.05 extra tiers
    case 'relay': return { solid: new ConeGeometry(0.17, 0.34, 4), spin: 0.9 };
    case 'photonic': return { solid: new DodecahedronGeometry(0.21, 0), spin: 0.7 };
    case 'hive': return { solid: new CylinderGeometry(0.22, 0.22, 0.16, 6).rotateX(Math.PI / 2), spin: 1.0 };
    case 'orbital': return { solid: new TorusGeometry(0.24, 0.03, 6, 32).rotateX(Math.PI / 2).rotateZ(0.4), spin: 1.8 };
    default: return null;
  }
};

interface Hologram {
  upgradeId: string;
  variant: MachineVariant;
  mesh: Mesh;
  lines: LineSegments;
  uniforms: Record<string, IUniform>;
}

/** What the floor needs from the Room Grid (lib/roomGrid.ts). */
export interface RoomGridView {
  links: Array<{ a: { row: number; col: number }; b: { row: number; col: number }; family: 'data' | 'crypto'; live: boolean }>;
  taps: Array<{ row: number; col: number }>;
  /** Overheated machine ids. */
  hot: string[];
}

export interface RoomSceneOptions {
  /** Let software renderers through (screenshots on machines without a graphics card). */
  allowSoftware?: boolean;
  /** Keep the full resolution no matter how slow the frames are (screenshots). */
  fixedQuality?: boolean;
}

export class RoomScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  private mirror = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  private screenScene = new Scene();
  private screenQuad: Mesh;
  private sky: RoomSky;

  private time = { value: 0 };
  private isMirror = { value: 0 };
  private lightPos = Array.from({ length: MAX_MACHINES }, () => new Vector4());
  private lightBase = Array.from({ length: MAX_MACHINES }, () => new Vector3());
  private lightColor = Array.from({ length: MAX_MACHINES }, () => new Vector3());
  private lightCount = { value: 0 };
  private flash: number[] = new Array(MAX_MACHINES).fill(0);
  private heat: number[] = new Array(MAX_MACHINES).fill(0);
  private hotIds = new Set<string>();
  private gridLinks = Array.from({ length: MAX_GRID_LINKS }, () => new Vector4());
  private gridLinkInfo = Array.from({ length: MAX_GRID_LINKS }, () => new Vector2());
  private gridTaps = Array.from({ length: MAX_CORE_TAPS }, () => new Vector3());
  private gridView: RoomGridView | null = null;
  private gridShow = 0;
  private gridMeshes: Mesh[] = [];
  private flashById = new Map<string, number>();
  private ripples = Array.from({ length: MAX_RIPPLES }, () => new Vector4());
  private rippleColors = Array.from({ length: MAX_RIPPLES }, () => new Vector3());
  private nextRipple = 0;

  private towers: InstancedBufferGeometry;
  private beams: InstancedBufferGeometry;
  private holograms = new Map<string, Hologram>();
  private floorUniforms: Record<string, IUniform>;
  private particleUniforms: Record<string, IUniform>;
  private particles: Points;
  private beamMesh: Mesh;

  private hazeMaterial: ShaderMaterial;
  private downMaterial: ShaderMaterial;
  private upMaterial: ShaderMaterial;
  private compositeMaterial: ShaderMaterial;
  private sceneTarget: WebGLRenderTarget;
  private reflectionTarget: WebGLRenderTarget;
  private hazeTarget: WebGLRenderTarget;
  private down: WebGLRenderTarget[] = [];
  private up: WebGLRenderTarget[] = [];

  private machines: RoomMachine[] = [];
  private known = new Map<string, { count: number; stack: number; spawns: number[] }>();
  private machineOrder: string[] = [];
  private width = 0;
  private height = 0;
  private pixelRatio = 1;
  private quality = 1;
  private zoom = 1;
  private panX = 0;
  private panY = 0;
  private viewDirty = true;
  private reduced = false;
  private lastHaze = -1;
  private lastRender = 0;
  private slowFrames = 0;
  private character = { x: 4, z: 4, fromX: 4, fromZ: 4, start: 0, seconds: 0 };

  constructor(canvas: HTMLCanvasElement, private options: RoomSceneOptions = {}) {
    // Colours are mixed exactly as CSS does it, so themes and skins look the same as in the menus.
    ColorManagement.enabled = false;
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: !options.allowSoftware,
    });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = false;
    this.renderer.setPixelRatio(1);
    // Shader error checks force a slow synchronous compile.
    this.renderer.debug.checkShaderErrors = !!options.allowSoftware;

    const target = (depth: boolean, samples = 0) => new WebGLRenderTarget(4, 4, {
      type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: depth, samples,
    });
    this.sceneTarget = target(true, 4);
    this.reflectionTarget = target(true);
    this.hazeTarget = target(false);
    for (let i = 0; i < BLOOM_LEVELS; i++) {
      this.down.push(target(false));
      if (i < BLOOM_LEVELS - 1) this.up.push(target(false));
    }

    const lightUniforms = {
      uLightPos: { value: this.lightPos },
      uLightColor: { value: this.lightColor },
      uLightCount: this.lightCount,
    };
    const additive = {
      transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation,
      blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
    } as const;

    // Towers
    const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    this.towers = new InstancedBufferGeometry();
    this.towers.index = box.index;
    this.towers.setAttribute('position', box.getAttribute('position'));
    this.towers.setAttribute('normal', box.getAttribute('normal'));
    for (const [name, size] of [['aBase', 4], ['aShape', 4], ['aColor', 3], ['aColor2', 3], ['aInfo', 4]] as const) {
      this.towers.setAttribute(name, new InstancedBufferAttribute(new Float32Array(MAX_LAYERS * size), size));
    }
    this.towers.instanceCount = 0;
    const towerMesh = new Mesh(this.towers, new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: towerVert, fragmentShader: towerFrag, side: DoubleSide,
      uniforms: { uTime: this.time, uFlash: { value: this.flash }, uHeat: { value: this.heat }, uMirror: this.isMirror, ...lightUniforms },
    }));
    towerMesh.frustumCulled = false;
    towerMesh.layers.enable(LAYER_MIRRORED);
    this.scene.add(towerMesh);

    // Floor: a thin platform
    this.floorUniforms = {
      uTime: this.time,
      uSize: { value: FLOOR_GRID_SIZE },
      uResolution: { value: new Vector2(1, 1) },
      uReflection: { value: this.reflectionTarget.texture },
      uTileA: { value: new Vector3() },
      uTileB: { value: new Vector3() },
      uGrid: { value: new Vector3() },
      uRipples: { value: this.ripples },
      uRippleColor: { value: this.rippleColors },
      uCharacter: { value: new Vector3(4, 4, 1) },
      uCharacterColor: { value: new Vector3() },
      uTarget: { value: new Vector3() },
      uLinks: { value: this.gridLinks },
      uLinkInfo: { value: this.gridLinkInfo },
      uLinkCount: { value: 0 },
      uTaps: { value: this.gridTaps },
      uGridShow: { value: 0 },
      ...lightUniforms,
    };
    const half = FLOOR_GRID_SIZE / 2;
    const floor = new Mesh(
      new BoxGeometry(FLOOR_GRID_SIZE, 0.34, FLOOR_GRID_SIZE).translate(half, -0.17, half),
      new ShaderMaterial({ glslVersion: GLSL3, vertexShader: floorVert, fragmentShader: floorFrag, uniforms: this.floorUniforms }),
    );
    floor.frustumCulled = false;
    this.scene.add(floor);

    // Light shafts
    const quad = new PlaneGeometry(1, 1);
    this.beams = new InstancedBufferGeometry();
    this.beams.index = quad.index;
    this.beams.setAttribute('position', quad.getAttribute('position'));
    this.beams.setAttribute('uv', quad.getAttribute('uv'));
    this.beams.setAttribute('aBeam', new InstancedBufferAttribute(new Float32Array(MAX_MACHINES * 4), 4));
    this.beams.setAttribute('aBeamColor', new InstancedBufferAttribute(new Float32Array(MAX_MACHINES * 4), 4));
    this.beams.instanceCount = 0;
    this.beamMesh = new Mesh(this.beams, new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: beamVert, fragmentShader: beamFrag, side: DoubleSide, uniforms: { uTime: this.time }, ...additive,
    }));
    this.beamMesh.frustumCulled = false;
    this.beamMesh.renderOrder = 2;
    this.scene.add(this.beamMesh);

    // Particles
    const seeds = new Float32Array(PARTICLES * 4).map(() => Math.random());
    const dots = new BufferGeometry();
    dots.setAttribute('position', new BufferAttribute(new Float32Array(PARTICLES * 3), 3));
    dots.setAttribute('aSeed', new BufferAttribute(seeds, 4));
    this.particleUniforms = { uTime: this.time, uPixel: { value: 1 }, uSize: { value: FLOOR_GRID_SIZE }, ...lightUniforms };
    this.particles = new Points(dots, new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: particleVert, fragmentShader: particleFrag, uniforms: this.particleUniforms, ...additive,
    }));
    this.particles.frustumCulled = false;
    this.particles.renderOrder = 3;
    this.scene.add(this.particles);

    // Full-screen passes
    const pass = (fragmentShader: string, uniforms: Record<string, IUniform>) => new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: screenVert, fragmentShader, uniforms, depthTest: false, depthWrite: false,
    });
    this.hazeMaterial = pass(hazeFrag, {
      uTime: this.time, uAspect: { value: 1 }, uHazeA: { value: new Vector3() }, uHazeB: { value: new Vector3() }, uOffset: { value: new Vector2() },
    });
    this.downMaterial = pass(downFrag, { uTex: { value: null }, uTexel: { value: new Vector2() }, uPrefilter: { value: 0 } });
    this.upMaterial = pass(upFrag, { uTex: { value: null }, uBase: { value: null }, uTexel: { value: new Vector2() }, uSpread: { value: 0.85 } });
    this.compositeMaterial = pass(compositeFrag, {
      uScene: { value: this.sceneTarget.texture }, uBloom: { value: this.up[0].texture },
      uBloomGain: { value: BLOOM_GAIN },
    });
    this.screenQuad = new Mesh(new PlaneGeometry(2, 2), this.compositeMaterial);
    this.screenQuad.frustumCulled = false;
    this.screenScene.add(this.screenQuad);
    this.sky = new RoomSky(this.scene, this.time, this.hazeTarget.texture);
    this.sky.setReduced(false, HAZE_GAIN);

    const d = 30;
    this.camera.position.set(half + d, d * Math.SQRT2 * Math.tan(ELEVATION), half + d);
    this.camera.lookAt(half, 0, half);
    this.camera.updateMatrixWorld();
    // Second camera under the floor: same picture, world flipped upside down.
    this.mirror.matrixAutoUpdate = false;
    this.mirror.matrixWorldAutoUpdate = false;
    this.mirror.matrixWorldInverse.copy(this.camera.matrixWorldInverse).multiply(new Matrix4().makeScale(1, -1, 1));
    this.mirror.matrixWorld.copy(this.mirror.matrixWorldInverse).invert();
    this.mirror.layers.set(LAYER_MIRRORED);
  }

  setTheme(theme: RoomTheme) {
    (this.floorUniforms.uTileA.value as Vector3).set(...neon(theme.floorDark));
    (this.floorUniforms.uTileB.value as Vector3).set(...neon(theme.floorLight));
    (this.floorUniforms.uGrid.value as Vector3).set(...neon(theme.gridBorder));
    (this.hazeMaterial.uniforms.uHazeA.value as Vector3).set(...neon(theme.nebula1));
    (this.hazeMaterial.uniforms.uHazeB.value as Vector3).set(...neon(theme.nebula2));
    this.sky.setTheme(theme);
    this.lastHaze = -1;
  }

  setAscension(level: number) {
    this.sky.setAscension(level);
  }

  /** "Reduce Scene Glow": no bloom, haze, light shafts or particles. */
  setReduced(reduced: boolean) {
    this.reduced = reduced;
    this.particles.visible = !reduced;
    this.beamMesh.visible = !reduced;
    this.compositeMaterial.uniforms.uBloomGain.value = reduced ? 0 : BLOOM_GAIN;
    this.sky.setReduced(reduced, HAZE_GAIN);
  }

  setMachines(machines: RoomMachine[], colors: Record<MachineVariant, MachineColors>) {
    this.machines = machines.slice(0, MAX_MACHINES);
    this.machineOrder = this.machines.map(m => m.upgradeId);
    const firstFill = this.known.size === 0;
    const now = this.time.value;
    const base = this.towers.getAttribute('aBase') as InstancedBufferAttribute;
    const shape = this.towers.getAttribute('aShape') as InstancedBufferAttribute;
    const color = this.towers.getAttribute('aColor') as InstancedBufferAttribute;
    const color2 = this.towers.getAttribute('aColor2') as InstancedBufferAttribute;
    const info = this.towers.getAttribute('aInfo') as InstancedBufferAttribute;
    const beam = this.beams.getAttribute('aBeam') as InstancedBufferAttribute;
    const beamColor = this.beams.getAttribute('aBeamColor') as InstancedBufferAttribute;
    const seen = new Set<string>();
    let n = 0;

    this.machines.forEach((machine, index) => {
      seen.add(machine.upgradeId);
      const { tier, halfWidth, layerPx } = getTowerSize(machine);
      const step = layerPx / PX_PER_HEIGHT;
      const x = machine.gridCol + 0.5;
      const z = machine.gridRow + 0.5;
      const primary = neon(colors[machine.variant].primary);
      const secondary = neon(colors[machine.variant].secondary);
      const seed = (index * 0.37) % 1;

      const before = this.known.get(machine.upgradeId);
      const spawns = before?.spawns.slice(0, machine.stackCount) ?? [];
      if (before && machine.count > before.count) {
        this.flashById.set(machine.upgradeId, Math.max(this.flashById.get(machine.upgradeId) ?? 0, 0.35));
      }
      if (!firstFill && machine.stackCount > (before?.stack ?? 0)) {
        this.flashById.set(machine.upgradeId, 1);
        this.addRipple(x, z, primary, 1);
      }
      while (spawns.length < machine.stackCount) spawns.push(now + (firstFill ? spawns.length * 0.06 : 0));
      this.known.set(machine.upgradeId, { count: machine.count, stack: machine.stackCount, spawns });

      for (let layer = 0; layer < machine.stackCount && n < MAX_LAYERS; layer++, n++) {
        base.setXYZW(n, x, layer * step, z, halfWidth);
        shape.setXYZW(n, step * 0.93, FACE_STYLE[machine.variant], tier, (seed + layer * 0.173) % 1);
        color.setXYZ(n, ...primary);
        color2.setXYZ(n, ...secondary);
        info.setXYZW(n, index, layer === machine.stackCount - 1 ? 1 : 0, spawns[layer], 0);
      }

      const height = machine.stackCount * step;
      this.lightPos[index].set(x, height, z, halfWidth);
      this.lightBase[index].set(...primary);
      const beamGain = 0.10 + 0.035 * tier;
      beam.setXYZW(index, x, height, z, halfWidth * 2);
      beamColor.setXYZW(index, primary[0] * beamGain, primary[1] * beamGain, primary[2] * beamGain, 1.0 + tier * 0.35);
      this.placeHologram(machine, x, height, z, primary, tier, seed, spawns[machine.stackCount - 1]);
    });

    for (const id of Array.from(this.known.keys())) if (!seen.has(id)) this.known.delete(id);
    this.holograms.forEach((hologram, id) => {
      if (!seen.has(id)) this.removeHologram(hologram);
    });
    this.lightCount.value = this.machines.length;
    this.syncHeat();
    this.buildGridMeshes();
    this.towers.instanceCount = n;
    this.beams.instanceCount = this.machines.length;
    for (const attribute of [base, shape, color, color2, info, beam, beamColor]) attribute.needsUpdate = true;
  }

  private placeHologram(machine: RoomMachine, x: number, y: number, z: number, color: Rgb, tier: number, seed: number, spawn: number) {
    let hologram = this.holograms.get(machine.upgradeId);
    if (!hologram) {
      const shape = createHologram(machine.variant);
      if (!shape) return;
      const uniforms: Record<string, IUniform> = {
        uTime: this.time, uMirror: this.isMirror, uColor: { value: new Vector3() }, uSeed: { value: seed },
        uSpin: { value: shape.spin }, uSpawn: { value: spawn }, uGain: { value: 1 }, uDark: { value: 0 },
      };
      const mesh = new Mesh(shape.solid, new ShaderMaterial({
        glslVersion: GLSL3, vertexShader: holoVert, fragmentShader: holoFrag, uniforms, side: DoubleSide,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      }));
      const lines = new LineSegments(new EdgesGeometry(shape.solid, 25), new ShaderMaterial({
        glslVersion: GLSL3, vertexShader: holoVert, fragmentShader: lineFrag, uniforms,
      }));
      for (const object of [mesh, lines]) {
        object.frustumCulled = false;
        object.layers.enable(LAYER_MIRRORED);
        this.scene.add(object);
      }
      hologram = { upgradeId: machine.upgradeId, variant: machine.variant, mesh, lines, uniforms };
      this.holograms.set(machine.upgradeId, hologram);
    }
    const scale = 0.72 + tier * 0.11;
    for (const object of [hologram.mesh, hologram.lines]) {
      object.position.set(x, y + 0.24 + 0.14 * scale, z);
      object.scale.setScalar(scale);
    }
    (hologram.uniforms.uColor.value as Vector3).set(...color);
    hologram.uniforms.uSpawn.value = spawn;
  }

  private removeHologram(hologram: Hologram) {
    for (const object of [hologram.mesh, hologram.lines]) {
      this.scene.remove(object);
      object.geometry.dispose();
      (object.material as ShaderMaterial).dispose();
    }
    this.holograms.delete(hologram.upgradeId);
  }

  /** Camera of the HTML room: translate(panX, panY) scale(zoom) around the centre. */
  setView(zoom: number, panX: number, panY: number) {
    if (zoom === this.zoom && panX === this.panX && panY === this.panY) return;
    this.zoom = zoom;
    this.panX = panX;
    this.panY = panY;
    this.viewDirty = true;
  }

  setCharacter(x: number, z: number, color: string, seconds: number) {
    const now = this.time.value;
    const from = this.characterAt(now);
    this.character = { x, z, fromX: from.x, fromZ: from.z, start: now, seconds };
    (this.floorUniforms.uCharacterColor.value as Vector3).set(...neon(color));
  }

  private characterAt(now: number) {
    const { x, z, fromX, fromZ, start, seconds } = this.character;
    const t = seconds > 0 ? Math.min(1, Math.max(0, (now - start) / seconds)) : 1;
    return { x: fromX + (x - fromX) * t, z: fromZ + (z - fromZ) * t };
  }

  /** Room Grid: cables, Core taps and overheated towers. `show` 0 hides it, above 1 while arranging. */
  setGrid(grid: RoomGridView | null, show: number) {
    this.floorUniforms.uGridShow.value = grid ? show : 0;
    const links = grid?.links.slice(0, MAX_GRID_LINKS) ?? [];
    links.forEach((link, i) => {
      this.gridLinks[i].set(link.a.col + 0.5, link.a.row + 0.5, link.b.col + 0.5, link.b.row + 0.5);
      this.gridLinkInfo[i].set(link.family === 'crypto' ? 1 : 0, link.live ? 1 : 0);
    });
    this.floorUniforms.uLinkCount.value = links.length;
    this.gridTaps.forEach((tap, i) => {
      const t = grid?.taps[i];
      tap.set(t ? t.col + 0.5 : 0, t ? t.row + 0.5 : 0, t ? 1 : 0);
    });
    this.hotIds = new Set(grid?.hot ?? []);
    this.gridView = grid;
    this.gridShow = grid ? show : 0;
    this.syncHeat();
    this.buildGridMeshes();
  }

  /**
   * Links also show as a light bridge from tower top to tower top (the floor cable hides under the towers), and a
   * machine on a Core tap wears an amber ring on its top.
   */
  private buildGridMeshes() {
    for (const mesh of this.gridMeshes) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as ShaderMaterial).dispose();
    }
    this.gridMeshes = [];
    const grid = this.gridView;
    if (!grid || this.gridShow <= 0) return;
    const indexByTile = new Map(this.machines.map((m, i) => [`${m.gridRow}:${m.gridCol}`, i]));
    const top = (row: number, col: number) => {
      const i = indexByTile.get(`${row}:${col}`);
      return i === undefined ? null : new Vector3(col + 0.5, this.lightPos[i].y + 0.06, row + 0.5);
    };
    const material = (color: Rgb, gain: number) => new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: gridVert, fragmentShader: gridFrag, transparent: true, depthWrite: false,
      blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      uniforms: { uTime: this.time, uColor: { value: new Vector3(...color) }, uGain: { value: gain * Math.min(this.gridShow, 1.3) } },
    });
    for (const link of grid.links.slice(0, MAX_GRID_LINKS)) {
      const a = top(link.a.row, link.a.col);
      const b = top(link.b.row, link.b.col);
      if (!a || !b) continue;
      const length = a.distanceTo(b);
      const bridge = new Mesh(new BoxGeometry(0.05, 0.05, length), material(link.family === 'crypto' ? [1.0, 0.30, 0.22] : [0.15, 0.85, 1.0], link.live ? 1 : 0.22));
      bridge.position.copy(a).add(b).multiplyScalar(0.5);
      bridge.lookAt(b);
      bridge.frustumCulled = false;
      bridge.renderOrder = 2;
      this.scene.add(bridge);
      this.gridMeshes.push(bridge);
    }
    for (const tap of grid.taps) {
      const at = top(tap.row, tap.col);
      if (!at) continue;
      const ring = new Mesh(new TorusGeometry(0.34, 0.03, 6, 32).rotateX(Math.PI / 2), material([1.0, 0.62, 0.16], 1));
      ring.position.copy(at);
      ring.frustumCulled = false;
      ring.renderOrder = 2;
      this.scene.add(ring);
      this.gridMeshes.push(ring);
    }
  }

  private syncHeat() {
    this.heat.fill(0);
    this.machineOrder.forEach((id, i) => { if (this.hotIds.has(id)) this.heat[i] = 1; });
  }

  setDropTarget(tile: { row: number; col: number; blocked: boolean } | null) {
    (this.floorUniforms.uTarget.value as Vector3).set(tile?.col ?? 0, tile?.row ?? 0, tile ? (tile.blocked ? 2 : 1) : 0);
  }

  /** Shock wave on the floor under a click. x and y are CSS pixels inside the canvas. */
  click(x: number, y: number, strong: boolean, color: string) {
    const sx = (x - this.width / 2 - this.panX) / this.zoom;
    const sy = (y - this.height / 2 - this.panY) / this.zoom;
    const u = sx / (TILE_WIDTH / 2);
    const v = sy / (TILE_WIDTH / 4);
    const half = FLOOR_GRID_SIZE / 2;
    this.addRipple(half + (u + v) / 2, half + (v - u) / 2, neon(color), strong ? 1.6 : 0.7);
  }

  /** A skill fired on this machine: light the tower up for a moment. */
  flashMachine(upgradeId: string) {
    this.flashById.set(upgradeId, 1);
  }

  private addRipple(x: number, z: number, color: Rgb, strength: number) {
    this.ripples[this.nextRipple].set(x, z, 0, strength);
    this.rippleColors[this.nextRipple].set(...color);
    this.nextRipple = (this.nextRipple + 1) % MAX_RIPPLES;
  }

  resize(width: number, height: number, devicePixelRatio: number) {
    if (width < 2 || height < 2) return;
    // At most ~3.7 megapixels (1440p): a 4K screen gets a slightly softer picture instead of a slow one.
    const budget = Math.sqrt(3_700_000 / (width * height));
    const ratio = Math.min(devicePixelRatio, 2, budget) * this.quality;
    if (width === this.width && height === this.height && ratio === this.pixelRatio) return;
    this.width = width;
    this.height = height;
    this.pixelRatio = ratio;
    const w = Math.max(2, Math.round(width * ratio));
    const h = Math.max(2, Math.round(height * ratio));
    this.renderer.setSize(w, h, false);
    this.sceneTarget.setSize(w, h);
    this.reflectionTarget.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    this.hazeTarget.setSize(Math.ceil(width / 8), Math.ceil(height / 8));
    for (let i = 0; i < BLOOM_LEVELS; i++) {
      const s = 2 ** (i + 1);
      this.down[i].setSize(Math.max(1, Math.round(w / s)), Math.max(1, Math.round(h / s)));
      this.up[i]?.setSize(Math.max(1, Math.round(w / s)), Math.max(1, Math.round(h / s)));
    }
    (this.floorUniforms.uResolution.value as Vector2).set(w, h);
    this.hazeMaterial.uniforms.uAspect.value = width / height;
    this.viewDirty = true;
    this.lastHaze = -1;
  }

  private updateView() {
    if (!this.viewDirty) return;
    this.viewDirty = false;
    const k = PX_PER_UNIT * this.zoom;
    for (const camera of [this.camera, this.mirror]) {
      camera.left = (-this.width / 2 - this.panX) / k;
      camera.right = (this.width / 2 - this.panX) / k;
      camera.top = (this.height / 2 + this.panY) / k;
      camera.bottom = (-this.height / 2 + this.panY) / k;
      camera.updateProjectionMatrix();
    }
    this.sky.setView(this.width, this.height, this.zoom, this.panX, this.panY, this.pixelRatio);
    this.particleUniforms.uPixel.value = this.pixelRatio * Math.sqrt(this.zoom);
    (this.hazeMaterial.uniforms.uOffset.value as Vector2).set(this.panX / this.height, -this.panY / this.height);
  }

  /**
   * Shader times are 32-bit floats: after a night of idling, small steps would get lost and the motion would stutter.
   * Every few hours the clock goes back, together with every stored start time.
   */
  private rewindClock() {
    this.time.value -= CLOCK_LIMIT;
    this.character.start -= CLOCK_LIMIT;
    this.lastHaze = -1;
    this.known.forEach(known => { known.spawns = known.spawns.map(spawn => spawn - CLOCK_LIMIT); });
    this.holograms.forEach(hologram => { hologram.uniforms.uSpawn.value -= CLOCK_LIMIT; });
    const info = this.towers.getAttribute('aInfo') as InstancedBufferAttribute;
    for (let i = 0; i < info.count; i++) info.setZ(i, info.getZ(i) - CLOCK_LIMIT);
    info.needsUpdate = true;
    this.sky.shiftClock(-CLOCK_LIMIT);
  }

  render(nowSeconds: number) {
    const dt = Math.min(0.1, Math.max(0, nowSeconds - (this.lastRender || nowSeconds)));
    this.lastRender = nowSeconds;
    this.time.value += dt;
    if (this.time.value > CLOCK_LIMIT) this.rewindClock();
    const t = this.time.value;
    this.updateView();

    this.machineOrder.forEach((id, i) => {
      const f = (this.flashById.get(id) ?? 0) * Math.exp(-dt * 4.5);
      this.flashById.set(id, f);
      this.flash[i] = f;
      const breathe = 0.86 + 0.14 * Math.sin(t * (1.6 + (i % 5) * 0.23) + i * 1.7);
      this.lightColor[i].copy(this.lightBase[i]).multiplyScalar(breathe * (1 + f * 0.9));
      const hologram = this.holograms.get(id);
      if (hologram) hologram.uniforms.uGain.value = 0.85 + f * 0.8;
    });
    for (const ripple of this.ripples) {
      if (ripple.w <= 0) continue;
      ripple.z += dt;
      if (ripple.z > 2) ripple.w = 0;
    }
    this.sky.update();
    const spot = this.characterAt(t);
    (this.floorUniforms.uCharacter.value as Vector3).set(spot.x, spot.z, 1);

    const r = this.renderer;
    r.setRenderTarget(this.reflectionTarget);
    r.clear();
    this.isMirror.value = 1;
    r.render(this.scene, this.mirror);
    this.isMirror.value = 0;

    r.setRenderTarget(this.sceneTarget);
    r.clear();
    r.render(this.scene, this.camera);

    if (!this.reduced) {
      if (this.lastHaze < 0 || t - this.lastHaze > HAZE_INTERVAL) {
        this.lastHaze = t;
        this.pass(this.hazeMaterial, this.hazeTarget);
      }
      this.bloom();
    }
    this.pass(this.compositeMaterial, null);
  }

  private pass(material: ShaderMaterial, target: WebGLRenderTarget | null) {
    this.screenQuad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.screenScene, this.camera);
  }

  private bloom() {
    const downUniforms = this.downMaterial.uniforms;
    let source: WebGLRenderTarget = this.sceneTarget;
    this.down.forEach((target, i) => {
      downUniforms.uTex.value = source.texture;
      downUniforms.uTexel.value.set(1 / source.width, 1 / source.height);
      downUniforms.uPrefilter.value = i === 0 ? 1 : 0;
      this.pass(this.downMaterial, target);
      source = target;
    });
    const upUniforms = this.upMaterial.uniforms;
    for (let i = BLOOM_LEVELS - 2; i >= 0; i--) {
      upUniforms.uTex.value = source.texture;
      upUniforms.uBase.value = this.down[i].texture as Texture;
      upUniforms.uTexel.value.set(1 / source.width, 1 / source.height);
      this.pass(this.upMaterial, this.up[i]);
      source = this.up[i];
    }
  }

  /**
   * Called with the time between two frames. A graphics card that cannot keep up gets a lower resolution
   * (down to half) instead of a slow game. It never goes back up, so the picture does not flip-flop.
   */
  reportFrameTime(ms: number, targetMs: number): boolean {
    if (this.options.fixedQuality || this.quality <= 0.5) return false;
    this.slowFrames = ms > targetMs * 1.6 && ms < 400 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 2);
    if (this.slowFrames < 90) return false;
    this.slowFrames = 0;
    this.quality = Math.max(0.5, this.quality - 0.2);
    return true;
  }

  dispose() {
    this.holograms.forEach(hologram => this.removeHologram(hologram));
    this.gridView = null;
    this.buildGridMeshes();
    this.sky.dispose();
    this.scene.traverse(object => {
      const mesh = object as Mesh;
      mesh.geometry?.dispose();
      (mesh.material as ShaderMaterial | undefined)?.dispose();
    });
    for (const material of [this.hazeMaterial, this.downMaterial, this.upMaterial, this.compositeMaterial]) material.dispose();
    this.screenQuad.geometry.dispose();
    for (const target of [this.sceneTarget, this.reflectionTarget, this.hazeTarget, ...this.down, ...this.up]) target.dispose();
    this.renderer.dispose();
  }
}
