// v1.05: boss fights that play differently. Each chapter boss brings in one new fight style, and from then on the
// regular bosses of the late rotation use it too:
//   layer 10  Shield Relays  shoot the orbiting relays to drop the shield, then hit the core
//   layer 20  Cipher Lock    clicks are weak; type a key code (or click the keys) for a big burst
//   layer 30  Purge Sweeps   keep the cursor out of the half of the arena that is about to be swept
//   layer 40  Mirror Nodes   repeat the order in which four nodes light up to open the boss
//   layer 50  The Architect  all four, one per quarter of its HP
// Signal (asc 45), Core Echo and the finale keep their own phase-shield fights. Modifiers still apply on top.
import { isChapterBossAscension } from "./story";
import type { BossKind } from "./bossVariants";

export type FightStyle = "classic" | "relays" | "cipher" | "purge" | "mirror" | "architect";
export type MechStyle = "relays" | "cipher" | "purge" | "mirror";

/** Style of the boss that ends chapter 1..5. */
export const CHAPTER_FIGHT_STYLES: readonly FightStyle[] = ["relays", "cipher", "purge", "mirror", "architect"];
/** The ascension (totalAscensions before the fight) whose chapter boss first shows a style. */
export const STYLE_INTRO_ASCENSION: Record<MechStyle, number> = { relays: 9, cipher: 19, purge: 29, mirror: 39 };
/** Late boss rotation (BossEncounter LATE_BOSSES, from asc 10): Black ICE, Null Warden, Hydra, Leviathan, Phantom, Tyrant. */
const LATE_ROTATION_STYLES: readonly FightStyle[] = ["cipher", "relays", "mirror", "purge", "classic", "classic"];
const LATE_FIRST_ASCENSION = 10;
export const ARCHITECT_PHASES: readonly MechStyle[] = ["relays", "cipher", "purge", "mirror"];

export const getFightStyle = (ascensionLevel: number, kind: BossKind | "finale"): FightStyle => {
  if (kind !== "normal") return "classic";
  if (isChapterBossAscension(ascensionLevel)) return CHAPTER_FIGHT_STYLES[Math.floor(ascensionLevel / 10)] ?? "classic";
  if (ascensionLevel < LATE_FIRST_ASCENSION) return "classic";
  const style = LATE_ROTATION_STYLES[(ascensionLevel - LATE_FIRST_ASCENSION) % LATE_ROTATION_STYLES.length];
  if (style === "classic" || style === "architect") return "classic";
  // A style only shows up in the rotation after its chapter boss has introduced it.
  return ascensionLevel > STYLE_INTRO_ASCENSION[style] ? style : "classic";
};

/** True for the chapter boss fight that teaches a style for the first time. */
export const isStyleIntroFight = (ascensionLevel: number, style: FightStyle): boolean =>
  style !== "classic" && style !== "architect" && STYLE_INTRO_ASCENSION[style] === ascensionLevel;

/** Architect: which lock is up at this HP fraction (1 = full). */
export const getArchitectPhase = (hpFraction: number): number =>
  hpFraction > 0.75 ? 0 : hpFraction > 0.5 ? 1 : hpFraction > 0.25 ? 2 : 3;

// Extra seconds on the timer, since part of each fight goes into the mechanic instead of damage.
export const STYLE_BONUS_SECONDS: Record<FightStyle, number> = { classic: 0, relays: 5, cipher: 5, purge: 3, mirror: 6, architect: 10 };
// Weak spots stay only where they don't fight the mechanic for the player's attention.
export const styleUsesWeakSpots = (style: MechStyle | null): boolean => style === null || style === "purge";
// The optional breach (key) sequence of the classic fight.
export const styleUsesBreach = (style: FightStyle): boolean => style === "classic";

// --- Shield Relays ---
export const RELAY_COUNT = 3;
export const RELAY_COUNT_LATE = 4; // in the rotation from asc 20 on
export const RELAY_SHIELDED_MULTIPLIER = 0.2;
export const RELAY_EXPOSED_MULTIPLIER = 1.6;
export const RELAY_EXPOSED_MS = 5000;
export const RELAY_ORBIT_RAD_PER_S = 0.7;

// --- Cipher Lock ---
export const CIPHER_KEYS = ["A", "S", "D", "F"] as const;
export type CipherKey = (typeof CIPHER_KEYS)[number];
export const CIPHER_CLICK_MULTIPLIER = 0.4;
export const CIPHER_BURST_CLICKS = 14; // burst = this many clicks of damage
export const CIPHER_LOCK_MS = 700;
export const getCipherLength = (ascensionLevel: number): number => (ascensionLevel >= 30 ? 5 : 4);

// --- Purge Sweeps ---
export type PurgeZone = "left" | "right" | "top" | "bottom";
export const PURGE_ZONES: readonly PurgeZone[] = ["left", "right", "top", "bottom"];
export const getPurgeTelegraphMs = (ascensionLevel: number): number => (ascensionLevel >= 40 ? 1150 : 1400);
export const PURGE_FLASH_MS = 350;
export const PURGE_GAP_MIN_MS = 900;
export const PURGE_GAP_RAND_MS = 800;
export const PURGE_TIME_PENALTY_S = 2;
export const PURGE_STUN_MS = 900;
export const isInPurgeZone = (zone: PurgeZone, xPercent: number, yPercent: number): boolean =>
  zone === "left" ? xPercent < 50 : zone === "right" ? xPercent >= 50 : zone === "top" ? yPercent < 50 : yPercent >= 50;

// --- Mirror Nodes ---
export const MIRROR_NODE_COUNT = 4;
export const MIRROR_START_LENGTH = 3;
export const MIRROR_MAX_LENGTH = 5;
export const MIRROR_STEP_MS = 620; // one node lit 450 ms, then 170 ms dark
export const MIRROR_LIT_MS = 450;
export const MIRROR_CLICK_MULTIPLIER = 0.5;
export const MIRROR_EXPOSED_MULTIPLIER = 2;
export const MIRROR_EXPOSED_MS = 5000;
export const MIRROR_WRONG_PAUSE_MS = 1000;

// --- Let the machines fight ---
// The machines finish the boss at about this share of the timer (no clicking, mechanics skipped).
export const AUTO_FIGHT_TIME_SHARE = 0.8;
export const AUTO_FIGHT_TICK_MS = 250;
export const AUTO_FIGHT_UNLOCK_ASCENSION = 10;
const AUTO_FIGHT_STORAGE_KEY = "datafall-boss-auto";
export const readAutoFight = (): boolean => { try { return localStorage.getItem(AUTO_FIGHT_STORAGE_KEY) === "1"; } catch { return false; } };
export const writeAutoFight = (on: boolean) => { try { localStorage.setItem(AUTO_FIGHT_STORAGE_KEY, on ? "1" : "0"); } catch { /* ignore */ } };
