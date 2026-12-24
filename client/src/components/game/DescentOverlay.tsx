// v1.05 new flow: the fall after every breach (won or lost boss fight, or a skipped one). Light streaks rush
// upward so the room seems to drop one layer, the screen flashes in the colour of the era the player lands in
// (colorEra.ts), and the next layer's name shows. On a chapter change (new colour era) the fall is longer and
// sweeps from the old colour to the new one. Never blocks input (pointer-events: none). Replaces the old
// "ASCENDED" burst while STORY_FLOW_ENABLED.
import { useEffect, useMemo } from 'react';
import { prefersReducedMotion } from '@/lib/juice';
import '@/styles/story.css';

export interface DescentInfo {
  key: number;
  title: string;
  subtitle: string;
  /** Small ARIA line (after a lost fight). */
  aria?: string;
  /** Era hues (degrees) before and after; different = chapter change. */
  fromHue: number;
  toHue: number;
}

const FALL_MS = 2600;
const ERA_FALL_MS = 3600;

export function DescentOverlay({ info, reduceGlow = false, onDone }: { info: DescentInfo; reduceGlow?: boolean; onDone: () => void }) {
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);
  const eraChange = info.fromHue !== info.toHue;
  const duration = eraChange ? ERA_FALL_MS : FALL_MS;

  useEffect(() => {
    const id = window.setTimeout(onDone, duration);
    return () => window.clearTimeout(id);
  }, [duration, onDone, info.key]);

  const streaks = useMemo(() => Array.from({ length: reducedMotion ? 0 : reduceGlow ? 18 : 34 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 500,
    duration: 500 + Math.random() * 500,
    height: 120 + Math.random() * 260,
    bright: Math.random() < 0.25,
  })), [reducedMotion, reduceGlow, info.key]);

  return (
    <div
      key={info.key}
      className={`df-dc-root ${eraChange ? 'is-era' : ''} ${reducedMotion ? 'is-reduced' : ''} ${reduceGlow ? 'is-low-glow' : ''}`}
      style={{
        ['--df-dc-from' as string]: `${info.fromHue}deg`,
        ['--df-dc-to' as string]: `${info.toHue}deg`,
        ['--df-dc-ms' as string]: `${duration}ms`,
      }}
      data-testid="descent-overlay"
      aria-hidden
    >
      <div className="df-dc-tint">
        <div className="df-dc-flash" />
        <div className="df-dc-streaks">
          {streaks.map(s => (
            <span
              key={s.id}
              className={s.bright ? 'is-bright' : ''}
              style={{ left: `${s.left}%`, height: s.height, animationDelay: `${s.delay}ms`, animationDuration: `${s.duration}ms` }}
            />
          ))}
        </div>
        <div className="df-dc-band" />
      </div>
      <div className="df-dc-text">
        <p className="df-dc-title">{info.title}</p>
        <p className="df-dc-sub">{info.subtitle}</p>
        {info.aria && <p className="df-dc-aria"><span className="df-st-speaker">ARIA</span>{info.aria}</p>}
      </div>
    </div>
  );
}
