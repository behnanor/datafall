// v1.05 new flow: short ARIA scene between chapters (chapter n-1 closes, chapter n opens), after layer 50 (the Core)
// and at the demo's end (layer 5 cliffhanger). Same look as the opening scene: dark terminal, typed lines.
// Title card first, then the lines; Continue (or Enter / Space) closes it, Esc skips at any time, a click while
// typing finishes the text at once.
//
// Shown by Game.tsx only while STORY_FLOW_ENABLED. It sits above the room; the loot box waits until it closes.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '@/lib/i18n';
import { AriaPortrait } from './AriaLine';
import { pick6 } from '@/lib/bossVariants';
import { prefersReducedMotion } from '@/lib/juice';
import { SCENE_CONTINUE, SCENE_SKIP_HINT, SCENE_SPEAKER, type OutcomeLine, type SceneLine } from '@/lib/chapterText';
import '@/styles/story.css';

export type BreachOutcome = 'win' | 'loss';

export interface ResolvedScene {
  eyebrow: string;
  title: string;
  subtitle: string;
  lines: Array<SceneLine | OutcomeLine>;
}

interface StorySceneProps {
  language: Language;
  scene: ResolvedScene;
  /** How the boss fight that led here ended (null: unknown, e.g. after a reload; reads as a win). */
  outcome: BreachOutcome | null;
  /** Colour era hue (colorEra.ts) of the chapter being entered, so the scene matches the room's new colour. */
  hue: number;
  onDone: () => void;
  playSound?: (type: 'celebrate') => void;
  reduceGlow?: boolean;
  testId?: string;
}

const TITLE_MS = 1100; // title card alone before the first line types
const CHAR_MS = 30;
const LINE_PAUSE_MS = 480;
const CLOSE_FADE_MS = 380;

const lineText = (line: SceneLine | OutcomeLine, outcome: BreachOutcome | null, language: Language): string =>
  'text' in line ? pick6(language, line.text) : pick6(language, outcome === 'loss' ? line.loss : line.win);

export function StoryScene({ language, scene, outcome, hue, onDone, playSound, reduceGlow = false, testId = 'story-scene' }: StorySceneProps) {
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);
  const [ms, setMs] = useState(0);
  const [closing, setClosing] = useState(false);
  const startRef = useRef(performance.now());
  const doneRef = useRef(false);

  const lines = useMemo(() => scene.lines.map(l => ({ speaker: l.speaker, text: lineText(l, outcome, language) })), [scene, outcome, language]);
  const lineStarts = useMemo(() => {
    let t = TITLE_MS;
    return lines.map(l => { const s = t; t += l.text.length * CHAR_MS + LINE_PAUSE_MS; return s; });
  }, [lines]);
  const endMs = lineStarts.length ? lineStarts[lineStarts.length - 1] + lines[lines.length - 1].text.length * CHAR_MS : TITLE_MS;
  const allDone = ms >= endMs;

  useEffect(() => { playSound?.('celebrate'); }, [playSound]);

  // Typewriter driven by the clock (a slow frame doesn't stretch the text).
  useEffect(() => {
    if (allDone) return;
    const id = window.setInterval(() => setMs(performance.now() - startRef.current), 40);
    return () => window.clearInterval(id);
  }, [allDone]);

  const close = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setClosing(true);
    window.setTimeout(onDone, CLOSE_FADE_MS);
  }, [onDone]);

  const finishTyping = useCallback(() => {
    startRef.current = performance.now() - endMs;
    setMs(endMs);
  }, [endMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // preventDefault: Game.tsx then doesn't open Settings with the same key press.
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (allDone) close(); else finishTyping();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [allDone, close, finishTyping]);

  // Which lines are visible, and how much of the current one.
  let current = -1;
  for (let i = 0; i < lines.length; i++) if (ms >= lineStarts[i]) current = i;
  const chars = current >= 0 ? Math.max(0, Math.min(lines[current].text.length, Math.floor((ms - lineStarts[current]) / CHAR_MS))) : 0;

  const streaks = useMemo(() => Array.from({ length: reducedMotion ? 0 : 26 }, (_, i) => ({
    id: i,
    left: (i / 26) * 100 + Math.random() * 3,
    delay: -Math.random() * 2400,
    duration: 1400 + Math.random() * 1600,
    height: 60 + Math.random() * 160,
    bright: Math.random() < 0.2,
  })), [reducedMotion]);

  return (
    <div
      className={`df-st-root ${closing ? 'is-out' : ''} ${reduceGlow ? 'is-low-glow' : ''} ${reducedMotion ? 'is-reduced' : ''}`}
      style={{ ['--df-st-hue' as string]: `${hue}deg` }}
      onPointerDown={(e) => { if (e.button === 0 && !allDone) finishTyping(); }}
      data-testid={testId}
      role="dialog"
      aria-modal="true"
      aria-label={scene.title}
    >
      <div className="df-st-tint" aria-hidden>
        <div className="df-st-streaks">
          {streaks.map(s => (
            <span
              key={s.id}
              className={s.bright ? 'is-bright' : ''}
              style={{ left: `${s.left}%`, height: s.height, animationDelay: `${s.delay}ms`, animationDuration: `${s.duration}ms` }}
            />
          ))}
        </div>
      </div>
      <div className="df-st-scan" aria-hidden />

      <div className="df-st-card">
        <p className="df-st-eyebrow">{scene.eyebrow}</p>
        <h2 className="df-st-title">{scene.title}</h2>
        {scene.subtitle && <p className="df-st-subtitle">{scene.subtitle}</p>}
        <div className="df-st-rule" aria-hidden />

        <div className="df-st-terminal" aria-live="polite">
          {lines.slice(0, current + 1).map((line, i) => {
            const typing = i === current && !allDone;
            return (
              <p key={i} className={`df-st-line is-${line.speaker}`}>
                {line.speaker === 'aria' && line === lines.find(l => l.speaker === 'aria') && <AriaPortrait size={84} className="df-aria--scene" />}
                {line.speaker === 'aria' && <span className="df-st-speaker">{pick6(language, SCENE_SPEAKER)}</span>}
                <span>{typing ? line.text.slice(0, chars) : line.text}</span>
                {typing && <span className="df-st-caret" aria-hidden />}
              </p>
            );
          })}
        </div>

        <div className="df-st-actions">
          <button
            type="button"
            className={`df-btn-main df-st-continue ${allDone ? 'is-on' : ''}`}
            onClick={close}
            tabIndex={allDone ? 0 : -1}
            data-testid={`${testId}-continue`}
          >
            {pick6(language, SCENE_CONTINUE)}
          </button>
        </div>
      </div>

      <div className="df-st-skip">{pick6(language, SCENE_SKIP_HINT)}</div>
    </div>
  );
}
