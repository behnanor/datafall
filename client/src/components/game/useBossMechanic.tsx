// v1.05: the state, timing and on-screen parts of the boss fight styles (see lib/bossFights.ts).
// BossEncounter keeps HP, timer, clicks and rewards; this hook only says how much a normal click is worth right now,
// deals the mechanic's own bursts through dealDamage, and draws the relays, keys, sweep zones and nodes.
// State lives in a ref (bumped to re-render) so timers never act on stale values and updaters stay pure.
import { useCallback, useEffect, useReducer, useRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import type { Language } from "@/lib/i18n";
import { pick6 } from "@/lib/bossVariants";
import { FIGHT_TEXT } from "@/lib/bossFightText";
import {
  ARCHITECT_PHASES, CIPHER_BURST_CLICKS, CIPHER_CLICK_MULTIPLIER, CIPHER_KEYS, CIPHER_LOCK_MS, getArchitectPhase,
  getCipherLength, getPurgeTelegraphMs, isInPurgeZone, MIRROR_CLICK_MULTIPLIER, MIRROR_EXPOSED_MS, MIRROR_EXPOSED_MULTIPLIER,
  MIRROR_LIT_MS, MIRROR_MAX_LENGTH, MIRROR_NODE_COUNT, MIRROR_START_LENGTH, MIRROR_STEP_MS, MIRROR_WRONG_PAUSE_MS,
  PURGE_FLASH_MS, PURGE_GAP_MIN_MS, PURGE_GAP_RAND_MS, PURGE_STUN_MS, PURGE_TIME_PENALTY_S, PURGE_ZONES, RELAY_COUNT,
  RELAY_COUNT_LATE, RELAY_EXPOSED_MS, RELAY_EXPOSED_MULTIPLIER, RELAY_ORBIT_RAD_PER_S, RELAY_SHIELDED_MULTIPLIER,
  type CipherKey, type FightStyle, type MechStyle, type PurgeZone,
} from "@/lib/bossFights";

type Sound = 'boss_hit' | 'weakspot_hit' | 'crit' | 'checkpoint' | 'pickup' | 'click';

interface MechState {
  sub: MechStyle | null;
  startedAt: number;
  // relays
  relays: { id: number; alive: boolean; offset: number }[];
  exposedUntil: number;
  // cipher
  code: CipherKey[];
  codeProgress: number;
  codeId: number;
  lockUntil: number;
  burstUntil: number;
  // purge
  sweep: { zone: PurgeZone; firesAt: number; telegraphMs: number } | null;
  flash: { zone: PurgeZone; until: number; hit: boolean } | null;
  nextSweepAt: number;
  stunUntil: number;
  lastZone: PurgeZone | null;
  // mirror
  pattern: number[];
  patternLength: number;
  mirrorMode: "watch" | "input" | "exposed" | "wrong";
  modeStartedAt: number;
  inputIndex: number;
  pressedNode: number;
  pressedUntil: number;
}

const emptyState = (): MechState => ({
  sub: null, startedAt: 0,
  relays: [], exposedUntil: 0,
  code: [], codeProgress: 0, codeId: 0, lockUntil: 0, burstUntil: 0,
  sweep: null, flash: null, nextSweepAt: 0, stunUntil: 0, lastZone: null,
  pattern: [], patternLength: MIRROR_START_LENGTH, mirrorMode: "watch", modeStartedAt: 0, inputIndex: 0, pressedNode: -1, pressedUntil: 0,
});

// Node spots in the arena (percent), clear of the boss in the middle.
const MIRROR_NODES = [
  { x: 20, y: 22, color: "#22d3ee" },
  { x: 80, y: 22, color: "#e879f9" },
  { x: 80, y: 74, color: "#facc15" },
  { x: 20, y: 74, color: "#a3e635" },
] as const;
const RELAY_CENTER = { x: 50, y: 47 };
const RELAY_RADIUS = { x: 30, y: 33 };

export interface BossMechanicArgs {
  style: FightStyle;
  /** True while the battle runs (and the machines are not fighting). */
  active: boolean;
  ascensionLevel: number;
  hpFraction: number;
  damagePerClick: number;
  language: Language;
  /** Damage from a mechanic burst, at a spot in percent of the arena. */
  dealDamage: (amount: number, xPercent: number, yPercent: number) => void;
  /** Seconds taken off the timer. */
  takeTime: (seconds: number) => void;
  playSound?: (type: Sound) => void;
  /** Late rotation (not the chapter boss that introduces it): a little harder. */
  late: boolean;
}

export interface BossMechanic {
  /** The style in play right now (Architect: its current lock). null = classic fight. */
  current: MechStyle | null;
  /** Architect lock index 0..3, else -1. */
  architectPhase: number;
  /** Multiplier on a normal click right now (0 when stunned). */
  clickMultiplier: (now: number) => number;
  /** Latest pointer spot in percent of the arena (Purge needs it). */
  trackPointer: (xPercent: number, yPercent: number) => void;
  /** Drawn inside the arena. */
  overlay: (now: number) => ReactNode;
  /** One status line for the HUD box. */
  status: (now: number) => { text: string; tone: "warn" | "good" | "info" };
}

const fmt = (t: string, vars: Record<string, string | number>) => t.replace(/\{(\w)\}/g, (_, k) => String(vars[k] ?? ""));

export function useBossMechanic({ style, active, ascensionLevel, hpFraction, damagePerClick, language, dealDamage, takeTime, playSound, late }: BossMechanicArgs): BossMechanic {
  const s = useRef<MechState>(emptyState());
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const pointer = useRef({ x: 50, y: 50 });
  const live = useRef({ hpFraction, damagePerClick, dealDamage, takeTime, playSound, ascensionLevel, late });
  live.current = { hpFraction, damagePerClick, dealDamage, takeTime, playSound, ascensionLevel, late };
  const t6 = (entry: Parameters<typeof pick6>[1]) => pick6(language, entry);

  const newCode = (st: MechState) => {
    st.code = Array.from({ length: getCipherLength(live.current.ascensionLevel) }, () => CIPHER_KEYS[Math.floor(Math.random() * CIPHER_KEYS.length)]);
    st.codeProgress = 0;
    st.codeId += 1;
  };
  const newPattern = (st: MechState, now: number) => {
    const out: number[] = [];
    while (out.length < st.patternLength) {
      const n = Math.floor(Math.random() * MIRROR_NODE_COUNT);
      if (out[out.length - 1] !== n) out.push(n); // no node twice in a row: a repeat is hard to see
    }
    st.pattern = out;
    st.inputIndex = 0;
    st.mirrorMode = "watch";
    st.modeStartedAt = now + 500;
  };
  const startSub = (st: MechState, sub: MechStyle | null, now: number) => {
    st.sub = sub;
    st.exposedUntil = 0;
    st.sweep = null;
    st.flash = null;
    st.stunUntil = 0;
    if (sub === "relays") {
      const count = live.current.late && live.current.ascensionLevel >= 20 ? RELAY_COUNT_LATE : RELAY_COUNT;
      st.relays = Array.from({ length: count }, (_, i) => ({ id: now + i, alive: true, offset: (i / count) * Math.PI * 2 }));
    }
    if (sub === "cipher") { st.lockUntil = 0; newCode(st); }
    if (sub === "purge") st.nextSweepAt = now + 1200;
    if (sub === "mirror") { st.patternLength = MIRROR_START_LENGTH; newPattern(st, now); }
  };

  const subForNow = useCallback((): MechStyle | null => {
    if (style === "classic") return null;
    if (style === "architect") return ARCHITECT_PHASES[getArchitectPhase(live.current.hpFraction)];
    return style;
  }, [style]);

  // Start (or restart on retry) when the battle begins.
  useEffect(() => {
    if (!active) { s.current = emptyState(); return; }
    const now = Date.now();
    const st = emptyState();
    st.startedAt = now;
    startSub(st, subForNow(), now);
    s.current = st;
    bump();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, style]);

  // Timed changes: relays back, sweeps firing, mirror steps, Architect locks.
  useEffect(() => {
    if (!active || style === "classic") return;
    const id = setInterval(() => {
      const st = s.current;
      const now = Date.now();
      let changed = false;
      const want = subForNow();
      if (want !== st.sub) {
        startSub(st, want, now);
        live.current.playSound?.("checkpoint");
        changed = true;
      }
      if (st.sub === "relays" && st.exposedUntil && now >= st.exposedUntil) {
        startSub(st, "relays", now);
        changed = true;
      }
      if (st.sub === "purge") {
        if (!st.sweep && now >= st.nextSweepAt) {
          const options = PURGE_ZONES.filter(z => z !== st.lastZone);
          const zone = options[Math.floor(Math.random() * options.length)];
          const telegraphMs = getPurgeTelegraphMs(live.current.ascensionLevel);
          st.sweep = { zone, firesAt: now + telegraphMs, telegraphMs };
          st.lastZone = zone;
          changed = true;
        } else if (st.sweep && now >= st.sweep.firesAt) {
          const hit = isInPurgeZone(st.sweep.zone, pointer.current.x, pointer.current.y);
          st.flash = { zone: st.sweep.zone, until: now + PURGE_FLASH_MS, hit };
          if (hit) {
            st.stunUntil = now + PURGE_STUN_MS;
            live.current.takeTime(PURGE_TIME_PENALTY_S);
            live.current.playSound?.("crit");
          }
          st.sweep = null;
          st.nextSweepAt = now + PURGE_FLASH_MS + PURGE_GAP_MIN_MS + Math.random() * PURGE_GAP_RAND_MS;
          changed = true;
        }
        if (st.flash && now >= st.flash.until) { st.flash = null; changed = true; }
      }
      if (st.sub === "mirror") {
        if (st.mirrorMode === "watch" && now >= st.modeStartedAt + st.pattern.length * MIRROR_STEP_MS) {
          st.mirrorMode = "input";
          st.modeStartedAt = now;
          changed = true;
        } else if (st.mirrorMode === "exposed" && now >= st.modeStartedAt + MIRROR_EXPOSED_MS) {
          newPattern(st, now);
          changed = true;
        } else if (st.mirrorMode === "wrong" && now >= st.modeStartedAt + MIRROR_WRONG_PAUSE_MS) {
          newPattern(st, now);
          changed = true;
        }
      }
      if (changed) bump();
    }, 80);
    return () => clearInterval(id);
  }, [active, style, subForNow]);

  // --- inputs ---
  const shootRelay = (id: number) => {
    const st = s.current;
    if (st.sub !== "relays" || st.exposedUntil) return;
    const relay = st.relays.find(r => r.id === id);
    if (!relay || !relay.alive) return;
    relay.alive = false;
    live.current.playSound?.("weakspot_hit");
    if (st.relays.every(r => !r.alive)) {
      st.exposedUntil = Date.now() + RELAY_EXPOSED_MS;
      live.current.playSound?.("checkpoint");
    }
    bump();
  };

  const pressKey = useCallback((key: CipherKey) => {
    const st = s.current;
    const now = Date.now();
    if (st.sub !== "cipher" || now < st.lockUntil) return;
    if (st.code[st.codeProgress] === key) {
      st.codeProgress += 1;
      live.current.playSound?.("click");
      if (st.codeProgress >= st.code.length) {
        live.current.dealDamage(live.current.damagePerClick * CIPHER_BURST_CLICKS, 50, 45);
        live.current.playSound?.("weakspot_hit");
        st.burstUntil = now + 700;
        newCode(st);
      }
    } else {
      st.lockUntil = now + CIPHER_LOCK_MS;
      newCode(st);
    }
    bump();
  }, []);

  useEffect(() => {
    if (!active || style === "classic") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (s.current.sub !== "cipher") return;
      const key = event.key.toUpperCase() as CipherKey;
      if (!CIPHER_KEYS.includes(key) || event.repeat) return;
      event.preventDefault();
      pressKey(key);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, style, pressKey]);

  const pressNode = (index: number) => {
    const st = s.current;
    const now = Date.now();
    if (st.sub !== "mirror" || st.mirrorMode !== "input") return;
    st.pressedNode = index;
    st.pressedUntil = now + 220;
    if (st.pattern[st.inputIndex] === index) {
      st.inputIndex += 1;
      live.current.playSound?.("click");
      if (st.inputIndex >= st.pattern.length) {
        st.mirrorMode = "exposed";
        st.modeStartedAt = now;
        st.patternLength = Math.min(MIRROR_MAX_LENGTH, st.patternLength + 1);
        live.current.playSound?.("checkpoint");
      }
    } else {
      st.mirrorMode = "wrong";
      st.modeStartedAt = now;
      live.current.playSound?.("crit");
    }
    bump();
  };

  const clickMultiplier = (now: number): number => {
    const st = s.current;
    if (!active) return 1;
    switch (st.sub) {
      case "relays": return st.exposedUntil > now ? RELAY_EXPOSED_MULTIPLIER : RELAY_SHIELDED_MULTIPLIER;
      case "cipher": return CIPHER_CLICK_MULTIPLIER;
      case "purge": return now < st.stunUntil ? 0 : 1;
      case "mirror": return st.mirrorMode === "exposed" ? MIRROR_EXPOSED_MULTIPLIER : MIRROR_CLICK_MULTIPLIER;
      default: return 1;
    }
  };

  const status = (now: number): { text: string; tone: "warn" | "good" | "info" } => {
    const st = s.current;
    switch (st.sub) {
      case "relays": {
        if (st.exposedUntil > now) return { text: fmt(t6(FIGHT_TEXT.shieldDown), { s: ((st.exposedUntil - now) / 1000).toFixed(1), x: RELAY_EXPOSED_MULTIPLIER }), tone: "good" };
        return { text: fmt(t6(FIGHT_TEXT.shieldUp), { n: st.relays.filter(r => r.alive).length }), tone: "warn" };
      }
      case "cipher":
        if (now < st.lockUntil) return { text: t6(FIGHT_TEXT.cipherLocked), tone: "warn" };
        if (now < st.burstUntil) return { text: t6(FIGHT_TEXT.cipherBurst), tone: "good" };
        return { text: fmt(t6(FIGHT_TEXT.cipherReady), { x: CIPHER_BURST_CLICKS }), tone: "info" };
      case "purge":
        if (now < st.stunUntil) return { text: fmt(t6(FIGHT_TEXT.purgeHit), { s: PURGE_TIME_PENALTY_S }), tone: "warn" };
        if (st.sweep) return { text: t6(FIGHT_TEXT.purgeWarn), tone: "warn" };
        return { text: t6(FIGHT_TEXT.purgeSafe), tone: "info" };
      case "mirror":
        if (st.mirrorMode === "watch") return { text: t6(FIGHT_TEXT.mirrorWatch), tone: "info" };
        if (st.mirrorMode === "input") return { text: fmt(t6(FIGHT_TEXT.mirrorInput), { n: st.pattern.length - st.inputIndex }), tone: "info" };
        if (st.mirrorMode === "wrong") return { text: t6(FIGHT_TEXT.mirrorWrong), tone: "warn" };
        return { text: fmt(t6(FIGHT_TEXT.mirrorOpen), { s: Math.max(0, (st.modeStartedAt + MIRROR_EXPOSED_MS - now) / 1000).toFixed(1), x: MIRROR_EXPOSED_MULTIPLIER }), tone: "good" };
      default:
        return { text: "", tone: "info" };
    }
  };

  const stop = (e: React.PointerEvent) => { e.preventDefault(); e.stopPropagation(); };

  const overlay = (now: number): ReactNode => {
    const st = s.current;
    if (!active || !st.sub) return null;
    if (st.sub === "relays") {
      const exposed = st.exposedUntil > now;
      const angleBase = ((now - st.startedAt) / 1000) * RELAY_ORBIT_RAD_PER_S;
      return (
        <>
          <div
            className="pointer-events-none absolute rounded-full"
            style={{
              left: `${RELAY_CENTER.x}%`, top: `${RELAY_CENTER.y}%`, width: 300, height: 300, transform: 'translate(-50%, -50%)',
              border: exposed ? '2px dashed rgba(52,211,153,0.35)' : '4px solid rgba(56,189,248,0.75)',
              boxShadow: exposed ? 'none' : '0 0 40px rgba(56,189,248,0.55), inset 0 0 50px rgba(56,189,248,0.35)',
              background: exposed ? 'transparent' : 'radial-gradient(circle, rgba(56,189,248,0.10) 0%, rgba(56,189,248,0.22) 70%, transparent 72%)',
              transition: 'all 200ms',
            }}
            data-testid="relay-shield"
            data-exposed={exposed ? "1" : "0"}
          />
          {!exposed && st.relays.map(relay => {
            if (!relay.alive) return null;
            const a = angleBase + relay.offset;
            const x = RELAY_CENTER.x + Math.cos(a) * RELAY_RADIUS.x;
            const y = RELAY_CENTER.y + Math.sin(a) * RELAY_RADIUS.y;
            return (
              <button
                key={relay.id}
                type="button"
                aria-label={t6(FIGHT_TEXT.relay)}
                data-testid="boss-relay"
                className="absolute flex h-16 w-16 items-center justify-center rounded-full border-0 bg-transparent p-0"
                style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
                onPointerDown={(e) => { stop(e); shootRelay(relay.id); }}
              >
                <span className="block h-10 w-10 rotate-45 rounded-md border-2 border-sky-200" style={{ background: 'radial-gradient(circle, #e0f2fe 0%, #38bdf8 55%, #0369a1 100%)', boxShadow: '0 0 18px #38bdf8' }} />
              </button>
            );
          })}
        </>
      );
    }
    if (st.sub === "cipher") {
      const locked = now < st.lockUntil;
      return (
        <div className="absolute bottom-12 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2" data-testid="cipher-panel">
          <div className="flex gap-2">
            {st.code.map((key, i) => (
              <span
                key={`${st.codeId}-${i}`}
                className={`h-11 w-11 rounded-md border-2 text-center font-mono text-xl font-bold leading-10 ${locked ? 'border-rose-400 bg-rose-950/60 text-rose-200' : i < st.codeProgress ? 'border-emerald-300 bg-emerald-500/30 text-emerald-100' : i === st.codeProgress ? 'border-fuchsia-300 bg-fuchsia-500/25 text-white' : 'border-slate-500 bg-slate-900/80 text-slate-300'}`}
                data-testid="cipher-code-key"
              >
                {key}
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            {CIPHER_KEYS.map(key => (
              <button
                key={key}
                type="button"
                data-testid={`cipher-key-${key}`}
                className="h-10 w-14 rounded-md border border-cyan-400/60 bg-slate-900/90 font-mono text-base font-bold text-cyan-100 hover:bg-cyan-900/60 active:scale-95"
                onPointerDown={(e) => { stop(e); pressKey(key); }}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      );
    }
    if (st.sub === "purge") {
      const zoneStyle = (zone: PurgeZone): React.CSSProperties =>
        zone === "left" ? { left: 0, top: 0, width: '50%', height: '100%' }
          : zone === "right" ? { left: '50%', top: 0, width: '50%', height: '100%' }
            : zone === "top" ? { left: 0, top: 0, width: '100%', height: '50%' }
              : { left: 0, top: '50%', width: '100%', height: '50%' };
      const stunned = now < st.stunUntil;
      return (
        <>
          {st.sweep && (
            <motion.div
              key={`sweep-${st.sweep.firesAt}`}
              className="pointer-events-none absolute"
              style={{ ...zoneStyle(st.sweep.zone), background: 'repeating-linear-gradient(45deg, rgba(239,68,68,0.28) 0 14px, rgba(239,68,68,0.12) 14px 28px)', border: '2px solid rgba(248,113,113,0.8)' }}
              animate={{ opacity: [0.45, 1, 0.45] }}
              transition={{ duration: 0.4, repeat: Infinity }}
              data-testid="purge-zone"
              data-zone={st.sweep.zone}
            >
              <div className="absolute left-0 top-0 h-1 bg-red-400" style={{ width: `${Math.max(0, Math.min(100, (1 - (st.sweep.firesAt - now) / st.sweep.telegraphMs) * 100))}%` }} />
            </motion.div>
          )}
          {st.flash && (
            <div className="pointer-events-none absolute" style={{ ...zoneStyle(st.flash.zone), background: st.flash.hit ? 'rgba(248,113,113,0.6)' : 'rgba(248,250,252,0.35)' }} />
          )}
          {stunned && (
            <div className="pointer-events-none absolute inset-x-0 top-1/3 text-center font-display text-3xl font-black tracking-widest text-red-300 drop-shadow-lg">
              {t6(FIGHT_TEXT.stunned)}
            </div>
          )}
        </>
      );
    }
    // mirror
    const watchStep = st.mirrorMode === "watch" ? Math.floor((now - st.modeStartedAt) / MIRROR_STEP_MS) : -1;
    const watchLit = watchStep >= 0 && watchStep < st.pattern.length && (now - st.modeStartedAt) % MIRROR_STEP_MS < MIRROR_LIT_MS ? st.pattern[watchStep] : -1;
    return (
      <>
        {MIRROR_NODES.map((node, i) => {
          const lit = watchLit === i || (st.pressedNode === i && now < st.pressedUntil);
          const wrong = st.mirrorMode === "wrong";
          return (
            <button
              key={i}
              type="button"
              data-testid={`mirror-node-${i}`}
              data-lit={lit ? "1" : "0"}
              className="absolute flex h-20 w-20 items-center justify-center rounded-full border-0 bg-transparent p-0"
              style={{ left: `${node.x}%`, top: `${node.y}%`, transform: 'translate(-50%, -50%)', cursor: st.mirrorMode === "input" ? 'pointer' : 'default' }}
              onPointerDown={(e) => { stop(e); pressNode(i); }}
            >
              <span
                className="block h-14 w-14 rounded-full border-4 transition-all duration-100"
                style={{
                  borderColor: wrong ? '#f87171' : node.color,
                  background: lit ? node.color : `${node.color}22`,
                  boxShadow: lit ? `0 0 34px ${node.color}, 0 0 10px #fff` : `0 0 8px ${node.color}55`,
                  transform: lit ? 'scale(1.18)' : 'scale(1)',
                  opacity: st.mirrorMode === "exposed" ? 0.35 : 1,
                }}
              />
            </button>
          );
        })}
        {st.mirrorMode === "exposed" && (
          <div className="pointer-events-none absolute rounded-full" style={{ left: '50%', top: '47%', width: 280, height: 280, transform: 'translate(-50%, -50%)', boxShadow: '0 0 60px rgba(250,204,21,0.55)', border: '3px solid rgba(250,204,21,0.7)' }} />
        )}
      </>
    );
  };

  return {
    current: style === "classic" ? null : style === "architect" ? ARCHITECT_PHASES[getArchitectPhase(hpFraction)] : style,
    architectPhase: style === "architect" ? getArchitectPhase(hpFraction) : -1,
    clickMultiplier,
    trackPointer: (x, y) => { pointer.current = { x, y }; },
    overlay,
    status,
  };
}
