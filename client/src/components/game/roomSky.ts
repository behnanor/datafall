// What floats in the space around the room: planets, stars, sprites and passing ships. Data only, shared by the
// classic (HTML/SVG) room and the WebGL room, so both show the same sky for an ascension level.

const SKY_TOP_MIN_Y_PERCENT = 4;
const SKY_TOP_MAX_Y_PERCENT = 34;
const SKY_BOTTOM_MIN_Y_PERCENT = 62;
const SKY_BOTTOM_MAX_Y_PERCENT = 92;

export type SpaceshipType = 'ufo' | 'rocket' | 'shuttle' | 'frigate' | 'asteroid' | 'voyager1';

export interface SpaceshipState {
  id: number;
  type: SpaceshipType;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  duration: number;
  size: number;
}

export interface PlanetConfig {
  id: number;
  x: number;
  y: number;
  size: number;
  type: 'gas' | 'rocky' | 'ice' | 'ringed';
  color1: string;
  color2: string;
  ringColor?: string;
  orbitDuration: number;
  glowColor: string;
}

export type SpaceSpriteKind = 'asteroid' | 'satellite' | 'crystal' | 'relic' | 'drone' | 'comet' | 'rift' | 'whale';
export type SpaceSpriteMotion = 'idle' | 'float' | 'drift' | 'sweep';

export interface SpaceSpriteConfig {
  id: string;
  kind: SpaceSpriteKind;
  x: number;
  y: number;
  size: number;
  opacity: number;
  rotate: number;
  driftX: number;
  driftY: number;
  duration: number;
  delay: number;
  motion: SpaceSpriteMotion;
  accent: string;
  secondary: string;
  glow: string;
}

function createSeededRandom(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pickFromPool<T>(pool: readonly T[], random: () => number): T {
  const index = Math.floor(random() * pool.length);
  return pool[index];
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function randomInRange(random: () => number, min: number, max: number): number {
  return min + random() * (max - min);
}

function pickSkyBandY(random: () => number, topWeight: number = 0.52): number {
  const useTopBand = random() < topWeight;
  return useTopBand
    ? randomInRange(random, SKY_TOP_MIN_Y_PERCENT, SKY_TOP_MAX_Y_PERCENT)
    : randomInRange(random, SKY_BOTTOM_MIN_Y_PERCENT, SKY_BOTTOM_MAX_Y_PERCENT);
}

interface PlanetPalette {
  color1: string;
  color2: string;
  ringColor: string;
  glowColor: string;
}

export interface AmbientStar {
  id: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
  color: string;
  duration: number;
  delay: number;
}

export const PLANET_PALETTES: PlanetPalette[] = [
  { color1: '#7c3aed', color2: '#4c1d95', ringColor: 'rgba(167, 139, 250, 0.4)', glowColor: 'rgba(139, 92, 246, 0.3)' },
  { color1: '#67e8f9', color2: '#0e7490', ringColor: 'rgba(34, 211, 238, 0.4)', glowColor: 'rgba(6, 182, 212, 0.3)' },
  { color1: '#f59e0b', color2: '#78350f', ringColor: 'rgba(251, 191, 36, 0.45)', glowColor: 'rgba(245, 158, 11, 0.28)' },
  { color1: '#f472b6', color2: '#831843', ringColor: 'rgba(244, 114, 182, 0.42)', glowColor: 'rgba(236, 72, 153, 0.28)' },
  { color1: '#4ade80', color2: '#14532d', ringColor: 'rgba(74, 222, 128, 0.4)', glowColor: 'rgba(34, 197, 94, 0.26)' },
];

const SPACE_SPRITE_PALETTES: Array<{ accent: string; secondary: string; glow: string }> = [
  { accent: '#22d3ee', secondary: '#0e7490', glow: 'rgba(34, 211, 238, 0.55)' },
  { accent: '#a78bfa', secondary: '#6d28d9', glow: 'rgba(167, 139, 250, 0.55)' },
  { accent: '#fbbf24', secondary: '#92400e', glow: 'rgba(251, 191, 36, 0.55)' },
  { accent: '#34d399', secondary: '#065f46', glow: 'rgba(52, 211, 153, 0.5)' },
  { accent: '#f472b6', secondary: '#9d174d', glow: 'rgba(244, 114, 182, 0.5)' },
];

export function buildAmbientPlanets(ascensionLevel: number): PlanetConfig[] {
  const safeAscension = Math.max(0, Math.floor(ascensionLevel));
  const random = createSeededRandom((safeAscension + 1) * 1301081);
  const types: PlanetConfig['type'][] = ['gas', 'rocky', 'ice', 'ringed'];
  const count = clampNumber(5 + Math.floor(safeAscension / 10), 5, 9);
  const planets: PlanetConfig[] = [];

  for (let i = 0; i < count; i++) {
    const palette = pickFromPool(PLANET_PALETTES, random);
    const type = pickFromPool(types, random);
    const size = 8 + random() * 14 + Math.min(8, safeAscension * 0.18);
    planets.push({
      id: i + 1,
      x: 6 + random() * 88,
      y: pickSkyBandY(random, 0.52),
      size,
      type,
      color1: palette.color1,
      color2: palette.color2,
      ringColor: type === 'ringed' ? palette.ringColor : undefined,
      orbitDuration: 55 + random() * 110,
      glowColor: palette.glowColor,
    });
  }

  return planets;
}

export function buildAmbientStars(ascensionLevel: number): AmbientStar[] {
  const safeAscension = Math.max(0, Math.floor(ascensionLevel));
  const random = createSeededRandom((safeAscension + 11) * 196613);
  const colors = [
    'rgba(34, 211, 238, 0.45)',
    'rgba(167, 139, 250, 0.42)',
    'rgba(251, 191, 36, 0.38)',
    'rgba(244, 114, 182, 0.35)',
  ];
  const count = clampNumber(20 + safeAscension, 20, 46);

  return Array.from({ length: count }, (_, index) => ({
    id: `ambient-star-${safeAscension}-${index}`,
    x: 4 + random() * 92,
    y: pickSkyBandY(random, 0.5),
    size: 1 + random() * 2.4,
    opacity: 0.25 + random() * 0.5,
    color: pickFromPool(colors, random),
    duration: 1.8 + random() * 2.6,
    delay: random() * 2.4,
  }));
}

export function buildAscensionSpaceField(ascensionLevel: number): { staticSprites: SpaceSpriteConfig[]; animatedSprites: SpaceSpriteConfig[] } {
  const safeAscension = Math.max(0, Math.floor(ascensionLevel));
  const random = createSeededRandom((safeAscension + 17) * 777733);

  const staticPool: SpaceSpriteKind[] = ['asteroid', 'satellite', 'crystal'];
  if (safeAscension >= 2) staticPool.push('relic');
  if (safeAscension >= 7) staticPool.push('drone');
  if (safeAscension >= 14) staticPool.push('rift');
  if (safeAscension >= 24) staticPool.push('whale');

  const animatedPool: SpaceSpriteKind[] = ['comet', 'drone', 'crystal'];
  if (safeAscension >= 5) animatedPool.push('rift');
  if (safeAscension >= 12) animatedPool.push('relic');
  if (safeAscension >= 22) animatedPool.push('whale');

  const sizeRangeByKind: Record<SpaceSpriteKind, { min: number; max: number }> = {
    asteroid: { min: 12, max: 24 },
    satellite: { min: 14, max: 26 },
    crystal: { min: 13, max: 24 },
    relic: { min: 16, max: 30 },
    drone: { min: 12, max: 22 },
    comet: { min: 16, max: 30 },
    rift: { min: 18, max: 34 },
    whale: { min: 28, max: 48 },
  };

  const staticCount = clampNumber(8 + Math.floor(safeAscension * 0.35), 8, 22);
  const animatedCount = clampNumber(4 + Math.floor(safeAscension * 0.16), 4, 10);

  const createSprite = (prefix: string, index: number, kind: SpaceSpriteKind, animated: boolean): SpaceSpriteConfig => {
    const palette = pickFromPool(SPACE_SPRITE_PALETTES, random);
    const range = sizeRangeByKind[kind];
    const isSweep = animated && kind === 'comet';
    const startsFromLeft = random() > 0.5;
    const size = range.min + random() * (range.max - range.min) + Math.min(9, safeAscension * 0.12);
    const motion: SpaceSpriteMotion = isSweep
      ? 'sweep'
      : animated
        ? (random() > 0.5 ? 'drift' : 'float')
        : (random() > 0.72 ? 'float' : 'idle');

    const x = isSweep
      ? (startsFromLeft ? -20 - random() * 20 : 112 + random() * 20)
      : 4 + random() * 92;
    const y = kind === 'whale'
      ? pickSkyBandY(random, 0.46)
      : pickSkyBandY(random, 0.5);
    const driftX = isSweep
      ? (startsFromLeft ? 150 + random() * 26 : -(150 + random() * 26))
      : (random() - 0.5) * (animated ? 18 : 10);
    const driftY = isSweep
      ? (random() - 0.5) * 18
      : (random() - 0.5) * (animated ? 12 : 8);
    const duration = isSweep ? 15 + random() * 12 : 6 + random() * 10;
    const opacity = animated ? (0.46 + random() * 0.38) : (0.28 + random() * 0.42);

    return {
      id: `${prefix}-${safeAscension}-${index}`,
      kind,
      x,
      y,
      size,
      opacity,
      rotate: random() * 360,
      driftX,
      driftY,
      duration,
      delay: random() * 7,
      motion,
      accent: palette.accent,
      secondary: palette.secondary,
      glow: palette.glow,
    };
  };

  const staticSprites = Array.from({ length: staticCount }, (_, index) => {
    const kind = pickFromPool(staticPool, random);
    return createSprite('static', index, kind, false);
  });
  const animatedSprites = Array.from({ length: animatedCount }, (_, index) => {
    const kind = pickFromPool(animatedPool, random);
    return createSprite('animated', index, kind, true);
  });

  return { staticSprites, animatedSprites };
}

export function createSpaceship(safeAscension: number): SpaceshipState {
  const types: SpaceshipType[] = safeAscension >= 12
    ? ['ufo', 'rocket', 'shuttle', 'frigate', 'asteroid', 'voyager1']
    : safeAscension >= 6
      ? ['ufo', 'rocket', 'shuttle', 'asteroid', 'voyager1']
      : ['ufo', 'rocket', 'shuttle', 'asteroid'];
  const type = types[Math.floor(Math.random() * types.length)];
  
  const direction = Math.random();
  let startX: number, startY: number, endX: number, endY: number;
  
  if (direction < 0.4) {
    startX = -50;
    startY = pickSkyBandY(Math.random, 0.56);
    endX = 110;
    endY = clampNumber(startY + (Math.random() - 0.5) * 10, SKY_TOP_MIN_Y_PERCENT, SKY_BOTTOM_MAX_Y_PERCENT);
  } else if (direction < 0.8) {
    startX = 110;
    startY = pickSkyBandY(Math.random, 0.56);
    endX = -50;
    endY = clampNumber(startY + (Math.random() - 0.5) * 10, SKY_TOP_MIN_Y_PERCENT, SKY_BOTTOM_MAX_Y_PERCENT);
  } else {
    startX = Math.random() * 100;
    startY = -10;
    endX = startX + (Math.random() - 0.5) * 40;
    endY = pickSkyBandY(Math.random, 0.5);
  }
  
  const sizeBoost = Math.min(8, safeAscension * 0.15);
  const speedBonus = Math.min(5, safeAscension * 0.12);
  let size = 14 + Math.random() * 10 + sizeBoost;
  let duration = clampNumber(9.2 + Math.random() * 7.4 - speedBonus, 4.8, 14.5);
  if (type === 'asteroid') {
    size *= 1.25;
    duration *= 0.86;
  } else if (type === 'voyager1') {
    size *= 1.05;
    duration *= 1.08;
  }
  
  return {
    id: Date.now(),
    type,
    startX,
    startY,
    endX,
    endY,
    duration,
    size,
  };
}

/** The sky gets darker and fuller of stars with every ascension. */
export function getDeepSpaceGrading(safeAscensionLevel: number) {
  const deepSpaceProgress = clampNumber(safeAscensionLevel / 60, 0, 1);
  const ascensionBandEarly = clampNumber(safeAscensionLevel / 10, 0, 1); // 0-10
  const ascensionBandMid = clampNumber((safeAscensionLevel - 10) / 20, 0, 1); // 10-30
  const ascensionBandLate = clampNumber((safeAscensionLevel - 30) / 30, 0, 1); // 30+
  const starLayerCount = 48 + Math.min(28, Math.floor(safeAscensionLevel * 0.8));
  const nebulaFade = 1 - deepSpaceProgress * 0.38;
  const deepSpaceTintAlpha =
    0.035 +
    ascensionBandEarly * 0.035 +
    ascensionBandMid * 0.085 +
    ascensionBandLate * 0.09;
  const deepSpaceMultiplyAlpha =
    0.025 +
    ascensionBandEarly * 0.025 +
    ascensionBandMid * 0.06 +
    ascensionBandLate * 0.075;
  const deepSpaceEdgeShadeAlpha =
    0.07 +
    ascensionBandEarly * 0.03 +
    ascensionBandMid * 0.08 +
    ascensionBandLate * 0.11;
  const deepSpaceHazeAlpha =
    0.018 +
    ascensionBandEarly * 0.018 +
    ascensionBandMid * 0.03 +
    ascensionBandLate * 0.045;
  return { starLayerCount, deepSpaceProgress, nebulaFade, deepSpaceTintAlpha, deepSpaceMultiplyAlpha, deepSpaceEdgeShadeAlpha, deepSpaceHazeAlpha };
}

export function buildBackgroundStars(starLayerCount: number, deepSpaceProgress: number) {
  return Array.from({ length: starLayerCount }, (_, index) => {
    const n = index + 1;
    const x = (n * 17.31 + n * n * 0.7) % 100;
    const y = (n * 23.71 + n * 0.9 + n * n * 0.13) % 100;
    const bright = n % 11 === 0;
    const medium = n % 5 === 0;
    const size = bright ? 2.2 : medium ? 1.5 : 1;
    const opacityBase = bright ? 0.4 : medium ? 0.28 : 0.18;
    const opacity = opacityBase * (0.78 + deepSpaceProgress * 0.55);
    const color = n % 9 === 0
      ? 'rgba(167, 139, 250, 1)'
      : n % 7 === 0
        ? 'rgba(34, 211, 238, 1)'
        : 'rgba(248, 250, 252, 1)';

    return {
      id: `bg-star-${n}`,
      x,
      y,
      size,
      opacity,
      color,
    };
  });
}
