import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { getBossArt, getUiIcon, type UiIcon } from '@/lib/uiArt';

export type CelebrationKind = 'ascend' | 'shop' | 'legendary' | 'finale';

interface CelebrationProps {
  kind: CelebrationKind;
  title?: string;
  subtitle?: string;
  /** Picture for this moment; every kind has a normal one. */
  art?: UiIcon;
  // Reduce Scene Glow: fewer particles, no glow shadows.
  reduced?: boolean;
  onDone: () => void;
}

// Burst for the big moments: a 3D picture on turning rays, a shock ring and flying shards. Everything moves with
// WAAPI transforms, so the browser animates it without drawing anything again.
const SETTINGS: Record<CelebrationKind, { particles: number; durationMs: number; colors: string[]; spread: number }> = {
  ascend: { particles: 28, durationMs: 1800, colors: ['#22d3ee', '#a855f7', '#f0abfc'], spread: 320 },
  shop: { particles: 32, durationMs: 2400, colors: ['#34d399', '#22d3ee', '#fde047'], spread: 360 },
  legendary: { particles: 44, durationMs: 2600, colors: ['#fbbf24', '#fde047', '#f97316'], spread: 420 },
  finale: { particles: 110, durationMs: 5200, colors: ['#f97316', '#fde047', '#f0abfc', '#22d3ee', '#ffffff'], spread: 720 },
};

const ICON: Record<Exclude<CelebrationKind, 'finale'>, UiIcon> = { ascend: 'ascend', shop: 'cosmetics', legendary: 'achievements' };

export function Celebration({ kind, title, subtitle, art, reduced = false, onDone }: CelebrationProps) {
  const config = SETTINGS[kind];
  const count = reduced ? Math.ceil(config.particles / 3) : config.particles;

  useEffect(() => {
    const timeout = setTimeout(onDone, config.durationMs);
    return () => clearTimeout(timeout);
  }, [config.durationMs, onDone]);

  const shards = useMemo(() => Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const distance = config.spread * (0.45 + Math.random() * 0.55);
    return {
      id: i,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance * 0.75,
      turn: angle * (180 / Math.PI) + 90,
      size: 6 + Math.random() * (kind === 'finale' ? 12 : 8),
      color: config.colors[i % config.colors.length],
      delay: Math.random() * (kind === 'finale' ? 1600 : 250),
    };
  }), [count, config, kind]);

  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const total = config.durationMs, el = root.current;
    if (!el?.animate) return;
    const play = (selector: string, frames: Keyframe[], options: KeyframeAnimationOptions) =>
      el.querySelectorAll(selector).forEach(node => node.animate(frames, { fill: 'both', ...options }));
    el.querySelectorAll<HTMLElement>('.df-cb-shard').forEach((node, i) => {
      const s = shards[i];
      node.animate([
        { transform: `rotate(${s.turn}deg) scale(0.3)`, opacity: 1 },
        { transform: `translate(${s.x}px, ${s.y}px) rotate(${s.turn}deg) scale(1)`, opacity: 0 },
      ], { duration: total - s.delay, delay: s.delay, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)', fill: 'both' });
    });
    play('.df-cb-ring', [{ transform: 'scale(0.1)', opacity: 0.9 }, { transform: 'scale(1)', opacity: 0 }], { duration: 900, easing: 'ease-out' });
    play('.df-cb-rays', [{ transform: 'rotate(0deg) scale(0.4)', opacity: 0 }, { transform: 'rotate(14deg) scale(1)', opacity: 1, offset: 0.15 }, { transform: 'rotate(50deg) scale(1.05)', opacity: 1, offset: 0.78 }, { transform: 'rotate(64deg) scale(1.1)', opacity: 0 }], { duration: total });
    play('.df-cb-main', [{ transform: 'scale(0.5)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.13 }, { transform: 'scale(1)', opacity: 1, offset: 0.2 }, { transform: 'scale(1)', opacity: 1, offset: 0.8 }, { transform: 'scale(1.02)', opacity: 0 }], { duration: total });
    play('.df-cb-flash', [{ opacity: 0 }, { opacity: reduced ? 0.2 : 0.55, offset: 0.35 }, { opacity: 0 }], { duration: 1200 });
  }, [config.durationMs, shards, reduced]);

  return (
    <div ref={root} className={`df-cb ${reduced ? 'is-low-glow' : ''}`} style={{ '--ac': config.colors[0] } as CSSProperties} data-testid={`celebration-${kind}`}>
      {kind === 'finale' && <div className="df-cb-flash" />}
      <div className="df-cb-ring" />
      {shards.map(s => <span key={s.id} className="df-cb-shard" style={{ width: s.size * 0.55, height: s.size * 1.7, background: s.color }} />)}
      {title && (
        <>
          {!reduced && <div className="df-cb-rays" />}
          <div className="df-cb-main">
            <img src={kind === 'finale' ? getBossArt('core') : getUiIcon(art ?? ICON[kind])} alt="" className={kind === 'finale' ? 'w-72' : 'h-32 w-32'} />
            <p className={kind === 'finale' ? 'df-cb-title df-cb-title--big' : 'df-cb-title'}>{title}</p>
            {subtitle && <p className="df-cb-sub">{subtitle}</p>}
          </div>
        </>
      )}
    </div>
  );
}
