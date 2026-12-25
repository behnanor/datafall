// Hats, glasses, heads, capes and wings of the 2D character. Everything is drawn in the character's own coordinates
// (40 x 55, head x 11-29 and y 0-18, body x 8-32 and y 16-44), so the same drawing is worn in the room and shown in the shops.
import { STEPPED_LOOP_ID } from '@/lib/fpsLimiter';
import React, { useEffect, useRef, type ReactNode } from 'react';

type Motion = 'float' | 'spin' | 'turn' | 'sway' | 'flap' | 'blink' | 'jitter';
interface Part { art: ReactNode; z: number; motion?: Motion; origin?: string; mirror?: boolean }

// Transforms and opacity only: the browser runs these on the compositor, without drawing the picture again.
const MOTION: Record<Motion, [Keyframe[], KeyframeAnimationOptions]> = {
  float: [[{ transform: 'translateY(0)' }, { transform: 'translateY(-1.6px)' }], { duration: 1100, direction: 'alternate', easing: 'steps(8)' }],
  spin: [[{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }], { duration: 160, direction: 'alternate' }],
  turn: [[{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 24000 }],
  sway: [[{ transform: 'skewX(-2deg) scaleY(1)' }, { transform: 'skewX(2.5deg) scaleY(1.03)' }], { duration: 1500, direction: 'alternate', easing: 'ease-in-out' }],
  flap: [[{ transform: 'rotate(2deg) scaleX(1)' }, { transform: 'rotate(-5deg) scaleX(0.9)' }], { duration: 1200, direction: 'alternate', easing: 'ease-in-out' }],
  blink: [[{ opacity: 1 }, { opacity: 0.35 }], { duration: 800, direction: 'alternate', easing: 'ease-in-out' }],
  jitter: [[{ transform: 'none', offset: 0 }, { transform: 'none', offset: 0.9 }, { transform: 'translateX(-1.5px)', offset: 0.93 }, { transform: 'translateX(1.5px)', offset: 0.96 }, { transform: 'none', offset: 1 }], { duration: 2600 }],
};

export function Loop({ motion, origin, children, style, className }: { motion?: Motion; origin?: string; children: ReactNode; style?: React.CSSProperties; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!motion || !ref.current?.animate) return;
    const [frames, options] = MOTION[motion];
    const animation = ref.current.animate(frames, { id: STEPPED_LOOP_ID, iterations: Infinity, ...options });
    return () => animation.cancel();
  }, [motion]);
  return <div ref={ref} className={className} style={{ transformOrigin: origin, ...style }}>{children}</div>;
}

/* ---------- Drawing helpers ---------- */

/** Dark shape with a bright outline and a soft halo around it. */
const P = ({ d, f = 'none', s, w = 1.3, halo = 0.24 }: { d: string; f?: string; s: string; w?: number; halo?: number }) => (
  <>
    {halo > 0 && <path d={d} fill="none" stroke={s} strokeWidth={w + 3} strokeLinejoin="round" strokeLinecap="round" opacity={halo} />}
    <path d={d} fill={f} stroke={s} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
  </>
);
const L = ({ d, s, w = 0.9, o = 1 }: { d: string; s: string; w?: number; o?: number }) => <path d={d} fill="none" stroke={s} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
const Dot = ({ x, y, r = 1, c, halo = true }: { x: number; y: number; r?: number; c: string; halo?: boolean }) => (
  <>{halo && <circle cx={x} cy={y} r={r * 2.1} fill={c} opacity={0.25} />}<circle cx={x} cy={y} r={r} fill={c} /></>
);
const Grad = ({ id, stops, flat = false }: { id: string; stops: string[]; flat?: boolean }) => (
  <linearGradient id={id} x1="0" y1="0" x2={flat ? 1 : 0.25} y2={flat ? 0 : 1}>
    {stops.map((c, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />)}
  </linearGradient>
);
const Flip = ({ children }: { children: ReactNode }) => <g transform="translate(40 0) scale(-1 1)">{children}</g>;
const Both = ({ children }: { children: ReactNode }) => <>{children}<Flip>{children}</Flip></>;

const hat = (art: ReactNode, ...more: Part[]): Part[] => [{ art, z: 10 }, ...more];
const floating = (art: ReactNode, z = 10): Part[] => [{ art, z, motion: 'float' }];
const head = (art: ReactNode, ...more: Part[]): Part[] => [{ art, z: 6 }, ...more];

/** The character's normal head, for crowns that are sold as a head. */
const BaseHead = ({ s = '#22d3ee' }: { s?: string }) => (
  <>
    <Grad id="wr-base" stops={['#1e1b4b', '#0f172a']} />
    <P d="M14 1 H26 Q28 1 28 3 V16 Q28 17 27 17 H13 Q12 17 12 16 V3 Q12 1 14 1Z" f="url(#wr-base)" s={s} w={2} />
    <rect x={14.5} y={6.6} width={11} height={4.6} rx={1} fill={s} />
    <rect x={15.5} y={7.4} width={4} height={1.2} rx={0.6} fill="#fff" opacity={0.75} />
  </>
);

const feather = (rx: number, ry: number, tx: number, ty: number, bulge: number) => {
  const mx = (rx + tx) / 2, my = (ry + ty) / 2, len = Math.hypot(tx - rx, ty - ry), nx = -(ty - ry) / len, ny = (tx - rx) / len;
  return `M${rx} ${ry} Q${mx - nx * bulge} ${my - ny * bulge} ${tx} ${ty} Q${mx + nx * bulge * 0.7} ${my + ny * bulge * 0.7} ${rx} ${ry}Z`;
};
const wings = (art: ReactNode): Part[] => [
  { art, z: 1, motion: 'flap', origin: '66px 52px' },
  { art, z: 1, motion: 'flap', origin: '66px 52px', mirror: true },
];
const cape = (id: string, stops: string[], edge: string, art: ReactNode, clasp: string): Part[] => [
  { z: 2, motion: 'sway', origin: '60px 46px', art: <>
    <Grad id={id} stops={stops} />
    <P d="M8 16.5 Q20 13 32 16.5 Q37 32 43 47 Q38 45 35.5 50 Q31 46 27 51.5 Q23 47.5 20 52 Q17 47.5 13 51.5 Q9 46 4.5 50 Q2 45 -3 47 Q3 32 8 16.5Z" f={`url(#${id})`} s={edge} />
    {art}
  </> },
  { z: 4, art: <>
    <P d="M8.5 19 Q20 24.5 31.5 19" s={edge} w={1.4} />
    <Both><Dot x={9} y={18.6} r={1.9} c={clasp} /></Both>
  </> },
];

/* ---------- Accessories ---------- */
const cups = (s: string, f: string, extra?: ReactNode) => (
  <>
    <P d="M10 8 Q8.5 -4.5 20 -4.5 Q31.5 -4.5 30 8" s={s} w={2.2} />
    <L d="M13 -1.5 Q20 -5 27 -1.5" s="#fff" w={0.7} o={0.5} />
    <Both>
      <P d="M8.5 4.5 H10 Q12 4.5 12 6.5 V13 Q12 15 10 15 H8.5 Q6 15 6 12 V7.5 Q6 4.5 8.5 4.5Z" f={f} s={s} />
      <rect x={7.8} y={7.4} width={1.5} height={4.6} rx={0.7} fill="#fff" opacity={0.85} />
    </Both>
    {extra}
  </>
);
const crown = (id: string, stops: string[], s: string, gems: [string, string, string]) => (
  <>
    <Grad id={id} stops={stops} />
    <P d="M11 3 L9.5 -7 L15 -2.6 L20 -9.5 L25 -2.6 L30.5 -7 L29 3 Q20 5.6 11 3Z" f={`url(#${id})`} s={s} />
    <L d="M11.6 0.6 Q20 3 28.4 0.6" s="#fff" w={0.7} o={0.6} />
    <Dot x={20} y={-4.4} r={1.5} c={gems[0]} /><Dot x={14} y={-0.8} c={gems[1]} /><Dot x={26} y={-0.8} c={gems[2]} />
    <Both><circle cx={9.5} cy={-7.4} r={1.2} fill={s} /></Both><circle cx={20} cy={-10} r={1.4} fill={s} />
  </>
);

const ACCESSORIES: Record<string, Part[]> = {
  cowboy_hat: hat(<>
    <Grad id="wr-cow" stops={['#b45309', '#5b2a0a']} />
    <P d="M12.6 3 Q11.5 -7.5 15.8 -9.4 Q20 -6.4 24.2 -9.4 Q28.5 -7.5 27.4 3Z" f="url(#wr-cow)" s="#fb923c" />
    <L d="M12.6 0.6 Q20 2.8 27.4 0.6" s="#fde68a" w={1.8} />
    <P d="M3.5 -1 Q9 3.4 20 3.4 Q31 3.4 36.5 -1 Q35 5.8 20 6.4 Q5 5.8 3.5 -1Z" f="#7c3a10" s="#fb923c" />
    <L d="M20 -5.6 V-2.4" s="#fdba74" o={0.7} />
  </>),
  bowler_hat: hat(<>
    <Grad id="wr-bowl" stops={['#334364', '#111a30']} />
    <P d="M11.6 2.4 Q10.6 -10 20 -10 Q29.4 -10 28.4 2.4Z" f="url(#wr-bowl)" s="#94a3b8" />
    <L d="M11.8 0.2 Q20 2.6 28.2 0.2" s="#22d3ee" w={1.7} />
    <P d="M6.5 1.4 Q12 3.8 20 3.8 Q28 3.8 33.5 1.4 Q32.5 5.8 20 6.2 Q7.5 5.8 6.5 1.4Z" f="#1b2743" s="#94a3b8" />
    <L d="M14 -5.6 Q15.4 -8 18 -8.4" s="#e2e8f0" o={0.8} />
  </>),
  beanie: hat(<>
    <Grad id="wr-bean" stops={['#e11d48', '#7f1236']} />
    <P d="M10.8 3 Q10 -9 20 -9 Q30 -9 29.2 3Z" f="url(#wr-bean)" s="#fb7185" />
    <L d="M15 -7.4 Q13.4 -3 13.8 1 M20 -9 V1 M25 -7.4 Q26.6 -3 26.2 1" s="#fda4af" w={0.7} o={0.55} />
    <P d="M11 1 H29 Q30.8 1 30.8 3.2 Q30.8 5.6 29 5.6 H11 Q9.2 5.6 9.2 3.2 Q9.2 1 11 1Z" f="#4c0a24" s="#fb7185" />
    <P d="M20 -14 A2.8 2.8 0 1 1 19.99 -14Z" f="#fda4af" s="#ffe4e6" w={0.8} />
  </>),
  sunglasses: hat(<>
    <Grad id="wr-sun" stops={['#0b1226', '#155e75']} />
    <P d="M9.5 5 H30.5 L29 11.6 Q25 13.2 21.8 11.4 L20 8 L18.2 11.4 Q15 13.2 11 11.6Z" f="url(#wr-sun)" s="#22d3ee" />
    <L d="M13 6.8 L15.6 10.4 M23.6 6.8 L26.2 10.4" s="#cffafe" w={1.1} o={0.85} />
  </>),
  propeller_hat: hat(<>
    <P d="M11 3 Q10.4 -7.6 20 -7.6 Q29.6 -7.6 29 3Z" f="#7f1d1d" s="#f87171" />
    <path d="M16 3 Q15 -5 20 -7.4 Q25 -5 24 3Z" fill="#1d4ed8" /><path d="M24 3 Q25 -5 20 -7.4 Q29.2 -7 28.6 3Z" fill="#a16207" />
    <L d="M16 3 Q15 -5 20 -7.4 Q25 -5 24 3" s="#fde68a" w={0.7} />
    <P d="M9 2.6 Q20 6 31 2.6 Q30 6.2 20 6.4 Q10 6.2 9 2.6Z" f="#450a0a" s="#f87171" />
    <L d="M20 -7.6 V-11" s="#e2e8f0" w={1.4} />
  </>, { z: 11, motion: 'spin', origin: '60px 19px', art: <><P d="M20 -11.6 Q14 -14.6 9.5 -12 Q14 -9.4 20 -11.2 Q26 -9.4 30.5 -12 Q26 -14.6 20 -11.6Z" f="#fbbf24" s="#fef3c7" w={0.8} /><Dot x={20} y={-11.4} r={1.1} c="#fff" /></> }),
  top_hat: hat(<>
    <Grad id="wr-top" stops={['#312e5e', '#0d0b22']} />
    <P d="M13 2 L11.6 -14 Q20 -16.8 28.4 -14 L27 2Z" f="url(#wr-top)" s="#a78bfa" />
    <L d="M12.9 -0.6 Q20 1.8 27.1 -0.6 M12.7 -2.6 Q20 -0.2 27.3 -2.6" s="#e879f9" w={1.5} />
    <P d="M7 0.6 Q13 3.4 20 3.4 Q27 3.4 33 0.6 Q32 5.4 20 5.9 Q8 5.4 7 0.6Z" f="#1a1638" s="#a78bfa" />
    <L d="M14.8 -12.4 L15.4 -5" s="#ede9fe" o={0.7} />
  </>),
  vr_visor: hat(<>
    <Grad id="wr-vr" stops={['#26335a', '#0a1022']} />
    <L d="M9 7 H31" s="#64748b" w={3} />
    <P d="M12.5 3.4 H27.5 Q31 3.4 31 6.6 V11 Q31 14.4 27.5 14.4 H23.4 L20 12 L16.6 14.4 H12.5 Q9 14.4 9 11 V6.6 Q9 3.4 12.5 3.4Z" f="url(#wr-vr)" s="#818cf8" />
    <rect x={11.6} y={6} width={16.8} height={3} rx={1.5} fill="#22d3ee" /><rect x={12.6} y={6.5} width={6} height={0.9} rx={0.45} fill="#fff" opacity={0.8} />
  </>),
  headphones: hat(cups('#e879f9', '#4a1259')),
  gaming_headset: hat(cups('#4ade80', '#0f3d2a', <><L d="M9 14.6 Q10.6 19.6 16.6 18" s="#86efac" w={1.3} /><Dot x={17.4} y={17.8} r={1.4} c="#4ade80" /></>)),
  crown: hat(crown('wr-crown', ['#fbbf24', '#92400e'], '#fde047', ['#f43f5e', '#22d3ee', '#22d3ee'])),
  halo: floating(<>
    <ellipse cx={20} cy={-7} rx={10.5} ry={3} fill="none" stroke="#67e8f9" strokeWidth={5} opacity={0.22} />
    <ellipse cx={20} cy={-7} rx={10.5} ry={3} fill="none" stroke="#67e8f9" strokeWidth={2} />
    <ellipse cx={20} cy={-7} rx={10.5} ry={3} fill="none" stroke="#fff" strokeWidth={0.8} strokeDasharray="7 4" />
  </>),
  monocle: hat(<>
    <circle cx={24.4} cy={8.8} r={4.2} fill="#fbbf24" opacity={0.18} />
    <P d="M24.4 4.4 A4.4 4.4 0 1 1 24.39 4.4Z" f="#fef3c733" s="#fbbf24" w={1.5} />
    <L d="M22.6 7.4 Q23.4 6 25 6" s="#fff" /><L d="M28 11.4 Q31.4 15 29.6 21" s="#fde68a" w={0.8} />
    <Dot x={24.4} y={8.8} r={0.9} c="#fb7185" />
  </>),
  neural_link: hat(<>
    <L d="M27.6 6 H22 L19 3.4 H13.6 M27.6 9 H31 M26 13 H20.6 L18.4 14.8" s="#34d399" w={1} />
    <Dot x={13.2} y={3.4} c="#a7f3d0" /><Dot x={18} y={15} c="#a7f3d0" />
    <P d="M29.6 3 L33 5 V10.6 L29.6 12.6 L26.2 10.6 V5Z" f="#06392c" s="#34d399" />
  </>, { z: 11, motion: 'blink', art: <Dot x={29.6} y={7.8} r={1.6} c="#ecfdf5" /> }),
  horns: hat(<>
    <Grad id="wr-horn" stops={['#fda4af', '#991b1b']} />
    <Both><P d="M12 3 Q5 1 5.4 -9.5 Q9.4 -3.4 17 0.4 Q15.6 3 12 3Z" f="url(#wr-horn)" s="#f87171" /><L d="M9 -2.4 L11.4 -0.6 M8 -4.6 L9 -3.6" s="#fff1f2" w={0.7} o={0.7} /></Both>
  </>),
  antenna: hat(<>
    <P d="M15.6 1.6 Q20 -2.4 24.4 1.6Z" f="#334155" s="#94a3b8" />
    <L d="M20 -0.6 V-10" s="#cbd5e1" w={1.5} />
    <Both><L d="M15.4 -8.4 Q13.6 -11.6 15.4 -14.8 M12.6 -6.8 Q9.6 -11.6 12.6 -16.4" s="#f87171" w={1} o={0.8} /></Both>
  </>, { z: 11, motion: 'blink', art: <Dot x={20} y={-11.6} r={2.4} c="#f87171" /> }),
  asc_wings_small: floating(<>
    <Grad id="wr-dw" stops={['#c084fc', '#4c1d95']} />
    <Both>
      <P d="M11.6 7 Q3 5.6 -1.6 -5.4 Q5.6 -5 12 1Z" f="url(#wr-dw)" s="#c084fc" />
      <P d="M11.6 10.4 Q4.6 11.4 -0.6 4 Q5.4 4.6 11.6 7.4Z" f="#3b1478" s="#a78bfa" w={1} />
      <L d="M2 -3 Q6 0 11 4" s="#f3e8ff" w={0.7} o={0.8} />
    </Both>
  </>),
  asc_third_eye: hat(<>
    <P d="M12 1.6 Q20 -6 28 1.6 Q20 7.6 12 1.6Z" f="#06202e" s="#22d3ee" />
    <Both><L d="M15 -3.6 L13.8 -6" s="#67e8f9" w={1} /></Both><L d="M20 -4.4 V-7.2" s="#67e8f9" w={1} />
    <Dot x={20} y={1} r={2.5} c="#22d3ee" /><circle cx={20} cy={1} r={1.1} fill="#042f3a" />
  </>, { z: 11, motion: 'blink', art: <circle cx={19} cy={0} r={0.8} fill="#fff" /> }),
  asc_crown_energy: floating(<g transform="translate(0 -3)">{crown('wr-ce', ['#fef08a66', '#ea580c66'], '#fdba74', ['#fff', '#4ade80', '#60a5fa'])}</g>),
  asc_void_helm: hat(<>
    <Grad id="wr-vh" stops={['#3b1a86', '#0b0620']} />
    <P d="M9.4 18 L9 5 Q9.6 -6.4 20 -7.6 Q30.4 -6.4 31 5 L30.6 18 L25 16 L23.4 11.4 H16.6 L15 16Z" f="url(#wr-vh)" s="#8b5cf6" />
    <Both><P d="M9 3 L4.4 -5 L11.6 -2.6Z" f="#2a1266" s="#a78bfa" w={1} /></Both>
    <L d="M20 -7 V3.6" s="#c4b5fd" w={0.8} o={0.7} />
    <path d="M12.4 6 L18.8 8.2 L18 10 L13 9Z M27.6 6 L21.2 8.2 L22 10 L27 9Z" fill="#e879f9" />
  </>),
  asc_cosmic_visor: hat(<>
    <Grad id="wr-cv" flat stops={['#f472b6', '#8b5cf6', '#22d3ee']} />
    <path d="M8 4 H32 L34 7.6 L31 13 H23 L20 11 L17 13 H9 L6 7.6Z" fill="none" stroke="#c084fc" strokeWidth={4} opacity={0.25} strokeLinejoin="round" />
    <path d="M8 4 H32 L34 7.6 L31 13 H23 L20 11 L17 13 H9 L6 7.6Z" fill="#0b1022" stroke="url(#wr-cv)" strokeWidth={1.4} strokeLinejoin="round" />
    <path d="M10 6 H30 L31 8 L29 10.6 H23.6 L20 8.8 L16.4 10.6 H11 L9 8Z" fill="url(#wr-cv)" opacity={0.75} />
    <circle cx={13} cy={7.6} r={0.6} fill="#fff" /><circle cx={24} cy={7.2} r={0.5} fill="#fff" /><circle cx={27.4} cy={8.6} r={0.7} fill="#fff" />
  </>),
  asc_divine_aura: [
    { z: 0, motion: 'turn', origin: '60px 38px', art: <>
      <circle cx={20} cy={8} r={16} fill="#fbbf24" opacity={0.1} />
      <circle cx={20} cy={8} r={16} fill="none" stroke="#fbbf24" strokeWidth={4} opacity={0.2} /><circle cx={20} cy={8} r={16} fill="none" stroke="#fde68a" strokeWidth={1.3} />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 2 ? 'M20 -9.6 V-12' : 'M18.8 -9.6 L20 -15.5 L21.2 -9.6Z'} fill="#fef3c7" stroke="#fde68a" strokeWidth={0.8} transform={`rotate(${i * 30} 20 8)`} />)}
    </> },
  ],
  paragon_void_diadem: hat(<>
    <Grad id="wr-pd" flat stops={['#22d3ee', '#60a5fa', '#a78bfa']} />
    <path d="M9.4 5.4 L8 -1 Q14 1.4 17 -3.4 L20 -6 L23 -3.4 Q26 1.4 32 -1 L30.6 5.4 Q20 0.6 9.4 5.4Z" fill="none" stroke="#60a5fa" strokeWidth={4.4} opacity={0.25} strokeLinejoin="round" />
    <path d="M9.4 5.4 L8 -1 Q14 1.4 17 -3.4 L20 -6 L23 -3.4 Q26 1.4 32 -1 L30.6 5.4 Q20 0.6 9.4 5.4Z" fill="#0a1a3a" stroke="url(#wr-pd)" strokeWidth={1.4} strokeLinejoin="round" />
    <Dot x={20} y={-1.8} r={1.4} c="#a5f3fc" /><Dot x={13} y={1.8} r={0.9} c="#c4b5fd" /><Dot x={27} y={1.8} r={0.9} c="#c4b5fd" />
  </>, { z: 11, motion: 'float', art: <P d="M20 -15.5 L22.6 -11.6 L20 -7.8 L17.4 -11.6Z" f="#155e75" s="#a5f3fc" w={1.1} /> }),
};

/* ---------- Heads ---------- */
const HEADS: Record<string, Part[]> = {
  android: head(<>
    <Grad id="wh-and" stops={['#475a7d', '#172036']} />
    <Both><L d="M14 0 L12.4 -4.6" s="#94a3b8" w={1.3} /><Dot x={12.2} y={-5.2} r={1.1} c="#4ade80" /><P d="M11 5.4 H9 V11.4 H11" f="#334155" s="#94a3b8" w={1} halo={0} /></Both>
    <P d="M14 0 H26 Q29 0 29 3 V14.4 Q29 17.6 26 17.6 H14 Q11 17.6 11 14.4 V3 Q11 0 14 0Z" f="url(#wh-and)" s="#a7b8d6" w={1.5} />
    <rect x={12.8} y={4} width={14.4} height={6.4} rx={3.2} fill="#08101f" />
    <Dot x={16.4} y={7.2} r={1.7} c="#4ade80" /><Dot x={23.6} y={7.2} r={1.7} c="#4ade80" />
    <L d="M16 13 H24 M17.6 15 H22.4" s="#cbd5e1" w={0.9} o={0.7} />
  </>),
  skull: head(<>
    <Grad id="wh-sk" stops={['#f1f5f9', '#64748b']} />
    <P d="M10.4 7.4 Q10.4 -2.4 20 -2.4 Q29.6 -2.4 29.6 7.4 Q29.6 11.8 26.4 13 V17.8 H13.6 V13 Q10.4 11.8 10.4 7.4Z" f="url(#wh-sk)" s="#f8fafc" w={1.1} />
    <path d="M12.6 7.6 Q13 4.6 16 5 Q19 5.4 18.4 8.6 Q17.6 11.2 15 10.8 Q12.6 10.4 12.6 7.6Z M27.4 7.6 Q27 4.6 24 5 Q21 5.4 21.6 8.6 Q22.4 11.2 25 10.8 Q27.4 10.4 27.4 7.6Z" fill="#0b1022" />
    <path d="M20 10 L18.8 12.6 H21.2Z" fill="#0b1022" /><L d="M16.6 14.6 V17.6 M20 14.6 V17.6 M23.4 14.6 V17.6" s="#1e293b" w={0.9} />
    <Dot x={15.6} y={8} r={1.2} c="#f43f5e" /><Dot x={24.4} y={8} r={1.2} c="#f43f5e" />
  </>),
  tv_head: head(<>
    <Grad id="wh-tv" stops={['#334766', '#111a2e']} /><Grad id="wh-tvs" stops={['#0e7490', '#082f49']} />
    <L d="M19 -1 L13.6 -7.6 M21 -1 L26.4 -7.6" s="#94a3b8" w={1.2} /><Dot x={13.4} y={-7.8} c="#22d3ee" /><Dot x={26.6} y={-7.8} c="#22d3ee" />
    <P d="M10.4 -1 H29.6 Q32 -1 32 1.4 V15 Q32 17.4 29.6 17.4 H10.4 Q8 17.4 8 15 V1.4 Q8 -1 10.4 -1Z" f="url(#wh-tv)" s="#67e8f9" w={1.3} />
    <rect x={10} y={1.2} width={15.4} height={13.8} rx={2.4} fill="url(#wh-tvs)" stroke="#22d3ee" strokeWidth={0.7} />
    <L d="M13 7.4 Q14.4 5 15.8 7.4 M19.6 7.4 Q21 5 22.4 7.4 M14.6 10.6 Q17.7 13 20.8 10.6" s="#ecfeff" w={1.2} />
    <L d="M11 4 H24.6 M11 9 H24.6 M11 13 H24.6" s="#a5f3fc" w={0.4} o={0.4} />
    <circle cx={28.8} cy={4} r={1.4} fill="#0b1226" stroke="#94a3b8" strokeWidth={0.7} /><circle cx={28.8} cy={8.4} r={1.4} fill="#0b1226" stroke="#94a3b8" strokeWidth={0.7} /><Dot x={28.8} y={13} r={0.9} c="#f43f5e" />
  </>),
  helmet: head(<>
    <Grad id="wh-he" stops={['#5b6b3a', '#1c2413']} /><Grad id="wh-hv" flat stops={['#f59e0b', '#fde68a', '#f59e0b']} />
    <P d="M10 17.8 L9.6 7 Q10 -3.4 20 -3.4 Q30 -3.4 30.4 7 L30 17.8 H25.6 L24 14.4 H16 L14.4 17.8Z" f="url(#wh-he)" s="#bef264" w={1.4} />
    <P d="M17.8 -3.6 H22.2 L21.6 3 H18.4Z" f="#3f4d22" s="#d9f99d" w={0.8} halo={0} />
    <path d="M11.6 5.6 H28.4 L27.4 11.4 H22 L20 9.8 L18 11.4 H12.6Z" fill="url(#wh-hv)" stroke="#fef3c7" strokeWidth={0.7} />
    <Both><circle cx={9.8} cy={9} r={2} fill="#1c2413" stroke="#bef264" strokeWidth={0.9} /></Both>
  </>),
  alien: head(<>
    <Grad id="wh-al" stops={['#86efac', '#15803d']} />
    <P d="M20 -6 Q32 -6 31 4.4 Q29.8 13 20 18.4 Q10.2 13 9 4.4 Q8 -6 20 -6Z" f="url(#wh-al)" s="#bbf7d0" w={1.1} />
    <Both><path d="M11 4.4 Q15.6 3.6 18.6 9.8 Q13 11.4 11 4.4Z" fill="#04120b" /><circle cx={13.4} cy={5.8} r={0.9} fill="#fff" /></Both>
    <L d="M18.4 14.2 Q20 15 21.6 14.2" s="#052e16" w={0.8} /><L d="M15 -3.4 Q18 -4.8 21 -4.4" s="#f0fdf4" w={0.9} o={0.7} />
  </>),
  cube: head(<>
    <P d="M20 -3 L30.4 2 V13 L20 18.4 L9.6 13 V2Z" f="#6d28d9" s="#c4b5fd" w={1.2} />
    <path d="M20 -3 L30.4 2 L20 7 L9.6 2Z" fill="#a78bfa" /><path d="M20 7 L30.4 2 V13 L20 18.4Z" fill="#4c1d95" />
    <L d="M9.6 2 L20 7 L30.4 2 M20 7 V18.4" s="#ede9fe" w={0.8} />
    <path d="M12 6.6 L17.4 9.2 V12.6 L12 10Z M28 6.6 L22.6 9.2 V12.6 L28 10Z" fill="#a5f3fc" /><path d="M16 1.6 L20 -0.2 L24 1.6 L20 3.6Z" fill="#ede9fe" opacity={0.5} />
  </>),
  orb: [{ z: 6, motion: 'float', art: <>
    <radialGradient id="wh-orb" cx="34%" cy="28%"><stop offset="0%" stopColor="#ecfeff" /><stop offset="35%" stopColor="#22d3ee" /><stop offset="100%" stopColor="#164e63" /></radialGradient>
    <circle cx={20} cy={7.6} r={12.4} fill="#22d3ee" opacity={0.18} /><circle cx={20} cy={7.6} r={10} fill="url(#wh-orb)" stroke="#a5f3fc" strokeWidth={0.9} />
    <L d="M10.4 7.6 Q20 11.4 29.6 7.6 M20 -2.2 Q15.6 7.6 20 17.4 M20 -2.2 Q24.4 7.6 20 17.4" s="#cffafe" w={0.5} o={0.6} />
    <rect x={14.8} y={5.6} width={3} height={4.6} rx={1.5} fill="#fff" /><rect x={22.2} y={5.6} width={3} height={4.6} rx={1.5} fill="#fff" />
    <ellipse cx={20} cy={8.6} rx={14} ry={3} fill="none" stroke="#67e8f9" strokeWidth={0.9} strokeDasharray="20 5" transform="rotate(-14 20 8.6)" />
  </> }],
  glitch: head(<>
    <path d="M9 1 H27 V18 H9Z" fill="#ec4899" opacity={0.65} transform="translate(-1.4 -0.8)" /><path d="M12 0 H30 V17 H12Z" fill="#06b6d4" opacity={0.65} transform="translate(1.4 0.8)" />
    <P d="M11 0 H29 V5 H30.6 V8.4 H29 V17.8 H11 V13.4 H9.4 V10 H11Z" f="#150f33" s="#d8b4fe" w={1.1} halo={0} />
  </>, { z: 7, motion: 'jitter', art: <>
    <rect x={13} y={5} width={6} height={3.2} fill="#22d3ee" /><rect x={22} y={6.2} width={5.4} height={3.2} fill="#f472b6" />
    <rect x={13} y={12} width={3} height={1.6} fill="#fbbf24" /><rect x={17} y={13} width={4} height={1.6} fill="#fff" /><rect x={22} y={12} width={5} height={1.6} fill="#fbbf24" />
    <rect x={8} y={2.4} width={7} height={1} fill="#a5f3fc" /><rect x={25} y={10.6} width={8} height={1} fill="#fbcfe8" />
  </> }),
  void: head(<>
    <radialGradient id="wh-vo" cx="50%" cy="50%"><stop offset="55%" stopColor="#030208" /><stop offset="100%" stopColor="#2e1065" /></radialGradient>
    <circle cx={20} cy={7.6} r={13} fill="#7c3aed" opacity={0.2} /><circle cx={20} cy={7.6} r={10.2} fill="url(#wh-vo)" stroke="#a78bfa" strokeWidth={1.2} />
    <L d="M9 1 Q5 -2 7 -6 M31 1 Q35 -2 33 -6 M20 -3 Q18.4 -7 21 -9.6" s="#7c3aed" w={1.8} o={0.8} />
    <circle cx={14} cy={2.4} r={0.6} fill="#fff" /><circle cx={25.6} cy={1.4} r={0.5} fill="#fff" /><circle cx={22} cy={14.4} r={0.5} fill="#fff" /><circle cx={13.6} cy={12.6} r={0.4} fill="#fff" />
  </>, { z: 7, motion: 'blink', art: <><Dot x={16.2} y={7.6} r={1.7} c="#e9d5ff" /><Dot x={23.8} y={7.6} r={1.7} c="#e9d5ff" /></> }),
  triangle: head(<>
    <Grad id="wh-tr" stops={['#7f1d1d', '#1c0a14']} />
    <P d="M20 -6.4 L32.4 17.4 H7.6Z" f="url(#wh-tr)" s="#f87171" w={1.5} />
    <L d="M16.4 0.6 H23.6 M10 12.8 H12.6 M27.4 12.8 H30" s="#fca5a5" w={0.8} o={0.7} />
    <path d="M13.6 9.6 Q20 4 26.4 9.6 Q20 14.8 13.6 9.6Z" fill="#fff7ed" /><circle cx={20} cy={9.4} r={2.7} fill="#dc2626" /><circle cx={20} cy={9.4} r={1.2} fill="#1c0a14" /><circle cx={19} cy={8.4} r={0.6} fill="#fff" />
  </>),
  relic_celestial_crown: head(<BaseHead s="#fbbf24" />, { z: 7, motion: 'float', art: <>
    <g transform="translate(0 -0.6)">{crown('wh-cc', ['#fde047', '#c026d3'], '#fde047', ['#67e8f9', '#f0abfc', '#f0abfc'])}</g>
    <ellipse cx={20} cy={-13} rx={8.6} ry={2.3} fill="none" stroke="#67e8f9" strokeWidth={3.4} opacity={0.22} /><ellipse cx={20} cy={-13} rx={8.6} ry={2.3} fill="none" stroke="#a5f3fc" strokeWidth={1.2} />
  </> }),
  paragon_quantum_crown: head(<BaseHead />, { z: 7, motion: 'float', art: <>
    <P d="M10 1.6 L7 -9 L13.6 -5 L16 -13 L20 -7.4 L24 -13 L26.4 -5 L33 -9 L30 1.6 Q20 4.4 10 1.6Z" f="#0b2a52" s="#7dd3fc" />
    <path d="M20 -6 L22 -2.8 L20 0.4 L18 -2.8Z" fill="#ecfeff" /><Dot x={13.6} y={-1.4} r={1.1} c="#c4b5fd" /><Dot x={26.4} y={-1.4} r={1.1} c="#c4b5fd" />
    <circle cx={16} cy={-14} r={1.1} fill="#a5f3fc" /><circle cx={24} cy={-14} r={1.1} fill="#a5f3fc" />
  </> }),
  asc_crystal: head(<>
    <Both><P d="M13 14 L6.4 6 L9.4 -1.6 L14 5Z" f="#3b5bb5" s="#bfdbfe" w={0.9} /></Both>
    <P d="M20 -9 L29 1 L26 17.8 H14 L11 1Z" f="#5b7fe0" s="#dbeafe" w={1.2} />
    <path d="M20 -9 L15.6 2 L11 1Z M20 -9 L24.4 2 L15.6 2Z" fill="#bfdbfe" opacity={0.75} /><path d="M24.4 2 L29 1 L26 17.8 L21.6 17.8Z" fill="#312e81" opacity={0.6} />
    <L d="M11 1 L15.6 2 H24.4 L29 1 M15.6 2 L17.6 17.8 M24.4 2 L22.4 17.8" s="#eff6ff" w={0.6} />
    <path d="M13.8 7 L18.4 8.6 L14.6 10Z M26.2 7 L21.6 8.6 L25.4 10Z" fill="#fff" />
  </>),
  asc_flame: head(<>
    <Grad id="wh-fl" stops={['#facc15', '#ea580c', '#991b1b']} />
    <P d="M20 18.4 Q9 18 9.4 7 Q10 2 12.6 -0.6 Q12.8 2.4 15 3 Q13.6 -7 21 -13 Q20.4 -7 24.4 -4 Q26.4 -2 26 1 Q28 0 27.8 -2.6 Q31 2 30.6 8 Q30 18 20 18.4Z" f="url(#wh-fl)" s="#fdba74" w={1.1} />
    <path d="M20 17.4 Q13 17 13.4 10 Q14 7 16.4 5 Q17 7.6 18.6 7 Q18.4 2 21.4 -1.4 Q21.6 3 24.6 5.6 Q27 9 26.4 12 Q25.4 17 20 17.4Z" fill="#fde68a" />
    <path d="M14.6 9.6 L18.6 11 L17.8 13 L15 12.4Z M25.4 9.6 L21.4 11 L22.2 13 L25 12.4Z" fill="#7c2d12" />
  </>),
  asc_storm: head(<>
    <Grad id="wh-st" stops={['#93c5fd', '#1e3a8a']} />
    <P d="M12 14.6 Q5.4 14.6 5.8 9 Q6.4 5 10.4 4.8 Q10 -3.6 17.6 -4.4 Q23 -5 25.6 -0.6 Q31.6 -1.4 32.4 4.4 Q36 6.4 34.4 10.6 Q33 14.6 28 14.6Z" f="url(#wh-st)" s="#bfdbfe" w={1.2} />
    <L d="M11 1.4 Q13 -2 17 -2" s="#fff" w={1} o={0.8} />
    <path d="M13.4 6 L18.4 7.6 L17.6 10 L14 9.4Z M26.6 6 L21.6 7.6 L22.4 10 L26 9.4Z" fill="#fef9c3" />
  </>, { z: 7, motion: 'blink', art: <><P d="M13.4 13.6 L10.4 18 H13 L11 22.4" s="#fde047" w={1.3} /><P d="M28 13.6 L25.6 17.4 H28.2 L26.6 21" s="#fde047" w={1.3} /></> }),
  asc_celestial: head(<>
    <radialGradient id="wh-ce" cx="38%" cy="30%"><stop offset="0%" stopColor="#fffbeb" /><stop offset="50%" stopColor="#fbbf24" /><stop offset="100%" stopColor="#92400e" /></radialGradient>
    <circle cx={20} cy={8.2} r={12} fill="#fbbf24" opacity={0.2} /><circle cx={20} cy={8.2} r={9.6} fill="url(#wh-ce)" stroke="#fef3c7" strokeWidth={1} />
    <L d="M14 7.6 Q15.8 5.8 17.6 7.6 M22.4 7.6 Q24.2 5.8 26 7.6 M17.4 12 Q20 13.8 22.6 12" s="#78350f" w={1.2} />
  </>, { z: 7, motion: 'float', art: <>
    <ellipse cx={20} cy={-6} rx={11} ry={3.2} fill="none" stroke="#fde047" strokeWidth={5} opacity={0.22} /><ellipse cx={20} cy={-6} rx={11} ry={3.2} fill="none" stroke="#fef08a" strokeWidth={1.8} />
    <path d="M20 -14 L21 -11.4 L23.6 -10.6 L21 -9.8 L20 -7.2 L19 -9.8 L16.4 -10.6 L19 -11.4Z" fill="#fff" />
  </> }),
  asc_galaxy: head(<>
    <radialGradient id="wh-ga" cx="50%" cy="50%"><stop offset="0%" stopColor="#f5d0fe" /><stop offset="28%" stopColor="#a21caf" /><stop offset="100%" stopColor="#12062e" /></radialGradient>
    <circle cx={20} cy={7.4} r={13.4} fill="#a855f7" opacity={0.2} /><circle cx={20} cy={7.4} r={10.6} fill="url(#wh-ga)" stroke="#d8b4fe" strokeWidth={1.1} />
  </>, { z: 7, motion: 'turn', origin: '60px 37.4px', art: <>
    <L d="M20 7.4 Q26 3 27.6 9 Q28 14.4 20.6 15.8 M20 7.4 Q14 11.8 12.4 5.8 Q12 0.4 19.4 -1" s="#f5d0fe" w={1.5} o={0.85} />
    <circle cx={26} cy={1.6} r={0.7} fill="#fff" /><circle cx={13} cy={12.4} r={0.8} fill="#a5f3fc" /><circle cx={17} cy={14.8} r={0.5} fill="#fff" /><circle cx={23.6} cy={-0.6} r={0.5} fill="#fbcfe8" />
  </> }, { z: 8, art: <><Dot x={16.4} y={7.4} r={1.5} c="#fff" /><Dot x={23.6} y={7.4} r={1.5} c="#fff" /></> }),
  asc_omega: head(<>
    <Grad id="wh-om" stops={['#ffffff', '#7dd3fc', '#1e3a5f']} />
    <circle cx={20} cy={7} r={14} fill="#e0f2fe" opacity={0.16} />
    <P d="M10 17.8 L9.4 6 Q10 -4.6 20 -4.6 Q30 -4.6 30.6 6 L30 17.8 H24.6 L23 13.6 H17 L15.4 17.8Z" f="url(#wh-om)" s="#f0f9ff" w={1.2} />
    <path d="M12.4 6 L18.8 7.8 L18 11 L13 10Z M27.6 6 L21.2 7.8 L22 11 L27 10Z" fill="#0c4a6e" /><path d="M14 7.6 L17.6 8.6 L17.2 9.8 L14.2 9.2Z M26 7.6 L22.4 8.6 L22.8 9.8 L25.8 9.2Z" fill="#a5f3fc" />
    <L d="M17.4 2.6 H18.6 Q16.6 0.8 17.6 -1 Q18.6 -2.6 20 -2.6 Q21.4 -2.6 22.4 -1 Q23.4 0.8 21.4 2.6 H22.6" s="#0369a1" w={1.1} />
    <Both><P d="M9.4 4 L4 -3.4 L10.6 -0.8Z" f="#bae6fd" s="#f0f9ff" w={0.8} /></Both>
  </>),
};

/* ---------- Capes and wings ---------- */
const CAPES: Record<string, Part[]> = {
  bm_void_cape: cape('wc-void', ['#3b4a6b', '#1a1440', '#05060f'], '#8ea3c7', <>
    <L d="M12 19 Q8 34 4.6 48 M20 18 V50 M28 19 Q32 34 35.4 48" s="#64748b" w={0.8} o={0.7} />
    <circle cx={3.6} cy={42} r={0.6} fill="#e2e8f0" /><circle cx={37.6} cy={40} r={0.5} fill="#e2e8f0" /><circle cx={34.6} cy={45.4} r={0.6} fill="#c4b5fd" /><circle cx={6.4} cy={35} r={0.5} fill="#c4b5fd" />
  </>, '#c4b5fd'),
  bm_plasma_cape: cape('wc-plasma', ['#fb7185', '#a21caf', '#0e7490'], '#fbcfe8', <>
    <L d="M7 26 Q3 36 1.6 45 M33 26 Q37 36 38.4 45" s="#fdf2f8" w={1.1} o={0.85} />
    <L d="M11 20 Q8 36 9 47 M29 20 Q32 36 31 47 M20 18 V50" s="#f9a8d4" w={0.8} o={0.7} />
  </>, '#67e8f9'),
  bm_singularity_cape: cape('wc-sing', ['#f59e0b', '#be123c', '#0b0a14'], '#fcd34d', <>
    <L d="M5.6 30 Q3 38 1 44 M34.4 30 Q37 38 39 44" s="#fef3c7" w={1.1} o={0.85} />
    <L d="M11 20 Q8 36 9 47 M29 20 Q32 36 31 47 M20 18 V50" s="#fbbf24" w={0.8} o={0.55} />
    <Both><circle cx={35} cy={42} r={2.6} fill="#05040a" stroke="#fde68a" strokeWidth={0.8} /></Both>
  </>, '#fde047'),
};

const WINGS: Record<string, Part[]> = {
  bm_ion_wings: wings(<>
    <Grad id="ww-ion" flat stops={['#0e7490', '#67e8f988']} />
    {[[70, -8, 7], [73, 5, 6.4], [68, 17, 5.6], [58, 27, 4.8]].map(([x, y, b]) => <React.Fragment key={y}><P d={feather(26, 22, x, y, b)} f="url(#ww-ion)" s="#38bdf8" w={1.1} /><L d={`M32 ${22 + (y - 22) * 0.14} L${x - 9} ${y + (22 - y) * 0.2}`} s="#ecfeff" w={0.8} o={0.8} /></React.Fragment>)}
    <Dot x={27} y={22} r={2.2} c="#a5f3fc" />
  </>),
  bm_prism_wings: wings(<>
    <Grad id="ww-pri" flat stops={['#6d28d9', '#c084fc', '#38bdf8']} />
    {['M27 21 L40 2 L64 -14 L58 4 L38 18Z', 'M29 22 L58 7 L76 1 L66 14 L40 23Z', 'M29 24 L62 17 L72 18 L58 28 L38 28Z', 'M28 26 L52 31 L56 38 L40 34Z'].map(d => <P key={d} d={d} f="url(#ww-pri)" s="#e9d5ff" w={1} />)}
    <L d="M40 2 L58 4 M58 7 L66 14 M62 17 L58 28" s="#fff" w={0.7} o={0.7} />
    <Dot x={28} y={23} r={2.2} c="#f0abfc" />
  </>),
  relic_quantum_wings: wings(<>
    <Grad id="ww-rel" flat stops={['#0891b2', '#22d3eeaa', '#c084fc']} />
    <P d="M27 22 L42 6 L58 -4 L61 -1 L45 11 L30 25Z" f="#12304a" s="#a5f3fc" w={1} />
    {['M46 7 L60 -1 L66 12 L50 16Z', 'M40 13 L49 17.6 L61 15 L59 26 L46 25Z', 'M33 20 L45 26.4 L55 28 L48 36 L36 31Z'].map(d => <P key={d} d={d} f="url(#ww-rel)" s="#67e8f9" w={1.1} />)}
    <Dot x={43} y={9} r={1.4} c="#fff" /><Dot x={28} y={23} r={2} c="#67e8f9" />
  </>),
  bm_quantum_wings_mk2: wings(<>
    <Grad id="ww-mk2" flat stops={['#0891b2', '#f43f5e', '#f59e0b']} />
    {[[62, -20, 6.6], [75, -9, 7], [79, 5, 6.6], [73, 18, 5.8], [61, 29, 5]].map(([x, y, b]) => <React.Fragment key={y}><P d={feather(26, 22, x, y, b)} f="url(#ww-mk2)" s="#fda4af" w={1.1} /><L d={`M33 ${22 + (y - 22) * 0.16} L${x - 10} ${y + (22 - y) * 0.2}`} s="#fff1f2" w={0.8} o={0.8} /></React.Fragment>)}
    <P d="M25 20 L34 12 L38 20 L32 29 L25 26Z" f="#4c0519" s="#67e8f9" w={1.1} /><Dot x={31} y={20.4} r={2} c="#a5f3fc" />
  </>),
};

const ALL: Record<string, Part[]> = { ...ACCESSORIES, ...HEADS, ...CAPES, ...WINGS };

// Every drawing uses the same canvas around the character: x -40..80 and y -30..70.
const Canvas = ({ part }: { part: Part }) => (
  <svg width={120} height={100} viewBox="-40 -30 120 100" style={{ display: 'block' }}>{part.art}</svg>
);

/** One worn item, placed over the 40 x 55 box of the character. */
export const Wearable = React.memo(function Wearable({ id }: { id: string }) {
  return <>{(ALL[id] ?? []).map((part, i) => (
    <div key={i} className="pointer-events-none absolute" style={{ left: -40, top: -30, zIndex: part.z, transform: part.mirror ? 'scaleX(-1)' : undefined }}>
      <Loop motion={part.motion} origin={part.origin}><Canvas part={part} /></Loop>
    </div>
  ))}</>;
});

/** Shop picture of a head or an accessory: the item on the character's head and shoulders, standing still. */
export function WearablePreview({ id, onHead }: { id: string; onHead: boolean }) {
  if (id === 'none') return <EmptySlot />;
  const parts = ALL[id] ?? [];
  return (
    <svg width={46} height={46} viewBox="-3 -17 46 46">
      {parts.filter(part => part.z < 3).map((part, i) => <g key={i}>{part.art}</g>)}
      <g opacity={0.6}>
        <path d="M9 30 V19 Q9 17 11 17 H29 Q31 17 31 19 V30Z" fill="#1e1b4b" stroke="#7c6bd6" strokeWidth={1.6} />
        <path d="M4.4 30 V21 H7 V30Z M33 30 V21 H35.6 V30Z" fill="#1e1b4b" stroke="#7c6bd6" strokeWidth={1} />
      </g>
      {(onHead || id === 'default') && <BaseHead s="#8b7cf0" />}
      {parts.filter(part => part.z >= 3).map((part, i) => <g key={i}>{part.art}</g>)}
    </svg>
  );
}

export const EmptySlot = () => <div className="grid h-8 w-8 place-items-center rounded-full border-2 border-dashed border-slate-600 text-xs text-slate-500">-</div>;
