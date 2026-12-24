import { memo, useEffect, useRef } from 'react';
import sheetUrl from '@/assets/art/actors/operator.webp';

// The operator robot. Its parts are pre-rendered 3D pictures (script/art/actor.ts): fixed metal, grey armour that takes
// the skin colour, and lights. They are coloured once per skin on small canvases, so every skin works and nothing
// repaints while the robot stands still.

const PARTS = ['head', 'body', 'armL', 'armR', 'legL', 'legR'] as const;
type Part = (typeof PARTS)[number];
/** Back to front, as seen from the room camera. */
const DRAW_ORDER: Part[] = ['armR', 'legR', 'legL', 'body', 'armL', 'head'];
/** One cell of the sheet, in the px of the 40 x 55 character box. */
const CELL = { width: 72, height: 78 };
const RESOLUTION = 3;
/** Joints, as transform origins inside a cell. */
const PIVOT: Partial<Record<Part, string>> = { armL: '25px 35.6px', armR: '47px 35.6px', legL: '32px 52px', legR: '40px 52px' };

let sheet: HTMLImageElement | null = null;
let sheetReady: Promise<HTMLImageElement> | null = null;
const loadSheet = () => {
  sheetReady ??= new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => { sheet = image; resolve(image); };
    image.onerror = () => { sheetReady = null; reject(new Error('character art did not load')); };
    image.src = sheetUrl;
  });
  return sheetReady;
};

const lighten = (hex: string, amount: number) => {
  const n = parseInt(hex.slice(1), 16);
  if (!/^#[0-9a-f]{6}$/i.test(hex) || Number.isNaN(n)) return hex;
  const mix = (v: number) => Math.round(v + (255 - v) * amount);
  return `rgb(${mix(n >> 16)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
};

interface Paint { primary: string; accent: string; gradient?: string[]; phase: number }

let scratch: HTMLCanvasElement | null = null;

function drawPart(canvas: HTMLCanvasElement, image: HTMLImageElement, part: Part, paint: Paint) {
  const w = CELL.width * RESOLUTION, h = CELL.height * RESOLUTION;
  const sw = image.width / PARTS.length, sh = image.height / 3, col = PARTS.indexOf(part);
  const g = canvas.getContext('2d');
  scratch ??= document.createElement('canvas');
  scratch.width = w; scratch.height = h;
  const s = scratch.getContext('2d', { willReadFrequently: false });
  if (!g || !s) return;

  const fill = (ctx: CanvasRenderingContext2D, solid: string, lift: number) => {
    if (!paint.gradient?.length) return solid;
    const colors = paint.gradient;
    // Animated skins slide a mirrored gradient over the armour.
    const span = w * 1.6, from = -paint.phase * span * 2 + w * 0.15;
    const gradient = ctx.createLinearGradient(from, from * 0.35, from + span * 3, h + span * 0.8);
    const stops = [...colors, ...[...colors].reverse(), ...colors];
    stops.forEach((c, i) => gradient.addColorStop(i / (stops.length - 1), lighten(c, lift)));
    return gradient;
  };
  const tinted = (row: number, solid: string, lift: number) => {
    s.globalCompositeOperation = 'copy';
    s.imageSmoothingQuality = 'high';
    s.drawImage(image, col * sw, row * sh, sw, sh, 0, 0, w, h);
    s.globalCompositeOperation = 'multiply';
    s.fillStyle = fill(s, solid, lift);
    s.fillRect(0, 0, w, h);
    s.globalCompositeOperation = 'destination-in';
    s.drawImage(image, col * sw, row * sh, sw, sh, 0, 0, w, h);
    return scratch!;
  };

  g.clearRect(0, 0, w, h);
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, col * sw, 0, sw, sh, 0, 0, w, h);
  g.drawImage(tinted(1, paint.primary, 0.06), 0, 0);
  const glow = tinted(2, paint.accent, 0.35);
  g.globalCompositeOperation = 'lighter';
  for (const [radius, alpha] of [[2.2, 0.9], [0.8, 0.8]] as const) {
    g.filter = `blur(${radius * RESOLUTION}px)`;
    g.globalAlpha = alpha;
    g.drawImage(glow, 0, 0);
  }
  g.filter = 'none';
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.drawImage(glow, 0, 0);
}

export interface CharacterSpriteProps {
  primary: string;
  accent: string;
  /** Colours of a gradient skin. */
  gradient?: string[];
  /** Seconds per loop when the gradient moves. */
  animateSeconds?: number;
  hideHead?: boolean;
  walking?: boolean;
  cheer?: boolean;
}

export const CharacterSprite = memo(function CharacterSprite({ primary, accent, gradient, animateSeconds, hideHead = false, walking = false, cheer = false }: CharacterSpriteProps) {
  const canvases = useRef<Partial<Record<Part, HTMLCanvasElement | null>>>({});
  const gradientKey = gradient?.join('|') ?? '';

  useEffect(() => {
    let timer = 0;
    let stopped = false;
    const colors = gradientKey ? gradientKey.split('|') : undefined;
    const paint = (image: HTMLImageElement, phase: number) => {
      for (const part of PARTS) {
        const canvas = canvases.current[part];
        if (canvas) drawPart(canvas, image, part, { primary, accent, gradient: colors, phase });
      }
    };
    const start = (image: HTMLImageElement) => {
      if (stopped) return;
      paint(image, 0);
      if (!animateSeconds || !colors) return;
      const born = performance.now();
      timer = window.setInterval(() => {
        if (!document.hidden) paint(image, ((performance.now() - born) / 1000 / (animateSeconds * 2)) % 1 * 0.5);
      }, 120);
    };
    if (sheet) start(sheet);
    else loadSheet().then(start, error => console.warn('[room]', error));
    return () => { stopped = true; window.clearInterval(timer); };
  }, [primary, accent, gradientKey, animateSeconds, hideHead]);

  useEffect(() => {
    if (!walking && !cheer) return;
    const swing = (part: Part, frames: string[], duration: number, iterations = 1) =>
      canvases.current[part]?.animate?.(frames.map(transform => ({ transform })), { duration, iterations, easing: 'ease-in-out' });
    const running = cheer
      ? [
          swing('armL', ['rotate(0deg)', 'rotate(142deg)', 'rotate(118deg)', 'rotate(142deg)', 'rotate(0deg)'], 900),
          swing('armR', ['rotate(0deg)', 'rotate(-142deg)', 'rotate(-118deg)', 'rotate(-142deg)', 'rotate(0deg)'], 900),
        ]
      : [
          swing('armL', ['rotate(0deg)', 'rotate(-24deg)', 'rotate(20deg)', 'rotate(0deg)'], 520),
          swing('armR', ['rotate(0deg)', 'rotate(20deg)', 'rotate(-24deg)', 'rotate(0deg)'], 520),
          swing('legL', ['rotate(0deg)', 'rotate(17deg) translateY(-2px)', 'rotate(-15deg)', 'rotate(0deg)'], 520),
          swing('legR', ['rotate(0deg)', 'rotate(-15deg)', 'rotate(17deg) translateY(-2px)', 'rotate(0deg)'], 520),
        ];
    return () => running.forEach(animation => animation?.cancel());
  }, [walking, cheer]);

  return (
    <div className="absolute pointer-events-none" style={{ left: -16, top: -11.5, width: CELL.width, height: CELL.height, zIndex: 3 }}>
      {DRAW_ORDER.filter(part => part !== 'head' || !hideHead).map(part => (
        <canvas
          key={part}
          ref={element => { canvases.current[part] = element; }}
          width={CELL.width * RESOLUTION}
          height={CELL.height * RESOLUTION}
          className="absolute inset-0 h-full w-full"
          style={{ transformOrigin: PIVOT[part] }}
        />
      ))}
    </div>
  );
});
