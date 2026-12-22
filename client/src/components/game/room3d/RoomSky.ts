import {
  AddEquation, BufferAttribute, BufferGeometry, CustomBlending, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Points, ShaderMaterial, Vector2, Vector3, Vector4,
  type IUniform, type Scene, type Texture,
} from 'three';
import type { OrbitalPlanetConfig } from '../CyberpunkRoom';
import { parseColor } from '../roomLayout';
import {
  buildAmbientPlanets, buildAmbientStars, buildAscensionSpaceField, buildBackgroundStars, createSpaceship, getDeepSpaceGrading,
} from '../roomSky';
import { SHIP_TYPES, SPRITE_KINDS, createShipAtlas, createSpriteAtlas } from './skyAtlas';
import {
  backdropFrag, backdropVert, orbitalFrag, orbitalVert, planetFrag, planetVert, shipFrag, shipVert, spriteFrag, spriteVert,
  starFrag, starVert,
} from './skyShaders';

const MAX_SHIPS = 4;
const PLANET_KINDS = ['gas', 'rocky', 'ice', 'ringed'];
const MOTIONS = ['idle', 'float', 'drift', 'sweep'];

// Shader type, size of the old drawing (it defines the position) and radius in pixels.
const ORBITAL: Partial<Record<OrbitalPlanetConfig['type'], { type: number; box: [number, number]; radius: number }>> = {
  crystal: { type: 0, box: [200, 200], radius: 90 },
  lava: { type: 1, box: [220, 220], radius: 100 },
  gas_giant: { type: 2, box: [260, 200], radius: 92 },
  black_hole: { type: 3, box: [200, 200], radius: 100 },
  binary_star: { type: 4, box: [240, 180], radius: 78 },
  nebula: { type: 5, box: [280, 200], radius: 110 },
  death_star: { type: 6, box: [180, 170], radius: 74 },
};

const color = (value: string | undefined, fallback = '#ffffff'): [number, number, number] => {
  const { r, g, b } = parseColor(value ?? fallback);
  return [r / 255, g / 255, b / 255];
};

/** Everything behind the room: backdrop, stars, planets, drifting sprites and passing ships. */
export class RoomSky {
  private uniforms: Record<string, IUniform>;
  private backdrop: Record<string, IUniform>;
  private orbital: Record<string, IUniform>;
  private objects: Array<Mesh | Points> = [];
  private stars: Points;
  private planets: Mesh;
  private sprites: Mesh;
  private ships: Mesh;
  private orbitalMesh: Mesh;
  private textures: Texture[];
  private ascension = -1;
  private hasOrbital = false;
  private nextShipAt = 0;
  private nextShip = 0;

  constructor(scene: Scene, private time: IUniform<number>, haze: Texture) {
    this.uniforms = {
      uTime: time,
      uView: { value: new Vector2(1, 1) },
      uCamera: { value: new Vector3(1, 0, 0) },
      uMotion: { value: 1 },
      uPixelRatio: { value: 1 },
    };
    const spriteAtlas = createSpriteAtlas();
    const shipAtlas = createShipAtlas();
    this.textures = [spriteAtlas, shipAtlas];
    this.backdrop = {
      uBackground: { value: new Vector3() }, uHaze: { value: haze }, uHazeGain: { value: 0 }, uGrade: { value: new Vector4() },
    };
    this.orbital = {
      uTime: time, uView: this.uniforms.uView, uCamera: this.uniforms.uCamera,
      uPlace: { value: new Vector4() }, uBox: { value: new Vector2() }, uType: { value: 0 },
      uPrimary: { value: new Vector3() }, uSecondary: { value: new Vector3() }, uAccent: { value: new Vector3() },
      uRing: { value: new Vector3() }, uRings: { value: 0 }, uGain: { value: 0.92 },
    };

    const material = (vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform>, opaque = false) =>
      new ShaderMaterial({
        glslVersion: GLSL3, vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false,
        // Colours are premultiplied: alpha 0 adds light, alpha 1 covers what is behind.
        ...(opaque ? { blending: NoBlending } : {
          blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
        }),
      });
    const add = <T extends Mesh | Points>(object: T, order: number): T => {
      object.frustumCulled = false;
      object.renderOrder = order;
      scene.add(object);
      this.objects.push(object);
      return object;
    };

    add(new Mesh(new PlaneGeometry(2, 2), material(backdropVert, backdropFrag, this.backdrop, true)), -20);
    this.stars = add(new Points(new BufferGeometry(), material(starVert, starFrag, this.uniforms)), -19);
    this.orbitalMesh = add(new Mesh(new PlaneGeometry(1, 1), material(orbitalVert, orbitalFrag, this.orbital)), -18);
    this.orbitalMesh.visible = false;
    this.planets = add(new Mesh(new BufferGeometry(), material(planetVert, planetFrag, this.uniforms)), -17);
    this.sprites = add(new Mesh(new BufferGeometry(), material(spriteVert, spriteFrag, {
      ...this.uniforms, uAtlas: { value: spriteAtlas }, uCells: { value: SPRITE_KINDS.length },
    })), -16);
    this.ships = add(new Mesh(
      this.quads({ aPath: [4, new Array(MAX_SHIPS * 4).fill(0)], aFlight: [4, new Array(MAX_SHIPS * 4).fill(-1000)] }, MAX_SHIPS),
      material(shipVert, shipFrag, { ...this.uniforms, uAtlas: { value: shipAtlas }, uCells: { value: SHIP_TYPES.length } }),
    ), -15);
  }

  private quads(attributes: Record<string, [number, number[]]>, count: number) {
    const quad = new PlaneGeometry(1, 1);
    const geometry = new InstancedBufferGeometry();
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.getAttribute('position'));
    for (const [name, [size, values]] of Object.entries(attributes)) {
      geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(values), size));
    }
    geometry.instanceCount = count;
    return geometry;
  }

  setTheme(theme: { background: string; orbitalPlanet?: OrbitalPlanetConfig }) {
    // The final tone curve brightens dark colours a little: undo that, so the background matches the theme exactly.
    (this.backdrop.uBackground.value as Vector3).set(
      ...color(theme.background).map(v => -Math.log(1 - Math.min(v, 0.95)) / 1.25) as [number, number, number]
    );
    const planet = theme.orbitalPlanet;
    const shape = planet && ORBITAL[planet.type];
    this.hasOrbital = !!planet;
    this.orbitalMesh.visible = !!shape;
    if (planet && shape) {
      (this.orbital.uPlace.value as Vector4).set(
        parseFloat(planet.position?.left ?? '5'), parseFloat(planet.position?.top ?? '5'), shape.radius, planet.scale || 1,
      );
      (this.orbital.uBox.value as Vector2).set(...shape.box);
      this.orbital.uType.value = shape.type;
      (this.orbital.uPrimary.value as Vector3).set(...color(planet.primaryColor));
      (this.orbital.uSecondary.value as Vector3).set(...color(planet.secondaryColor));
      (this.orbital.uAccent.value as Vector3).set(...color(planet.accentColor, planet.primaryColor));
      (this.orbital.uRing.value as Vector3).set(...color(planet.ringColor, planet.primaryColor));
      this.orbital.uRings.value = planet.hasRings ? 1 : 0;
    }
    // A theme with its own planet replaces the small ones.
    this.planets.visible = !this.hasOrbital;
    this.rebuildStars();
  }

  setAscension(level: number) {
    const ascension = Math.max(0, Math.floor(level));
    if (ascension === this.ascension) return;
    this.ascension = ascension;
    const grading = getDeepSpaceGrading(ascension);
    (this.backdrop.uGrade.value as Vector4).set(
      grading.deepSpaceTintAlpha, grading.deepSpaceMultiplyAlpha, grading.deepSpaceEdgeShadeAlpha, grading.deepSpaceHazeAlpha,
    );
    this.rebuildStars();

    const planets = buildAmbientPlanets(ascension);
    this.planets.geometry.dispose();
    this.planets.geometry = this.quads({
      aPlace: [4, planets.flatMap(p => [p.x, p.y, p.size * 1.45, p.orbitDuration / 10])],
      aKind: [4, planets.flatMap(p => [PLANET_KINDS.indexOf(p.type), (p.x * 0.137) % 1, 0, 0])],
      aLight: [3, planets.flatMap(p => color(p.color1))],
      aDark: [3, planets.flatMap(p => color(p.color2))],
    }, planets.length);

    const field = buildAscensionSpaceField(ascension);
    const sprites = [...field.staticSprites, ...field.animatedSprites];
    this.sprites.geometry.dispose();
    this.sprites.geometry = this.quads({
      aPlace: [4, sprites.flatMap(s => [s.x, s.y, s.size * 1.15, s.opacity])],
      aMove: [4, sprites.flatMap(s => [s.driftX, s.driftY, s.duration * (s.motion === 'sweep' ? 1.8 : 1.4), s.delay])],
      aLook: [4, sprites.flatMap(s => [
        SPRITE_KINDS.indexOf(s.kind),
        // Whales swim level, everything else floats at any angle.
        s.kind === 'whale' ? 0 : (s.rotate * Math.PI) / 180,
        MOTIONS.indexOf(s.motion),
        s.kind === 'rift' || s.kind === 'relic' ? 1 : 0,
      ])],
      aAccent: [3, sprites.flatMap(s => color(s.accent))],
      aSecondary: [3, sprites.flatMap(s => color(s.secondary))],
    }, sprites.length);
    this.scheduleShip(Math.max(2.5, 7 - ascension * 0.12) + Math.random() * 6);
  }

  private rebuildStars() {
    if (this.ascension < 0) return;
    const { starLayerCount, deepSpaceProgress } = getDeepSpaceGrading(this.ascension);
    const steady = buildBackgroundStars(starLayerCount, deepSpaceProgress);
    const twinkling = this.hasOrbital ? [] : buildAmbientStars(this.ascension);
    const place = [...steady, ...twinkling].flatMap(s => [s.x, s.y, s.size, s.opacity]);
    const look = [
      ...steady.flatMap((s, i) => [...color(s.color), i % 3 === 0 ? 0.7 + (i % 5) * 0.2 : 0]),
      ...twinkling.flatMap(s => [...color(s.color), 6.28318 / s.duration]),
    ];
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array((place.length / 4) * 3), 3));
    geometry.setAttribute('aStar', new BufferAttribute(new Float32Array(place), 4));
    geometry.setAttribute('aStarColor', new BufferAttribute(new Float32Array(look), 4));
    this.stars.geometry.dispose();
    this.stars.geometry = geometry;
  }

  setReduced(reduced: boolean, hazeGain: number) {
    this.uniforms.uMotion.value = reduced ? 0 : 1;
    this.backdrop.uHazeGain.value = reduced ? 0 : hazeGain;
  }

  setView(width: number, height: number, zoom: number, panX: number, panY: number, pixelRatio: number) {
    (this.uniforms.uView.value as Vector2).set(width, height);
    (this.uniforms.uCamera.value as Vector3).set(zoom, panX, panY);
    this.uniforms.uPixelRatio.value = pixelRatio;
  }

  private scheduleShip(seconds: number) {
    this.nextShipAt = this.time.value + seconds;
  }

  /** Keeps ships on course when the scene clock is set back. */
  shiftClock(seconds: number) {
    this.nextShipAt += seconds;
    const flight = this.ships.geometry.getAttribute('aFlight') as InstancedBufferAttribute;
    for (let i = 0; i < flight.count; i++) flight.setX(i, flight.getX(i) + seconds);
    flight.needsUpdate = true;
  }

  update() {
    if (this.ascension < 0 || this.time.value < this.nextShipAt) return;
    const ship = createSpaceship(this.ascension);
    const path = this.ships.geometry.getAttribute('aPath') as InstancedBufferAttribute;
    const flight = this.ships.geometry.getAttribute('aFlight') as InstancedBufferAttribute;
    path.setXYZW(this.nextShip, ship.startX, ship.startY, ship.endX, ship.endY);
    flight.setXYZW(this.nextShip, this.time.value, ship.duration, ship.size, SHIP_TYPES.indexOf(ship.type));
    path.needsUpdate = true;
    flight.needsUpdate = true;
    this.nextShip = (this.nextShip + 1) % MAX_SHIPS;
    this.scheduleShip(Math.max(5.5, 22 - this.ascension * 0.42) + Math.random() * Math.max(8, 28 - this.ascension * 0.3));
  }

  dispose() {
    for (const object of this.objects) {
      object.geometry.dispose();
      (object.material as ShaderMaterial).dispose();
    }
    for (const texture of this.textures) texture.dispose();
  }
}
