// v1.05 new flow: the opening scene (plan, 0:00-0:05). A dark terminal, ARIA's first lines and a flickering
// Core. The first click anywhere cracks the Core, lights the room, rains data and (through the browser's
// first-gesture audio unlock) starts the music. Then the scene fades out and calls onDone, which marks the
// opening done so the quest panel takes over.
//
// Shown by Game.tsx only while STORY_FLOW_ENABLED && !story.openingDone. Old saves never see it (migrateStory).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '@/lib/i18n';
import { AriaPortrait } from './AriaLine';
import { pick6 } from '@/lib/bossVariants';
import { prefersReducedMotion, screenShakeAllowed, shakeElement } from '@/lib/juice';
import {
  OPENING_AFTER_CRACK,
  OPENING_BOOT_LINES,
  OPENING_CLICK_PROMPT,
  OPENING_SKIP_HINT,
  OPENING_SPEAKER,
} from '@/lib/openingText';
import '@/styles/opening.css';

interface OpeningSceneProps {
  language: Language;
  /** The real core click (data +1, stats, sound). Called once, by the click that cracks the Core. */
  onCoreClick: () => void;
  /** Scene over (finished or skipped with Esc). */
  onDone: () => void;
  playSound?: (type: 'crit' | 'celebrate') => void;
  reduceGlow?: boolean;
}

type Phase = 'boot' | 'crack' | 'out';

// Timeline (ms). Boot: typing speed and pauses. Crack: from the first click.
const CHAR_MS = 32;
const LINE_PAUSE_MS = 520;
const FIRST_LINE_DELAY_MS = 700;
const PROMPT_FALLBACK_MS = 4200; // "CLICK" shows by then even if the lines are still typing
const CRACK_FLASH_MS = 320;
const REVEAL_END_MS = 1500;
const OUT_AT_MS = 3600;
const OUT_FADE_MS = 500;

// Crack lines from the Core's centre (SVG units, Core box is 200x200 with centre 100,100).
const CRACKS = [
  'M100 100 L84 74 L88 58 L76 36',
  'M100 100 L122 82 L136 86 L152 64',
  'M100 100 L118 118 L114 138 L130 158',
  'M100 100 L78 112 L62 108 L44 126',
  'M100 100 L100 124 L92 146',
  'M100 100 L110 72 L124 54',
];

export function OpeningScene({ language, onCoreClick, onDone, playSound, reduceGlow = false }: OpeningSceneProps) {
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);
  const [phase, setPhase] = useState<Phase>('boot');
  const [bootMs, setBootMs] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);
  const crackedRef = useRef(false);

  const lines = useMemo(() => OPENING_BOOT_LINES.map(l => ({ speaker: l.speaker, text: pick6(language, l.text) })), [language]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  // Typewriter for the boot lines, driven by the clock (a slow frame doesn't stretch the text).
  const lineStarts = useMemo(() => {
    let t = FIRST_LINE_DELAY_MS;
    return lines.map(l => { const start = t; t += l.text.length * CHAR_MS + LINE_PAUSE_MS; return start; });
  }, [lines]);
  const bootEndMs = lineStarts.length ? lineStarts[lineStarts.length - 1] + lines[lines.length - 1].text.length * CHAR_MS : 0;
  useEffect(() => {
    if (phase !== 'boot') return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const t = performance.now() - start;
      setBootMs(t);
      if (t > bootEndMs + 200 && t > PROMPT_FALLBACK_MS) window.clearInterval(id);
    }, 40);
    return () => window.clearInterval(id);
  }, [phase, bootEndMs]);
  const typed = useMemo(() => {
    let line = 0;
    while (line + 1 < lines.length && bootMs >= lineStarts[line + 1]) line++;
    const chars = Math.max(0, Math.min(lines[line]?.text.length ?? 0, Math.floor((bootMs - lineStarts[line]) / CHAR_MS)));
    return { line, chars, started: bootMs >= lineStarts[0], allDone: bootMs >= bootEndMs };
  }, [bootMs, lines, lineStarts, bootEndMs]);
  const promptVisible = typed.allDone || bootMs >= PROMPT_FALLBACK_MS;

  // Esc skips the whole scene (also the way out for players who already know the game).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // preventDefault: Game.tsx then doesn't open Settings with the same key press.
      e.preventDefault();
      e.stopImmediatePropagation();
      finish();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [finish]);

  // Crack timeline: the dark shade opens as a growing circle from the Core, then the scene leaves.
  useEffect(() => {
    if (phase !== 'crack') return;
    const shade = shadeRef.current;
    const start = performance.now();
    let raf = 0;
    const maxR = Math.hypot(window.innerWidth, window.innerHeight);
    const step = (now: number) => {
      const t = now - start;
      if (shade) {
        const k = Math.min(1, Math.max(0, (t - CRACK_FLASH_MS * 0.6) / (REVEAL_END_MS - CRACK_FLASH_MS * 0.6)));
        const eased = 1 - Math.pow(1 - k, 3);
        shade.style.setProperty('--df-op-r', `${Math.round(eased * maxR)}px`);
      }
      if (t < REVEAL_END_MS + 50) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const outId = window.setTimeout(() => setPhase('out'), OUT_AT_MS);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(outId); };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'out') return;
    const id = window.setTimeout(finish, OUT_FADE_MS);
    return () => window.clearTimeout(id);
  }, [phase, finish]);

  const crack = useCallback(() => {
    if (crackedRef.current) return;
    crackedRef.current = true;
    onCoreClick();
    playSound?.('crit');
    window.setTimeout(() => playSound?.('celebrate'), CRACK_FLASH_MS);
    if (screenShakeAllowed()) window.setTimeout(() => shakeElement(rootRef.current, 1.6), CRACK_FLASH_MS);
    setPhase('crack');
  }, [onCoreClick, playSound]);

  // Data rain columns: fixed per mount so re-renders don't reshuffle them.
  const rain = useMemo(() => Array.from({ length: reducedMotion ? 0 : 42 }, (_, i) => ({
    id: i,
    left: (i / 42) * 100 + Math.random() * 2,
    delay: Math.random() * 700,
    duration: 1100 + Math.random() * 900,
    glyphs: Array.from({ length: 6 + Math.floor(Math.random() * 6) }, () => (Math.random() < 0.5 ? '0' : '1')).join('\n'),
    bright: Math.random() < 0.25,
  })), [reducedMotion]);

  const shards = useMemo(() => Array.from({ length: reducedMotion ? 0 : 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
    const d = 140 + Math.random() * 160;
    return { id: i, dx: Math.cos(a) * d, dy: Math.sin(a) * d, rot: Math.random() * 540 - 270, size: 8 + Math.random() * 12 };
  }), [reducedMotion]);

  const cracked = phase !== 'boot';
  const typedLines = typed.started ? lines.slice(0, typed.line + 1) : [];

  return (
    <div
      ref={rootRef}
      className={`df-op-root ${cracked ? 'is-cracked' : ''} ${phase === 'out' ? 'is-out' : ''} ${reduceGlow ? 'is-low-glow' : ''} ${reducedMotion ? 'is-reduced' : ''}`}
      // Before the crack the whole screen is the click target, so a player who clicks anywhere is not stuck.
      // After it, clicks fall through to the room (real clicks with the room's own effects).
      onPointerDown={cracked ? undefined : (e) => { if (e.button === 0) crack(); }}
      data-testid="opening-scene"
      role="presentation"
    >
      <div ref={shadeRef} className="df-op-shade" />
      <div className="df-op-scan" aria-hidden />

      <div className="df-op-terminal" aria-live="polite">
        {typedLines.map((line, i) => {
          const isCurrent = phase === 'boot' && i === typed.line && !typed.allDone;
          const text = isCurrent ? line.text.slice(0, typed.chars) : line.text;
          return (
            <p key={i} className={`df-op-line is-${line.speaker}`}>
              {line.speaker === 'aria' && line === lines.find(l => l.speaker === 'aria') && <AriaPortrait size={84} className="df-aria--scene" />}
              {line.speaker === 'aria' && <span className="df-op-speaker">{pick6(language, OPENING_SPEAKER)}</span>}
              <span>{text}</span>
              {isCurrent && <span className="df-op-caret" aria-hidden />}
            </p>
          );
        })}
      </div>

      <div className="df-op-core" aria-hidden>
        <div className="df-op-core-glow" />
        <svg viewBox="0 0 200 200" className="df-op-core-svg">
          <defs>
            <radialGradient id="dfOpCoreFill" cx="50%" cy="42%" r="62%">
              <stop offset="0%" stopColor="#e0fbff" />
              <stop offset="35%" stopColor="#5ee7f7" />
              <stop offset="75%" stopColor="#0e7490" />
              <stop offset="100%" stopColor="#082f49" />
            </radialGradient>
          </defs>
          <g className="df-op-ring df-op-ring-a">
            <circle cx="100" cy="100" r="92" fill="none" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="10 7 2 7" />
          </g>
          <g className="df-op-ring df-op-ring-b">
            <circle cx="100" cy="100" r="78" fill="none" stroke="#a78bfa" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 9" />
          </g>
          <g className="df-op-crystal">
            <polygon points="100,34 157,67 157,133 100,166 43,133 43,67" fill="url(#dfOpCoreFill)" stroke="#a5f3fc" strokeWidth="2" />
            <polyline points="100,34 100,100 157,133" fill="none" stroke="#cffafe" strokeOpacity="0.5" strokeWidth="1.2" />
            <polyline points="43,133 100,100 157,67" fill="none" stroke="#cffafe" strokeOpacity="0.32" strokeWidth="1.2" />
            <polyline points="43,67 100,100 100,166" fill="none" stroke="#082f49" strokeOpacity="0.45" strokeWidth="1.2" />
            <circle cx="100" cy="100" r="9" fill="#f0fdff" className="df-op-heart" />
          </g>
          <g className="df-op-cracks">
            {CRACKS.map((d, i) => (
              <path key={i} d={d} pathLength={1} style={{ animationDelay: `${i * 30}ms` }} />
            ))}
          </g>
        </svg>
        {shards.map(s => (
          <span
            key={s.id}
            className="df-op-shard"
            style={{ ['--dx' as string]: `${s.dx}px`, ['--dy' as string]: `${s.dy}px`, ['--rot' as string]: `${s.rot}deg`, width: s.size, height: s.size }}
          />
        ))}
        {!cracked && (
          <div className={`df-op-prompt ${promptVisible ? 'is-on' : ''}`}>{pick6(language, OPENING_CLICK_PROMPT)}</div>
        )}
      </div>

      <div className="df-op-flash" aria-hidden />

      {cracked && (
        <div className="df-op-rain" aria-hidden>
          {rain.map(c => (
            <span
              key={c.id}
              className={c.bright ? 'is-bright' : ''}
              style={{ left: `${c.left}%`, animationDelay: `${CRACK_FLASH_MS + c.delay}ms`, animationDuration: `${c.duration}ms` }}
            >
              {c.glyphs}
            </span>
          ))}
        </div>
      )}

      {cracked && (
        <p className="df-op-after">
          <span className="df-op-speaker">{pick6(language, OPENING_SPEAKER)}</span>
          {pick6(language, OPENING_AFTER_CRACK)}
        </p>
      )}

      {!cracked && <div className="df-op-skip">{pick6(language, OPENING_SKIP_HINT)}</div>}
    </div>
  );
}
