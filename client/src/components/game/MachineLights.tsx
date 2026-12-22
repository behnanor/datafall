import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';

// Machine lights without per-frame JavaScript.
// The blinking LEDs, spinning fans and pulsing glow used to be ~20 framer-motion animations per machine
// layer (1,600+ attribute writes per frame in a full room), and every write repainted the machine.
// Now each tower gets one filmstrip: LOOP_FRAMES pictures of all its lights, drawn once as an SVG image and
// slid sideways by a single stepped browser animation. Nothing is repainted while it plays.
// All towers step on the same clock, so the lights cause at most LIGHT_FPS screen updates per second.
// These are WAAPI animations on purpose: fpsLimiter.ts steps CSS keyframe loops from JavaScript.

const LIGHT_FPS = 12;
const LOOP_SECONDS = 2;
const LOOP_FRAMES = LIGHT_FPS * LOOP_SECONDS;
// The halo adds to the static glow of the layers, so its peak stays below 1 to match the old brightness.
const HALO_PEAK = 0.65;

interface LightColors {
  primary: string;
  secondary: string;
}

// Nearest speed that repeats a whole number of times per loop, so the strip has no visible seam.
const cycleProgress = (time: number, duration: number, delay = 0): number => {
  const cyclesPerLoop = Math.max(1, Math.round(LOOP_SECONDS / duration));
  const progress = ((time - delay) / LOOP_SECONDS) * cyclesPerLoop;
  return progress - Math.floor(progress);
};

// 0 -> 1 -> 0 with soft ends.
const pulse = (time: number, duration: number, delay = 0): number =>
  0.5 - 0.5 * Math.cos(cycleProgress(time, duration, delay) * Math.PI * 2);

const pulseBetween = (min: number, max: number, time: number, duration: number, delay = 0): string =>
  (min + (max - min) * pulse(time, duration, delay)).toFixed(2);

const range = (length: number): number[] => Array.from({ length }, (_, index) => index);

const MINING_FAN_SLOTS = [
  { cx: 62, cy: 38 },
  { cx: 74, cy: 43 },
  { cx: 60, cy: 50 },
  { cx: 72, cy: 55 },
  { cx: 84, cy: 50 },
];

export const getMiningFanSlots = (tier: number) => MINING_FAN_SLOTS.slice(0, 2 + tier);
export const getMiningGpuRows = (tier: number): number => Math.min(2 + tier, 4);

// Lights on the side faces: visible on every layer of a tower.
const isoSideLights = (tier: number, { primary, secondary }: LightColors, t: number): string =>
  range(3 + tier).map(i =>
    `<circle cx="${71.5 + (i % 2) * 2.5}" cy="${36 + i * 5}" r="1.4" fill="${i % 2 === 0 ? primary : secondary}" opacity="${pulseBetween(0.35, 1, t, 0.65, i * 0.12)}"/>`
  ).join('') +
  range(2 + tier).map(i =>
    `<path d="M19 ${34 + i * 5}L35 ${42 + i * 5}" stroke="${primary}" stroke-width=".7" opacity="${pulseBetween(0.2, 0.5, t, 1.2, i * 0.14)}"/>`
  ).join('');

// Lights on the top face: the layer above covers them, so only the top layer draws them.
const isoTopLights = (tier: number, { primary, secondary }: LightColors, t: number): string => {
  let out = '';
  if (tier >= 2) out += `<path d="M50 22L66 30L50 38L34 30Z" fill="${primary}" opacity="${pulseBetween(0.12, 0.3, t, 1.05)}"/>`;
  if (tier >= 3) out += `<circle cx="50" cy=".5" r="2" fill="${primary}" opacity="${pulseBetween(0.5, 1, t, 1)}"/>`;
  if (tier >= 4) {
    const grow = 1 + 0.08 * pulse(t, 1.5);
    out += `<ellipse cx="50" cy="30" rx="${(14 * grow).toFixed(2)}" ry="${(6 * grow).toFixed(2)}" fill="none" stroke="${primary}" stroke-width=".65" opacity="${pulseBetween(0.2, 0.65, t, 1.5)}"/>`;
    out += `<circle cx="50" cy="30" r="2.1" fill="${primary}" opacity="${pulseBetween(0.35, 1, t, 0.5)}"/>`;
    out += `<path d="M40 33L50 38L60 33" stroke="${secondary}" stroke-width=".7" fill="none" opacity="${pulseBetween(0.3, 1, t, 0.8)}"/>`;
  }
  return out;
};

const miningSideLights = (tier: number, { primary, secondary }: LightColors, t: number): string => {
  const leds = range(getMiningGpuRows(tier)).map(row =>
    range(Math.min(2 + tier, 5)).map(j =>
      `<circle cx="${21 + j * 4}" cy="${(35.7 + row * 8).toFixed(1)}" r=".9" fill="${j % 2 === 0 ? primary : secondary}" opacity="${pulseBetween(0.35, 1, t, 0.45, (row + j) * 0.08)}"/>`
    ).join('')
  ).join('');
  const angle = Math.round(cycleProgress(t, Math.max(0.32, 0.7 - tier * 0.08)) * 360);
  const fans = getMiningFanSlots(tier).map(({ cx, cy }) =>
    `<g transform="translate(${cx} ${cy}) rotate(${angle})">` +
    `<ellipse rx="2.3" ry="1.7" fill="url(#fan)"/>` +
    `<path d="M-2.2 0L0 -1.6L2.2 0" stroke="${primary}" stroke-width=".6" fill="none" opacity=".85"/>` +
    `<path d="M-1.6 1.1L0 -1.7L1.6 1.1" stroke="${secondary}" stroke-width=".45" fill="none" opacity=".7"/></g>`
  ).join('');
  return leds + fans +
    `<path d="M56 60L78 50" stroke="${primary}" stroke-width=".9" opacity="${pulseBetween(0.3, 0.9, t, 1)}"/>` +
    (tier >= 2 ? `<path d="M58 64L82 54" stroke="${secondary}" stroke-width=".7" opacity="${pulseBetween(0.25, 0.7, t, 0.9, 0.15)}"/>` : '');
};

const miningTopLights = (tier: number, { primary }: LightColors, t: number): string => {
  let out = '';
  if (tier >= 3) out += `<circle cx="50" cy="-2" r="1.9" fill="${primary}" opacity="${pulseBetween(0.35, 1, t, 0.75)}"/>`;
  if (tier >= 4) {
    const grow = 1 + 0.08 * pulse(t, 1.4);
    out += `<ellipse cx="50" cy="24" rx="${(15 * grow).toFixed(2)}" ry="${(5.7 * grow).toFixed(2)}" fill="none" stroke="${primary}" stroke-width=".65" opacity="${pulseBetween(0.2, 0.65, t, 1.4)}"/>`;
  }
  return out;
};

const buildFilmstrip = (isMining: boolean, tier: number, stackCount: number, layerStep: number, boxHeight: number, colors: LightColors): string => {
  const side = isMining ? miningSideLights : isoSideLights;
  const top = isMining ? miningTopLights : isoTopLights;
  const height = boxHeight + (stackCount - 1) * layerStep;
  const frames = range(LOOP_FRAMES).map(frame => {
    const t = frame / LIGHT_FPS;
    // Layer 0 is the bottom of the tower; the top layer sits at y = 0.
    const copies = range(stackCount - 1).map(i =>
      `<use href="#s${frame}" y="${((i + 1) * layerStep).toFixed(2)}"/>`
    ).join('');
    return `<svg x="${frame * 100}" width="100" height="${height.toFixed(2)}">` +
      `<g id="s${frame}">${side(tier, colors, t)}</g>${copies}${top(tier, colors, t)}</svg>`;
  }).join('');
  const fanGradient = isMining
    ? `<radialGradient id="fan" cx="40%" cy="35%"><stop offset="0" stop-color="${colors.primary}" stop-opacity=".85"/><stop offset="1" stop-color="${colors.secondary}" stop-opacity=".25"/></radialGradient>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LOOP_FRAMES * 100} ${height.toFixed(2)}" preserveAspectRatio="none">${fanGradient}${frames}</svg>`;
};

// Start on the shared document clock so every tower changes frame at the same moment.
const playInStep = (element: HTMLElement, keyframes: Keyframe[], frames: number, offsetFrames = 0): (() => void) => {
  const animation = element.animate(keyframes, {
    duration: (frames / LIGHT_FPS) * 1000,
    iterations: Infinity,
    easing: `steps(${frames})`,
  });
  animation.startTime = -(offsetFrames / LIGHT_FPS) * 1000;
  return () => animation.cancel();
};

export interface MachineTowerProps {
  isMining: boolean;
  tier: number;
  stackCount: number;
  /** Screen box of the whole tower, top layer included. */
  left: number;
  top: number;
  width: number;
  layerHeight: number;
  /** Vertical distance between two layers, in pixels. */
  stackOffset: number;
  zIndex: number;
  opacity: number;
}

/** All blinking parts of one tower, drawn over its (static) layers. */
export const MachineLights = React.memo(function MachineLights({
  isMining, tier, stackCount, left, top, width, layerHeight, stackOffset, zIndex, opacity, primary, secondary, phase,
}: MachineTowerProps & LightColors & { phase: number }) {
  const stripRef = useRef<HTMLDivElement>(null);
  const height = layerHeight + (stackCount - 1) * stackOffset;
  const stripWidth = width * LOOP_FRAMES;

  const backgroundImage = useMemo(() => {
    const unitsPerPixel = 100 / width;
    const svg = buildFilmstrip(isMining, tier, stackCount, stackOffset * unitsPerPixel, layerHeight * unitsPerPixel, { primary, secondary });
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }, [isMining, tier, stackCount, stackOffset, layerHeight, width, primary, secondary]);

  useLayoutEffect(() => {
    if (!stripRef.current) return;
    return playInStep(
      stripRef.current,
      [{ transform: 'translateX(0px)' }, { transform: `translateX(${-stripWidth}px)` }],
      LOOP_FRAMES,
      phase % LOOP_FRAMES,
    );
  }, [stripWidth, phase]);

  return (
    <motion.div
      className="absolute pointer-events-none overflow-hidden"
      style={{ left, top, width, height, zIndex }}
      initial={{ opacity: 0 }}
      animate={{ opacity }}
      transition={{ duration: 0.25, delay: 0.2 }}
    >
      <div
        ref={stripRef}
        style={{ width: stripWidth, height, backgroundImage, backgroundSize: '100% 100%' }}
      />
    </motion.div>
  );
});

/** Pulsing neon halo behind one tower: a blurred silhouette that is painted once and only changes opacity. */
export const MachineHalo = React.memo(function MachineHalo({
  isMining, stackCount, left, top, width, layerHeight, stackOffset, zIndex, opacity, glow, blur, seconds, phase,
}: Omit<MachineTowerProps, 'tier'> & { glow: string; blur: number; seconds: number; phase: number }) {
  const haloRef = useRef<HTMLDivElement>(null);
  const height = layerHeight + (stackCount - 1) * stackOffset;

  useLayoutEffect(() => {
    if (!haloRef.current) return;
    return playInStep(
      haloRef.current,
      [{ opacity: 0, easing: 'ease-in-out' }, { opacity: HALO_PEAK, easing: 'ease-in-out' }, { opacity: 0 }],
      Math.max(2, Math.round(seconds * LIGHT_FPS)),
      phase,
    );
  }, [seconds, phase]);

  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{ left, top, width, height, zIndex }}
      initial={{ opacity: 0 }}
      animate={{ opacity }}
      transition={{ duration: 0.25, delay: 0.2 }}
    >
      <div ref={haloRef} style={{ width, height, opacity: 0 }}>
        <svg width={width} height={height} style={{ overflow: 'visible', filter: `blur(${blur}px)` }}>
          {range(stackCount).map(i => (
            <svg key={i} y={i * stackOffset} width={width} height={layerHeight} viewBox={isMining ? '0 0 100 80' : '0 0 100 75'}>
              <polygon points={isMining ? '50,6 90,24 90,54 50,72 10,54 10,24' : '50,8 88,26 88,50 50,68 12,50 12,26'} fill={glow} />
            </svg>
          ))}
        </svg>
      </div>
    </motion.div>
  );
});
