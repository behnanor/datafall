import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from 'three';
import type { SpaceSpriteKind, SpaceshipType } from '../roomSky';

// The shapes of the HTML sky, drawn once into textures. Sprites are stored as masks (red = outline, green = filled
// detail, blue = dark body) and coloured on the graphics card; ships keep their own colours.

export const SPRITE_KINDS: SpaceSpriteKind[] = ['asteroid', 'satellite', 'crystal', 'relic', 'drone', 'comet', 'rift', 'whale'];
export const SHIP_TYPES: SpaceshipType[] = ['ufo', 'rocket', 'shuttle', 'frigate', 'asteroid', 'voyager1'];

const LINE = '#f00';
const DETAIL = '#0f0';
const BODY = '#00f';

type Pen = { path: (d: string, fill?: string, line?: string, width?: number, alpha?: number) => void; circle: (x: number, y: number, r: number, fill?: string, line?: string, width?: number, alpha?: number) => void };

const pen = (g: CanvasRenderingContext2D): Pen => {
  const draw = (shape: Path2D, fill?: string, line?: string, width = 2, alpha = 1) => {
    g.globalAlpha = alpha;
    if (fill) { g.fillStyle = fill; g.fill(shape); }
    if (line) { g.strokeStyle = line; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(shape); }
    g.globalAlpha = 1;
  };
  return {
    path: (d, fill, line, width, alpha) => draw(new Path2D(d), fill, line, width, alpha),
    circle: (x, y, r, fill, line, width, alpha) => {
      const shape = new Path2D();
      shape.arc(x, y, r, 0, Math.PI * 2);
      draw(shape, fill, line, width, alpha);
    },
  };
};

const SPRITES: Record<SpaceSpriteKind, (p: Pen) => void> = {
  asteroid: p => {
    p.path('M18 48L36 20L66 16L84 42L72 78L30 84Z', BODY, LINE, 3);
    p.path('M36 20L44 44L18 48M44 44L72 40L84 42M44 44L52 66L30 84M52 66L72 78', undefined, LINE, 1.2, 0.45);
    p.circle(60, 56, 5, DETAIL);
    p.circle(34, 62, 3.5, DETAIL);
  },
  satellite: p => {
    p.path('M8 40H32V60H8ZM68 40H92V60H68Z', BODY, LINE, 2.2);
    p.path('M14 40V60M20 40V60M26 40V60M74 40V60M80 40V60M86 40V60M8 50H32M68 50H92', undefined, LINE, 1, 0.5);
    p.path('M36 36H64V64H36Z', BODY, LINE, 3);
    p.path('M32 50H36M64 50H68M50 36V24M44 24Q50 16 56 24', undefined, LINE, 2);
    p.circle(50, 50, 6, DETAIL);
  },
  crystal: p => {
    p.path('M50 8L80 38L50 92L20 38Z', BODY, LINE, 3);
    p.path('M50 22L66 40L50 72L34 40Z', DETAIL, undefined, 0, 0.75);
    p.path('M50 8L36 38L50 92L64 38ZM20 38H80', undefined, LINE, 1.5, 0.7);
  },
  relic: p => {
    p.circle(50, 50, 32, BODY, LINE, 3);
    p.circle(50, 50, 18, undefined, DETAIL, 3);
    p.circle(50, 50, 8, DETAIL);
    p.path('M18 50H34M66 50H82M50 18V34M50 66V82', undefined, LINE, 2);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * Math.PI / 4;
      p.circle(50 + Math.cos(a) * 25, 50 + Math.sin(a) * 25, 2, LINE);
    }
  },
  drone: p => {
    p.path('M34 36L26 30M66 36L74 30M34 56L26 70M66 56L74 70', undefined, LINE, 2.4);
    p.path('M50 22L68 34V56L50 68L32 56V34Z', BODY, LINE, 3);
    for (const [x, y] of [[26, 30], [74, 30], [26, 70], [74, 70]]) {
      p.circle(x, y, 8, BODY, LINE, 2);
      p.circle(x, y, 3, DETAIL);
    }
    p.circle(50, 45, 7, DETAIL);
  },
  // Flies to the right; the tail fades out to the left.
  comet: p => {
    for (let i = 0; i < 14; i++) p.path(`M${72 - i * 5} ${50 - 13 + i * 0.75}L${72 - i * 5} ${50 + 13 - i * 0.75}L${66 - i * 5} ${50 + 12.2 - i * 0.75}L${66 - i * 5} ${50 - 12.2 + i * 0.75}Z`, DETAIL, undefined, 0, 0.62 * (1 - i / 14));
    p.path('M10 46H58M4 53H56', undefined, LINE, 1.4, 0.4);
    p.circle(76, 50, 13, BODY, LINE, 3);
    p.circle(78, 48, 6, DETAIL);
  },
  rift: p => {
    p.path('M18 50A32 17 0 1 1 82 50A32 17 0 1 1 18 50Z', DETAIL, undefined, 0, 0.35);
    p.path('M18 50A32 17 0 1 1 82 50A32 17 0 1 1 18 50Z', undefined, LINE, 3);
    p.path('M33 50A17 8 0 1 1 67 50A17 8 0 1 1 33 50Z', BODY, DETAIL, 2.5);
    p.path('M26 50C40 38 60 62 74 50', undefined, LINE, 1.8, 0.8);
  },
  whale: p => {
    p.path('M10 56C24 31 62 24 88 44C76 43 74 59 86 66C61 84 24 79 10 56Z', BODY, LINE, 3);
    p.path('M20 62C34 72 54 73 68 66M26 67C38 74 52 75 62 71', undefined, LINE, 1.2, 0.55);
    p.path('M46 60C52 72 62 76 66 74C62 68 58 62 56 58Z', DETAIL, undefined, 0, 0.7);
    p.circle(28, 51, 3.4, DETAIL);
    for (let i = 0; i < 5; i++) p.circle(40 + i * 8, 42 - Math.sin(i * 0.8) * 3, 1.7, LINE);
  },
};

// 200x100 units each, nose to the right, engines at x = 58 (the shader draws the trail from there).
const SHIPS: Record<SpaceshipType, (p: Pen) => void> = {
  ufo: p => {
    p.path('M72 48C74 26 126 26 128 48Z', 'rgba(70,170,200,0.55)', '#67e8f9', 1.2);
    p.path('M40 54C60 40 140 40 160 54C140 70 60 70 40 54Z', '#33415a', '#7dd3fc', 1.6);
    p.path('M52 56C76 64 124 64 148 56', undefined, '#64748b', 1.4);
    p.circle(66, 58, 3.4, '#22f0ff');
    p.circle(89, 62, 3.4, '#c084fc');
    p.circle(112, 62, 3.4, '#22f0ff');
    p.circle(134, 58, 3.4, '#c084fc');
  },
  rocket: p => {
    p.path('M74 38L58 22L92 32ZM74 62L58 78L92 68Z', '#475569', '#94a3b8', 1.2);
    p.path('M58 40C90 28 124 30 150 50C124 70 90 72 58 60Z', '#5b6b82', '#cbd5e1', 1.6);
    p.path('M126 36C137 40 145 45 150 50C145 55 137 60 126 64Z', '#8b2f52', '#fb7185', 1);
    p.circle(108, 50, 7, '#0e3a4a', '#22f0ff', 2.4);
    p.path('M58 42H52V58H58Z', '#ff9a3c');
  },
  shuttle: p => {
    p.path('M70 42L58 16L104 40ZM78 62L62 76L100 62Z', '#475569', '#94a3b8', 1.2);
    p.path('M58 40H122C142 42 152 50 154 56C148 62 130 64 110 64H58Z', '#66758c', '#dbe4ee', 1.6);
    p.path('M120 44C132 45 140 49 144 54H122Z', '#0b2c3a', '#22f0ff', 1.6);
    p.path('M66 52H112', undefined, '#22d3ee', 1.6, 0.8);
    p.path('M58 43H52V61H58Z', '#ff9a3c');
  },
  frigate: p => {
    p.path('M58 36L84 26H128L176 50L128 74H84L58 64Z', '#3b4560', '#a78bfa', 1.8);
    p.path('M96 26L88 14H106L116 26ZM96 74L88 86H106L116 74Z', '#2c3450', '#a78bfa', 1.2);
    p.path('M84 40H130L146 50L130 60H84Z', '#1e2740', '#67e8f9', 1.2);
    for (let i = 0; i < 5; i++) p.circle(92 + i * 9, 50, 2.2, i % 2 ? '#d8b4fe' : '#22f0ff');
    p.path('M58 38H51V46H58ZM58 54H51V62H58Z', '#7dd3ff');
  },
  asteroid: p => {
    p.path('M62 54L70 32L92 22L118 24L138 40L136 64L114 80L84 78L68 70Z', '#475264', '#94a3b8', 1.6);
    p.path('M92 22L98 44L70 32M98 44L124 48L138 40M98 44L92 64L68 70M92 64L114 80', undefined, '#64748b', 1.2);
    p.circle(112, 60, 5, '#27303f');
    p.circle(84, 50, 3.6, '#27303f');
    p.circle(118, 36, 3, '#27303f');
  },
  voyager1: p => {
    p.path('M64 50H172M108 50L92 84M108 50L118 16', undefined, '#94a3b8', 1.6);
    p.path('M118 26Q140 50 118 74Q106 50 118 26Z', '#cbd5e1', '#f1f5f9', 1.4);
    p.path('M88 38H112V62H88Z', '#4b5a78', '#7dd3fc', 1.6);
    p.path('M88 84H98V92H86Z', '#5b6b82', '#94a3b8', 1);
    p.circle(100, 50, 4, '#ffd34d');
    p.circle(172, 50, 2.4, '#22f0ff');
  },
};

const toTexture = (canvas: HTMLCanvasElement) => {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  return texture;
};

export function createSpriteAtlas() {
  const cell = 256;
  const canvas = document.createElement('canvas');
  canvas.width = cell * SPRITE_KINDS.length;
  canvas.height = cell;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, canvas.width, canvas.height);
  // Each drawing covers the middle half of its cell, the rest is room for turning.
  g.globalCompositeOperation = 'lighten';
  SPRITE_KINDS.forEach((kind, i) => {
    g.setTransform(cell / 200, 0, 0, cell / 200, i * cell + cell / 4, cell / 4);
    SPRITES[kind](pen(g));
  });
  return toTexture(canvas);
}

export function createShipAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256 * SHIP_TYPES.length;
  const g = canvas.getContext('2d')!;
  SHIP_TYPES.forEach((type, i) => {
    g.setTransform(2.56, 0, 0, 2.56, 0, i * 256);
    SHIPS[type](pen(g));
  });
  const texture = toTexture(canvas);
  texture.premultiplyAlpha = true;
  return texture;
}
