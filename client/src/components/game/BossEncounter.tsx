import { shakeElement } from '@/lib/juice';
import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Shield, Zap, Skull, Trophy, AlertTriangle, Target, Keyboard } from "lucide-react";
import { localizeInlineText, localizeText, useI18n, type LocalizedText } from "@/lib/i18n";
import { LAYER_COUNT, STORY_FLOW_ENABLED, getChapter, getChapterBossText, getLayerName, isChapterBossAscension } from "@/lib/story";
import { BOSS_DEFEAT_NOTE, BOSS_DEFEAT_SHORT, BOSS_LAYER_LINE, BOSS_VICTORY_NEXT, BOSS_VICTORY_NEXT_CORE, BOSS_VICTORY_TITLE, CHAPTER_BOSS_INTROS, CHAPTER_BOSS_TAG } from "@/lib/chapterText";
import { BREACH_CLAIM_BUTTON } from "@/lib/storyText";
import { AriaLine } from "./AriaLine";
import { BOSS_MODIFIERS, getEchoTierLabel, PHASING_CYCLE_MS, PHASING_OFF_MS, pick6, type BossVariant, type BossModifierId, BOSS_DEFEAT_PRESTIGE_SHARE, BOSS_RETRIES_PER_FIGHT, BOSS_ASSIST_TIME_MULTIPLIER, BOSS_ASSIST_HP_MULTIPLIER, readBossAssist, writeBossAssist, getBossPowerMultiplier } from "@/lib/bossVariants";
import { getBossArt, getUiIcon } from '@/lib/uiArt';
import { AUTO_FIGHT_TICK_MS, AUTO_FIGHT_TIME_SHARE, AUTO_FIGHT_UNLOCK_ASCENSION, CIPHER_CLICK_MULTIPLIER, CIPHER_BURST_CLICKS, getFightStyle, isStyleIntroFight, MIRROR_EXPOSED_MULTIPLIER, PURGE_TIME_PENALTY_S, readAutoFight, RELAY_EXPOSED_MULTIPLIER, STYLE_BONUS_SECONDS, styleUsesBreach, styleUsesWeakSpots, writeAutoFight } from '@/lib/bossFights';
import { FIGHT_STYLE_TEXT, FIGHT_TEXT } from '@/lib/bossFightText';
import { useBossMechanic } from './useBossMechanic';

interface BossEncounterProps {
  isOpen: boolean;
  onClose: () => void;
  // v1.05: the base prestige frozen when the result screen opened, so the claim pays what the screen shows.
  onVictory: (frozenPrestigeGain?: number) => void;
  onDefeat: (frozenPrestigeGain?: number) => void;
  prestigeGain: number;
  ascensionLevel: number;
  dataPerClick: number;
  isMainScreen?: boolean;
  // Finale (ascension 50): the one-time "Breach the Core" boss.
  isFinale?: boolean;
  // Player crit chance (0..1); crits matter in the finale.
  critChance?: number;
  // Pity: each failed finale attempt weakens the Core (0..0.5 = HP reduction).
  finaleWeaken?: number;
  // v1.03: modifiers / Core Signal (asc 45) / Core Echo (Endless, every 10 depths).
  variant?: BossVariant;
  // v1.04: permanent click power in % (prestige Eternal Strike + Paragon click modules); part of it becomes boss damage.
  permanentClickPercent?: number;
  // v1.04 endgame: extra damage and timer seconds from Paragon III (and Abyss Boons), for every boss kind.
  bossDamageMultiplier?: number;
  bonusTimeSeconds?: number;
  // v1.04: Core Echo prestige multiplier (grows with depth and Echo Hunter boons).
  echoPrestigeMultiplier?: number;
  // v1.04: other victory-only prestige multipliers (Crown Harvest boons), so the shown reward matches the real one.
  victoryPrestigeMultiplier?: number;
  playSound?: (type: 'click' | 'buy_fab' | 'buy_black' | 'sell' | 'crit' | 'checkpoint' | 'achievement' | 'pickup' | 'boss_hit' | 'weakspot_hit') => void;
}

const FINAL_BOSS = { name: { en: "THE CORE", tr: "ÇEKİRDEK", "pt-BR": "O NÚCLEO", es: "EL NÚCLEO", ru: "ЯДРО", "zh-CN": "核心" }, baseClicks: 55, bossMultiplier: 1.5, timeLimit: 50, color: "#f97316" };
const SIGNAL_BOSS = { name: { en: "CORE SIGNAL", tr: "ÇEKİRDEK SİNYALİ", "pt-BR": "SINAL DO NÚCLEO", es: "SEÑAL DEL NÚCLEO", ru: "СИГНАЛ ЯДРА", "zh-CN": "核心信号" }, baseClicks: 42, bossMultiplier: 1.0, timeLimit: 35, color: "#22d3ee" };
const ECHO_BOSS = { name: { en: "CORE ECHO", tr: "ÇEKİRDEK YANKISI", "pt-BR": "ECO DO NÚCLEO", es: "ECO DEL NÚCLEO", ru: "ЭХО ЯДРА", "zh-CN": "核心回响" }, baseClicks: 55, bossMultiplier: 1.5, timeLimit: 50, color: "#a855f7" };
const SIGNAL_PHASE_SHIELDS = [0, 0.2, 0.35] as const;
const ARMORED_SHIELD = 0.3;
const EVASIVE_WEAK_SPOT_LIFETIME_MS = 1800;
const REGEN_PER_SECOND = 0.015;
// Finale: three phases by remaining HP. Shields cut normal hits; weak spots and crits pierce them.
const FINALE_PHASE_SHIELDS = [0, 0.3, 0.5] as const;
const FINALE_CRIT_MULTIPLIER = 2.5;
// Finale weak spots are rarer but hit harder (fewer all-or-nothing outcomes).
const FINALE_WEAK_SPOT_MULTIPLIER = 5;
const FINALE_WEAK_SPOT_INTERVAL_MS = 3500;
const getFinalePhaseIndex = (health: number, max: number): number => {
  const fraction = max > 0 ? health / max : 1;
  return fraction > 2 / 3 ? 0 : fraction > 1 / 3 ? 1 : 2;
};

// Easier boss levels - more time, lower multipliers
const BOSS_LEVELS = [
  { name: { en: "Firewall v1.0", tr: "Güvenlik Duvarı v1.0", "pt-BR": "Firewall v1.0", es: "Firewall v1.0", ru: "Файрвол v1.0", "zh-CN": "防火墙 v1.0" }, baseClicks: 15, bossMultiplier: 1.0, timeLimit: 20, color: "#3b82f6" },
  { name: { en: "Firewall v2.0", tr: "Güvenlik Duvarı v2.0", "pt-BR": "Firewall v2.0", es: "Firewall v2.0", ru: "Файрвол v2.0", "zh-CN": "防火墙 v2.0" }, baseClicks: 18, bossMultiplier: 1.0, timeLimit: 20, color: "#8b5cf6" },
  { name: { en: "Firewall v3.0", tr: "Güvenlik Duvarı v3.0", "pt-BR": "Firewall v3.0", es: "Firewall v3.0", ru: "Файрвол v3.0", "zh-CN": "防火墙 v3.0" }, baseClicks: 20, bossMultiplier: 1.0, timeLimit: 18, color: "#a855f7" },
  { name: { en: "Quantum Barrier", tr: "Kuantum Bariyeri", "pt-BR": "Barreira Quântica", es: "Barrera Cuántica", ru: "Квантовый барьер", "zh-CN": "量子屏障" }, baseClicks: 22, bossMultiplier: 1.0, timeLimit: 18, color: "#d946ef" },
  { name: { en: "Neural Firewall", tr: "Nor Güvenlik Duvarı", "pt-BR": "Firewall Neural", es: "Firewall Neural", ru: "Нейро-файрвол", "zh-CN": "神经防火墙" }, baseClicks: 25, bossMultiplier: 1.0, timeLimit: 16, color: "#ec4899" },
  { name: { en: "AI Guardian", tr: "YZ Muhafızı", "pt-BR": "Guardiao IA", es: "Guardian IA", ru: "Страж ИИ", "zh-CN": "AI 守卫者" }, baseClicks: 28, bossMultiplier: 1.0, timeLimit: 16, color: "#f43f5e" },
  { name: { en: "Omega Protocol", tr: "Omega Protokolü", "pt-BR": "Protocolo Omega", es: "Protocolo Omega", ru: "Протокол Омега", "zh-CN": "欧米伽协议" }, baseClicks: 30, bossMultiplier: 1.0, timeLimit: 15, color: "#ef4444" },
  { name: { en: "Core Sentinel", tr: "Çekirdek Nöbetçisi", "pt-BR": "Sentinela do Núcleo", es: "Centinela del Núcleo", ru: "Страж ядра", "zh-CN": "核心哨兵" }, baseClicks: 32, bossMultiplier: 1.0, timeLimit: 15, color: "#dc2626" },
  { name: { en: "System Overlord", tr: "Sistem Hükümdarı", "pt-BR": "Soberano do Sistema", es: "Soberano del Sistema", ru: "Повелитель системы", "zh-CN": "系统霸主" }, baseClicks: 35, bossMultiplier: 1.0, timeLimit: 14, color: "#b91c1c" },
  // v1.05 new flow: the 10th fight ends chapter 1 and takes the chapter boss name from story.ts (see getRegularBoss).
  // The Architect is the last enemy and only appears at layer 50.
  { name: { en: "Edge Warden", tr: "Kenar Bekçisi", "pt-BR": "Guardião da Borda", es: "Guardián del Borde", ru: "Страж периметра", "zh-CN": "边缘守卫" }, baseClicks: 38, bossMultiplier: 1.0, timeLimit: 14, color: "#991b1b" },
];
// v1.04: from ascension 11 on, the boss rotates through six designs instead of "The Architect" every time
// (asc 10 to 49). Same difficulty for all six; modifiers still add the twist. One extra second vs the Architect.
type BossShape = "hexagon" | "diamond" | "octagon" | "triangle" | "star" | "square";
const LATE_BOSS_FIRST_INDEX = 10;
const LATE_BOSSES: Array<{ name: LocalizedText; baseClicks: number; bossMultiplier: number; timeLimit: number; color: string; shape: BossShape }> = [
  { name: { en: "Black ICE", tr: "Kara ICE", "pt-BR": "ICE Negro", es: "ICE Negro", ru: "Чёрный ЛЁД", "zh-CN": "黑冰" }, baseClicks: 38, bossMultiplier: 1.0, timeLimit: 15, color: "#38bdf8", shape: "diamond" },
  { name: { en: "Null Warden", tr: "Boşluk Gardiyanı", "pt-BR": "Guardião Nulo", es: "Guardián Nulo", ru: "Нулевой страж", "zh-CN": "虚空典狱长" }, baseClicks: 38, bossMultiplier: 1.0, timeLimit: 15, color: "#a3e635", shape: "octagon" },
  { name: { en: "Hydra Daemon", tr: "Hidra Daemonu", "pt-BR": "Daemon Hidra", es: "Daemon Hidra", ru: "Демон-Гидра", "zh-CN": "九头蛇守护进程" }, baseClicks: 38, bossMultiplier: 1.0, timeLimit: 15, color: "#10b981", shape: "triangle" },
  { name: { en: "Zero-Day Leviathan", tr: "Sıfırıncı Gün Leviatanı", "pt-BR": "Leviatã Dia Zero", es: "Leviatán de Día Cero", ru: "Левиафан нулевого дня", "zh-CN": "零日利维坦" }, baseClicks: 38, bossMultiplier: 1.0, timeLimit: 15, color: "#6366f1", shape: "star" },
  { name: { en: "Kernel Phantom", tr: "Kernel Hayaleti", "pt-BR": "Fantasma do Kernel", es: "Fantasma del Kernel", ru: "Призрак ядра ОС", "zh-CN": "内核幽灵" }, baseClicks: 38, bossMultiplier: 1.0, timeLimit: 15, color: "#e879f9", shape: "square" },
  { name: { en: "Root Tyrant", tr: "Kök Tiranı", "pt-BR": "Tirano Raiz", es: "Tirano Raíz", ru: "Корневой тиран", "zh-CN": "根权暴君" }, baseClicks: 38, bossMultiplier: 1.0, timeLimit: 15, color: "#991b1b", shape: "hexagon" },
];
const chapterBossCache = new Map<number, (typeof LATE_BOSSES)[number] | (typeof BOSS_LEVELS)[number]>();
const getRegularBoss = (ascensionLevel: number) => {
  const boss = ascensionLevel >= LATE_BOSS_FIRST_INDEX
    ? LATE_BOSSES[(ascensionLevel - LATE_BOSS_FIRST_INDEX) % LATE_BOSSES.length]
    : BOSS_LEVELS[Math.min(Math.max(0, ascensionLevel), BOSS_LEVELS.length - 1)];
  // v1.05 new flow: the fight that breaks layer 10, 20, 30, 40 or 50 is announced as that chapter's boss
  // (layer 50: The Architect). Only the name changes; stats, look and modifiers stay as they are.
  if (!isChapterBossAscension(ascensionLevel)) return boss;
  // Cached: the encounter resets itself when currentBoss changes identity, so a fresh object on every render
  // sent a chapter boss fight back to its intro screen right after INITIATE HACK.
  const cached = chapterBossCache.get(ascensionLevel);
  if (cached) return cached;
  const [en, tr, pt, es, ru, zh] = getChapterBossText(ascensionLevel);
  const named = { ...boss, name: { en, tr, "pt-BR": pt, es, ru, "zh-CN": zh } };
  chapterBossCache.set(ascensionLevel, named);
  return named;
};
const WEAK_SPOT_MULTIPLIER = 10 / 3; // One-third of previous 10x weak-spot bonus
const WEAK_SPOT_LIFETIME_MS = 3000;
const OVERCLOCK_MULTIPLIER = 1.35;
const BREACH_KEYS = ['A', 'S', 'D', 'F'] as const;
const BREACH_FEEDBACK_DURATION_MS = 900;
const OVERCLOCK_DURATION_MS = 6000;
const TIME_BONUS_ON_BREACH = 2;
const WEAK_SPOT_BONUS_ON_BREACH = 2;
const MAX_BATTLE_TIME_BUFFER = 8;

interface WeakSpot {
  id: number;
  xPercent: number; // Position as percentage (0-100)
  yPercent: number;
  size: number;
  createdAt: number; // Timestamp for expiration
}

interface BreachSequence {
  id: number;
  sequence: ReadonlyArray<(typeof BREACH_KEYS)[number]>;
  progress: number;
}

export function BossEncounter({ isOpen, onClose, onVictory, onDefeat, prestigeGain, ascensionLevel, dataPerClick, isMainScreen = false, playSound, isFinale = false, critChance = 0.05, finaleWeaken = 0, variant, permanentClickPercent = 0, bossDamageMultiplier = 1, bonusTimeSeconds = 0, echoPrestigeMultiplier = 1.5, victoryPrestigeMultiplier = 1 }: BossEncounterProps) {
  const kind = isFinale ? "finale" : variant?.kind ?? "normal";
  const modList: BossModifierId[] = isFinale ? [] : variant?.modifiers ?? [];
  const mods = new Set<BossModifierId>(modList);
  const phaseShields: readonly number[] | null = kind === "finale" || kind === "echo" ? FINALE_PHASE_SHIELDS : kind === "signal" ? SIGNAL_PHASE_SHIELDS : null;
  const flatShield = mods.has("armored") ? ARMORED_SHIELD : 0;
  const usesShields = !!phaseShields || flatShield > 0;
  const weakSpotLifetimeMs = mods.has("evasive") ? EVASIVE_WEAK_SPOT_LIFETIME_MS : WEAK_SPOT_LIFETIME_MS;
  const weakSpotMultiplier = kind === "finale" || kind === "echo" ? FINALE_WEAK_SPOT_MULTIPLIER : WEAK_SPOT_MULTIPLIER;
  const { language } = useI18n();
  const l = (en: string, tr: string, pt: string, es?: string, ru?: string) => localizeInlineText(language, en, tr, pt, es, ru);
  const [phase, setPhase] = useState<'intro' | 'battle' | 'victory' | 'defeat'>('intro');
  // v1.05: crypto keeps flowing behind the boss screen, so the live prestige gain keeps rising.
  // Freeze it when the fight ends: the result screen shows one number and the claim pays exactly that.
  const [frozenPrestigeGain, setFrozenPrestigeGain] = useState<number | null>(null);
  const livePrestigeGainRef = useRef(prestigeGain);
  livePrestigeGainRef.current = prestigeGain;
  useEffect(() => {
    if (phase === 'victory' || phase === 'defeat') {
      setFrozenPrestigeGain(prev => prev ?? livePrestigeGainRef.current);
    } else {
      setFrozenPrestigeGain(null);
    }
  }, [phase]);
  const [bossHealth, setBossHealth] = useState(100);
  const [maxHealth, setMaxHealth] = useState(100);
  const [timeLeft, setTimeLeft] = useState(20);
  const [clicks, setClicks] = useState(0);
  const [damageFlash, setDamageFlash] = useState(false);
  const [hitEffects, setHitEffects] = useState<{ id: number; x: number; y: number; isWeakSpot: boolean; isOverclocked: boolean; label?: string }[]>([]);
  const [damagePerClick, setDamagePerClick] = useState(1);
  const [weakSpots, setWeakSpots] = useState<WeakSpot[]>([]);
  const [battleNow, setBattleNow] = useState(Date.now());
  const [breachSequence, setBreachSequence] = useState<BreachSequence | null>(null);
  const [breachFeedback, setBreachFeedback] = useState<'success' | 'fail' | null>(null);
  const [overclockUntil, setOverclockUntil] = useState(0);
  const hitIdRef = useRef(0);
  const weakSpotIdRef = useRef(0);
  const breachSequenceIdRef = useRef(0);
  const battleAreaRef = useRef<HTMLDivElement>(null);
  const encounterContentRef = useRef<HTMLDivElement>(null);
  const weakSpotsRef = useRef<WeakSpot[]>([]);
  const breachFeedbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const damageFlashTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const queuedWeakSpotTimeoutsRef = useRef<NodeJS.Timeout[]>([]);
  const battleStartedAtRef = useRef(0);
  const isPhasedAt = (time: number) =>
    mods.has("phasing") && (time - battleStartedAtRef.current) % PHASING_CYCLE_MS >= PHASING_CYCLE_MS - PHASING_OFF_MS;
  const bossPhased = phase === 'battle' && isPhasedAt(battleNow);
  
  const currentBoss = kind === "finale" ? FINAL_BOSS : kind === "signal" ? SIGNAL_BOSS : kind === "echo" ? ECHO_BOSS : getRegularBoss(ascensionLevel);
  const bossArt = getBossArt(kind === 'finale' ? 'core' : kind === 'signal' || kind === 'echo' ? kind : { shape: ("shape" in currentBoss ? currentBoss.shape : "hexagon"), color: currentBoss.color });
  // v1.04 fairness: Assist mode and the permanent-power damage share apply to regular bosses (and power also to the
  // asc-45 Signal). The finale keeps its own pity system and Endless echoes stay as they are.
  const assistAllowed = kind === "normal";
  const [assistOn, setAssistOn] = useState<boolean>(() => readBossAssist());
  const assistActive = assistAllowed && assistOn;
  const powerMultiplier = (kind === "normal" || kind === "signal" ? getBossPowerMultiplier(permanentClickPercent) : 1) * Math.max(1, bossDamageMultiplier);
  const [retriesLeft, setRetriesLeft] = useState(BOSS_RETRIES_PER_FIGHT);
  const toggleAssist = () => setAssistOn(prev => { writeBossAssist(!prev); return !prev; });
  // v1.05: every chapter boss brings a new fight style (lib/bossFights.ts); "let the machines fight" skips the clicking.
  const fightStyle = getFightStyle(ascensionLevel, kind);
  // Chapter bosses (layers 10-50) are the set pieces that bring in each fight style: always fought by hand.
  const chapterBossFight = kind === "normal" && isChapterBossAscension(ascensionLevel);
  const autoAllowed = kind === "normal" && ascensionLevel >= AUTO_FIGHT_UNLOCK_ASCENSION && !chapterBossFight;
  const [autoOn, setAutoOn] = useState<boolean>(() => readAutoFight());
  const autoActive = autoAllowed && autoOn;
  const toggleAuto = () => setAutoOn(prev => { writeAutoFight(!prev); return !prev; });
  const styleSeconds = autoActive ? 0 : STYLE_BONUS_SECONDS[fightStyle];
  const timeLimit = Math.round(currentBoss.timeLimit * (mods.has("swift") ? 0.8 : 1) * (assistActive ? BOSS_ASSIST_TIME_MULTIPLIER : 1)) + Math.max(0, Math.floor(bonusTimeSeconds)) + styleSeconds;
  const echoTier = kind === "echo" ? Math.max(1, Math.floor((variant?.depth ?? 10) / 10)) : 0;
  // v1.04: deeper Core Echoes carry a tier number (CORE ECHO II, III, ...).
  // v1.05 new flow: regular fights are told as breaking a layer; the fight that ends a chapter gets a tag and an
  // ARIA intro. Signal, Echo and the finale keep their own text.
  const storyFight = STORY_FLOW_ENABLED && !isFinale && kind === "normal" && ascensionLevel < LAYER_COUNT;
  const storyLayer = ascensionLevel + 1;
  const chapterBossNumber = storyFight && isChapterBossAscension(ascensionLevel) ? getChapter(ascensionLevel).number : null;
  const storyLayerLine = storyFight ? pick6(language, BOSS_LAYER_LINE).replace("{layer}", String(storyLayer)).replace("{name}", getLayerName(storyLayer, language)) : "";
  const storyNextLine = !storyFight ? "" : storyLayer >= LAYER_COUNT
    ? pick6(language, BOSS_VICTORY_NEXT_CORE)
    : pick6(language, BOSS_VICTORY_NEXT).replace("{next}", String(storyLayer + 1)).replace("{name}", getLayerName(storyLayer + 1, language));
  const currentBossName = kind === "echo" && echoTier > 1 ? `${localizeText(currentBoss.name, language)} ${getEchoTierLabel(variant?.depth ?? 10)}` : localizeText(currentBoss.name, language);
  
  // Balanced difficulty scaling:
  // - logarithmic growth keeps late-game from exploding
  // - small linear term ensures every ascension still feels harder
  // - hard cap prevents impossible HP walls
  const calculateBossHealth = useCallback(() => {
    // Formula: min(4.0, 1 + 0.25*log2(asc+1) + 0.015*asc)
    // Samples: L0=1.00x, L5~1.72x, L10~2.02x, L25~2.54x, L50~3.16x
    const ascensionFactor = Math.min(
      4.0,
      1 + 0.25 * Math.log2(ascensionLevel + 1) + 0.015 * ascensionLevel
    );
    const calculatedHealth = Math.max(
      75, // Prevent trivial early HP
      Math.round(dataPerClick * currentBoss.baseClicks * currentBoss.bossMultiplier * ascensionFactor * (isFinale ? 1 - Math.min(0.5, Math.max(0, finaleWeaken)) : 1) * (mods.has("bulky") ? 1.25 : 1) * (mods.has("bounty") ? 1.2 : 1) * (mods.has("volatile") ? 1.2 : 1) * (kind === "echo" ? 1 + 0.15 * (echoTier - 1) : 1))
    );
    return calculatedHealth;
  }, [dataPerClick, currentBoss, ascensionLevel, isFinale, finaleWeaken, variant]);
  const getBattleHealth = useCallback(
    () => Math.max(75, Math.round(calculateBossHealth() * (assistActive ? BOSS_ASSIST_HP_MULTIPLIER : 1))),
    [calculateBossHealth, assistActive],
  );

  // v1.05 fight styles: damage from a mechanic burst (cipher code) or from the machines. Pierces shields like a weak spot.
  const dealDirectDamage = useCallback((amount: number, xPercent: number, yPercent: number, label?: string, quiet = false) => {
    const rect = battleAreaRef.current?.getBoundingClientRect();
    if (rect) {
      hitIdRef.current += 1;
      const id = hitIdRef.current;
      setHitEffects(prev => [...prev.slice(-10), { id, x: rect.width * xPercent / 100, y: rect.height * yPercent / 100, isWeakSpot: !quiet, isOverclocked: quiet, label }]);
    }
    if (!quiet) shakeElement(battleAreaRef.current, 1.2);
    setBossHealth(prev => {
      if (prev <= 0) return prev;
      const next = prev - amount;
      if (next <= 0) {
        setPhase('victory');
        return 0;
      }
      return next;
    });
  }, []);
  const mechanic = useBossMechanic({
    style: fightStyle,
    active: phase === 'battle' && !autoActive,
    ascensionLevel,
    hpFraction: maxHealth > 0 ? bossHealth / maxHealth : 1,
    damagePerClick,
    language,
    dealDamage: (amount, x, y) => dealDirectDamage(amount, x, y, pick6(language, FIGHT_TEXT.cipherBurst)),
    takeTime: (seconds) => setTimeLeft(t => Math.max(1, t - seconds)),
    playSound,
    late: !isChapterBossAscension(ascensionLevel),
  });
  const mechanicRef = useRef(mechanic);
  mechanicRef.current = mechanic;
  const weakSpotsOn = !autoActive && styleUsesWeakSpots(mechanic.current);
  const breachOn = !autoActive && styleUsesBreach(fightStyle);

  const showBreachFeedback = useCallback((result: 'success' | 'fail') => {
    if (breachFeedbackTimeoutRef.current) {
      clearTimeout(breachFeedbackTimeoutRef.current);
    }
    setBreachFeedback(result);
    breachFeedbackTimeoutRef.current = setTimeout(() => {
      setBreachFeedback(null);
      breachFeedbackTimeoutRef.current = null;
    }, BREACH_FEEDBACK_DURATION_MS);
  }, []);

  const clearQueuedWeakSpotTimeouts = useCallback(() => {
    if (queuedWeakSpotTimeoutsRef.current.length === 0) return;
    queuedWeakSpotTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
    queuedWeakSpotTimeoutsRef.current = [];
  }, []);

  const createBreachSequence = useCallback((): BreachSequence => {
    breachSequenceIdRef.current += 1;
    const length = ascensionLevel >= 12 ? 4 : 3;
    const sequence = Array.from({ length }, () => BREACH_KEYS[Math.floor(Math.random() * BREACH_KEYS.length)]);
    return {
      id: breachSequenceIdRef.current,
      sequence,
      progress: 0,
    };
  }, [ascensionLevel]);

  // Generate weak spots using percentage positions
  const generateWeakSpot = useCallback(() => {
    weakSpotIdRef.current += 1;
    
    const newSpot: WeakSpot = {
      id: weakSpotIdRef.current,
      xPercent: 15 + Math.random() * 70, // 15% to 85% of container
      yPercent: 15 + Math.random() * 70,
      size: 94,
      createdAt: Date.now(),
    };
    
    setWeakSpots(prev => [...prev.slice(-2), newSpot]); // Keep max 3 weak spots
  }, []);

  // Spawn weak spots periodically and clean up expired ones
  useEffect(() => {
    if (phase !== 'battle') return;
    if (!weakSpotsOn) {
      setWeakSpots([]);
      weakSpotsRef.current = [];
      return;
    }
    
    // Spawn first weak spot immediately
    generateWeakSpot();
    
    // Single interval handles both spawning and cleanup
    const interval = setInterval(() => {
      const now = Date.now();
      // Remove expired weak spots (older than 3 seconds) - ensure filter works properly
      setWeakSpots(prev => {
        const filtered = prev.filter(spot => now - spot.createdAt < weakSpotLifetimeMs);
        return filtered;
      });
      // Spawn new weak spot
      generateWeakSpot();
    }, isFinale ? FINALE_WEAK_SPOT_INTERVAL_MS : mods.has("volatile") ? 1250 : 2500);
    
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, generateWeakSpot, isFinale, weakSpotLifetimeMs, variant, weakSpotsOn]);

  // Regenerating modifier: heals a share of max HP every second.
  useEffect(() => {
    if (phase !== 'battle' || !mods.has("regen")) return;
    const interval = setInterval(() => setBossHealth(h => (h <= 0 ? h : Math.min(maxHealth, h + maxHealth * REGEN_PER_SECOND))), 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, maxHealth, variant]);
  
  // Reset the encounter only when it opens (or another boss is shown). Upgrades bought while the
  // boss screen is open (manual buys, auto-buy) used to re-run this mid-fight: full HP again, back to
  // the intro and a refilled free retry. Damage and HP are taken fresh when a fight starts instead.
  const openedForRef = useRef<unknown>(null);
  useEffect(() => {
    if (!isOpen) {
      openedForRef.current = null;
      return;
    }
    if (openedForRef.current === currentBoss) return;
    openedForRef.current = currentBoss;
    {
      setPhase('intro');
      const health = calculateBossHealth();
      setBossHealth(health);
      setMaxHealth(health);
      setTimeLeft(timeLimit);
      setClicks(0);
      setHitEffects([]);
      setWeakSpots([]);
      setBreachSequence(null);
      setBreachFeedback(null);
      setOverclockUntil(0);
      setBattleNow(Date.now());
      setDamagePerClick(dataPerClick * powerMultiplier);
      setRetriesLeft(BOSS_RETRIES_PER_FIGHT);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentBoss]);
  // On the intro screen, keep the shown numbers in step with upgrades bought before the fight starts.
  useEffect(() => {
    if (!isOpen || phase !== 'intro') return;
    const health = calculateBossHealth();
    setBossHealth(health);
    setMaxHealth(health);
    setDamagePerClick(dataPerClick * powerMultiplier);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, phase, calculateBossHealth, dataPerClick, powerMultiplier]);
  
  useEffect(() => {
    if (phase !== 'battle') return;
    
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setPhase('defeat');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'battle') return;
    const interval = setInterval(() => setBattleNow(Date.now()), 60);
    return () => clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    return () => {
      if (breachFeedbackTimeoutRef.current) {
        clearTimeout(breachFeedbackTimeoutRef.current);
      }
      if (damageFlashTimeoutRef.current) {
        clearTimeout(damageFlashTimeoutRef.current);
      }
      clearQueuedWeakSpotTimeouts();
    };
  }, [clearQueuedWeakSpotTimeouts]);

  useEffect(() => {
    if (phase !== 'battle' || mods.has("jammed") || !breachOn) {
      setBreachSequence(null);
      return;
    }

    let timeout: NodeJS.Timeout | null = null;
    const scheduleNext = () => {
      const delay = 7000 + Math.random() * 5000;
      timeout = setTimeout(() => {
        setBreachSequence(prev => prev ?? createBreachSequence());
        scheduleNext();
      }, delay);
    };

    scheduleNext();
    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [phase, createBreachSequence, breachOn]);

  useEffect(() => {
    if (phase !== 'battle' || !breachSequence) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const pressed = event.key.toUpperCase() as (typeof BREACH_KEYS)[number];
      if (!BREACH_KEYS.includes(pressed)) return;
      event.preventDefault();

      setBreachSequence(prev => {
        if (!prev) return prev;
        const expected = prev.sequence[prev.progress];

        if (pressed === expected) {
          const nextProgress = prev.progress + 1;
          if (nextProgress >= prev.sequence.length) {
            setOverclockUntil(Date.now() + OVERCLOCK_DURATION_MS);
            setTimeLeft(current => Math.min(timeLimit + MAX_BATTLE_TIME_BUFFER, current + TIME_BONUS_ON_BREACH));
            clearQueuedWeakSpotTimeouts();
            for (let i = 0; i < WEAK_SPOT_BONUS_ON_BREACH; i++) {
              const timeout = setTimeout(() => {
                generateWeakSpot();
                queuedWeakSpotTimeoutsRef.current = queuedWeakSpotTimeoutsRef.current.filter(item => item !== timeout);
              }, i * 180);
              queuedWeakSpotTimeoutsRef.current.push(timeout);
            }
            showBreachFeedback('success');
            playSound?.('weakspot_hit');
            return null;
          }
          return { ...prev, progress: nextProgress };
        }

        showBreachFeedback('fail');
        return null;
      });
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, breachSequence, timeLimit, generateWeakSpot, playSound, showBreachFeedback, clearQueuedWeakSpotTimeouts]);

  // Let the machines fight: steady hits that empty the boss at about AUTO_FIGHT_TIME_SHARE of the timer
  // (Regenerating bosses get their heal added back). No clicks count while the machines fight.
  useEffect(() => {
    if (phase !== 'battle' || !autoActive) return;
    let tick = 0;
    const perTick = maxHealth * (AUTO_FIGHT_TICK_MS / 1000) * (1 / (timeLimit * AUTO_FIGHT_TIME_SHARE) + (mods.has("regen") ? REGEN_PER_SECOND : 0));
    const id = setInterval(() => {
      tick += 1;
      const angle = Math.random() * Math.PI * 2;
      dealDirectDamage(perTick, 50 + Math.cos(angle) * 14, 47 + Math.sin(angle) * 18, undefined, true);
      if (tick % 2 === 0) playSound?.('boss_hit');
    }, AUTO_FIGHT_TICK_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, autoActive, maxHealth, timeLimit, dealDirectDamage]);

  // Keep ref in sync with state for click detection (avoids stale closure)
  useEffect(() => {
    weakSpotsRef.current = weakSpots;
  }, [weakSpots]);

  // Check if click hit a weak spot - uses ref for latest data
  const checkWeakSpotHit = useCallback((clickX: number, clickY: number, containerWidth: number, containerHeight: number): WeakSpot | null => {
    const currentSpots = weakSpotsRef.current;
    let nearest: { spot: WeakSpot; distance: number } | null = null;

    for (const spot of currentSpots) {
      // Convert weak spot percentage position to pixels
      const spotX = (spot.xPercent / 100) * containerWidth;
      const spotY = (spot.yPercent / 100) * containerHeight;
      
      // Calculate distance from click to spot center
      const dx = clickX - spotX;
      const dy = clickY - spotY;
      const distance = Math.hypot(dx, dy);
      
      // Larger effective radius greatly reduces "I clicked it but it missed" cases.
      const hitRadius = Math.max((spot.size / 2) * 1.75, 74);
      if (distance <= hitRadius) {
        if (!nearest || distance < nearest.distance) {
          nearest = { spot, distance };
        }
      }
    }

    return nearest?.spot ?? null;
  }, []);

  const applyAttackAt = useCallback((x: number, y: number, forcedWeakSpot: WeakSpot | null = null) => {
    if (phase !== 'battle' || autoActive) return;

    const rect = battleAreaRef.current?.getBoundingClientRect();
    if (!rect) return;
    mechanicRef.current.trackPointer(x / rect.width * 100, y / rect.height * 100);

    const hitWeakSpot = forcedWeakSpot ?? checkWeakSpotHit(x, y, rect.width, rect.height);
    // v1.05 fight styles: shield relays, cipher armor, mirror exposure, purge stun. A stun also stops weak-spot hits.
    const styleMultiplier = mechanicRef.current.clickMultiplier(Date.now());
    const overclockActive = overclockUntil > Date.now();
    // Phasing: while out of phase only weak-spot hits do damage.
    const phasedMiss = !hitWeakSpot && isPhasedAt(Date.now());
    const damageMultiplier =
      (phasedMiss ? 0 : 1) *
      (hitWeakSpot ? (styleMultiplier === 0 ? 0 : weakSpotMultiplier) : styleMultiplier) *
      (overclockActive ? OVERCLOCK_MULTIPLIER : 1);

    // Remove the weak spot if hit - update both ref and state
    if (hitWeakSpot) {
      weakSpotsRef.current = weakSpotsRef.current.filter(s => s.id !== hitWeakSpot.id);
      setWeakSpots(prev => prev.filter(s => s.id !== hitWeakSpot.id));
    }

    // Game feel: weak-spot hits jolt the arena.
    if (hitWeakSpot) shakeElement(battleAreaRef.current, overclockActive ? 1.5 : 1);

    // Play appropriate sound
    if (playSound) {
      if (hitWeakSpot) {
        playSound('weakspot_hit');
      } else {
        playSound('boss_hit');
      }
    }

    hitIdRef.current += 1;
    setHitEffects((prev) => [
      ...prev.slice(-10),
      { id: hitIdRef.current, x, y, isWeakSpot: !!hitWeakSpot, isOverclocked: overclockActive }
    ]);

    // Damage with small variance
    const variance = damagePerClick * 0.1;
    const baseDamage = damagePerClick + (Math.random() * variance * 2 - variance);
    const isFinaleCrit = usesShields && Math.random() < Math.min(1, Math.max(0, critChance));

    setClicks((prev) => prev + 1);
    setBossHealth((prev) => {
      let damage = baseDamage * damageMultiplier;
      if (usesShields) {
        const shield = Math.max(flatShield, phaseShields ? phaseShields[getFinalePhaseIndex(prev, maxHealth)] : 0);
        const pierces = !!hitWeakSpot || isFinaleCrit;
        // Crits always pierce, but the x2.5 crit bonus is for the phase-shield fights (Signal, Core, Echo) only.
        // On Armored bosses it made the modifier an advantage once crit chance passed ~15%.
        damage *= (isFinaleCrit && phaseShields ? FINALE_CRIT_MULTIPLIER : 1) * (pierces ? 1 : 1 - shield);
      }
      const newHealth = prev - damage;
      if (newHealth <= 0) {
        setPhase('victory');
        return 0;
      }
      return newHealth;
    });

    setDamageFlash(true);
    if (damageFlashTimeoutRef.current) {
      clearTimeout(damageFlashTimeoutRef.current);
    }
    damageFlashTimeoutRef.current = setTimeout(() => {
      damageFlashTimeoutRef.current = null;
      setDamageFlash(false);
    }, 50);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, damagePerClick, checkWeakSpotHit, overclockUntil, playSound, usesShields, flatShield, phaseShields, critChance, maxHealth, variant, autoActive]);

  // Game feel: the killing blow gives a big shake.
  useEffect(() => {
    if (phase === 'victory') shakeElement(encounterContentRef.current, 2.5);
  }, [phase]);

  const handleBattlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'battle') return;
    const rect = battleAreaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    applyAttackAt(x, y);
  }, [phase, applyAttackAt]);

  const handleBattlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const rect = battleAreaRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    mechanicRef.current.trackPointer((event.clientX - rect.left) / rect.width * 100, (event.clientY - rect.top) / rect.height * 100);
  }, []);

  const handleWeakSpotPointerDown = useCallback((event: React.PointerEvent<HTMLButtonElement>, spot: WeakSpot) => {
    event.preventDefault();
    event.stopPropagation();
    if (phase !== 'battle') return;
    const rect = battleAreaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    applyAttackAt(x, y, spot);
  }, [phase, applyAttackAt]);
  
  // Every fight (first try or retry) starts from full HP with the current Assist choice.
  const startBattle = () => {
    battleStartedAtRef.current = Date.now();
    const health = getBattleHealth();
    setDamagePerClick(dataPerClick * powerMultiplier);
    setBossHealth(health);
    setMaxHealth(health);
    setTimeLeft(timeLimit);
    setClicks(0);
    setHitEffects([]);
    setWeakSpots([]);
    weakSpotsRef.current = [];
    clearQueuedWeakSpotTimeouts();
    setBreachSequence(null);
    setBreachFeedback(null);
    setOverclockUntil(0);
    setBattleNow(Date.now());
    setPhase('battle');
  };

  const handleRetry = () => {
    if (retriesLeft <= 0) return;
    setRetriesLeft(r => r - 1);
    startBattle();
  };
  
  const handleVictory = () => {
    onVictory(resultPrestigeGain);
    onClose();
  };
  
  const handleDefeat = () => {
    onDefeat(resultPrestigeGain);
    onClose();
  };
  
  const resultPrestigeGain = frozenPrestigeGain ?? prestigeGain;
  const healthPercent = (bossHealth / maxHealth) * 100;
  const timePercent = Math.max(0, (timeLeft / timeLimit) * 100);
  const overclockRemaining = Math.max(0, overclockUntil - battleNow);
  const overclockActive = overclockRemaining > 0;
  const lowHealthDanger = healthPercent <= 30;
  const penaltyPrestige = Math.floor(resultPrestigeGain * BOSS_DEFEAT_PRESTIGE_SHARE);
  const victoryPrestige = Math.floor(resultPrestigeGain * (kind === "echo" ? echoPrestigeMultiplier : 1) * Math.max(1, victoryPrestigeMultiplier));
  const keptPercent = Math.round(BOSS_DEFEAT_PRESTIGE_SHARE * 100);
  const assistToggle = assistAllowed ? (
    <button
      type="button"
      onClick={toggleAssist}
      aria-pressed={assistOn}
      data-testid="boss-assist-toggle"
      className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${assistOn ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200' : 'border-slate-600 bg-slate-900/50 text-slate-300 hover:border-slate-400'}`}
    >
      <span className="font-bold">{pick6(language, ['Assist mode', 'Yardım modu', 'Modo assistido', 'Modo asistido', 'Режим помощи', '辅助模式'])}: {assistOn ? pick6(language, ['ON', 'AÇIK', 'LIGADO', 'ACTIVADO', 'ВКЛ', '开']) : pick6(language, ['OFF', 'KAPALI', 'DESLIGADO', 'DESACTIVADO', 'ВЫКЛ', '关'])}</span>
      <span className="ml-2 opacity-80">{pick6(language, [
        `+${Math.round((BOSS_ASSIST_TIME_MULTIPLIER - 1) * 100)}% time, -${Math.round((1 - BOSS_ASSIST_HP_MULTIPLIER) * 100)}% boss HP. Same rewards.`,
        `+%${Math.round((BOSS_ASSIST_TIME_MULTIPLIER - 1) * 100)} süre, boss canı -%${Math.round((1 - BOSS_ASSIST_HP_MULTIPLIER) * 100)}. Ödüller aynı.`,
        `+${Math.round((BOSS_ASSIST_TIME_MULTIPLIER - 1) * 100)}% de tempo, -${Math.round((1 - BOSS_ASSIST_HP_MULTIPLIER) * 100)}% de vida do chefe. Mesmas recompensas.`,
        `+${Math.round((BOSS_ASSIST_TIME_MULTIPLIER - 1) * 100)}% de tiempo, -${Math.round((1 - BOSS_ASSIST_HP_MULTIPLIER) * 100)}% de vida del jefe. Mismas recompensas.`,
        `+${Math.round((BOSS_ASSIST_TIME_MULTIPLIER - 1) * 100)}% времени, -${Math.round((1 - BOSS_ASSIST_HP_MULTIPLIER) * 100)}% HP босса. Награды те же.`,
        `时间 +${Math.round((BOSS_ASSIST_TIME_MULTIPLIER - 1) * 100)}%，Boss 生命 -${Math.round((1 - BOSS_ASSIST_HP_MULTIPLIER) * 100)}%。奖励不变。`,
      ])}</span>
    </button>
  ) : null;
  
  const autoToggle = kind === 'normal' ? (
    <button
      type="button"
      onClick={autoAllowed ? toggleAuto : undefined}
      disabled={!autoAllowed}
      aria-pressed={autoActive}
      data-testid="boss-auto-toggle"
      className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${!autoAllowed ? 'cursor-not-allowed border-slate-700 bg-slate-900/40 text-slate-500' : autoOn ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-100' : 'border-slate-600 bg-slate-900/50 text-slate-300 hover:border-slate-400'}`}
    >
      <span className="font-bold">{pick6(language, FIGHT_TEXT.autoToggle)}: {autoActive ? pick6(language, ['ON', 'AÇIK', 'LIGADO', 'ACTIVADO', 'ВКЛ', '开']) : pick6(language, ['OFF', 'KAPALI', 'DESLIGADO', 'DESACTIVADO', 'ВЫКЛ', '关'])}</span>
      <span className="ml-2 opacity-80">{autoAllowed ? pick6(language, FIGHT_TEXT.autoDesc) : pick6(language, chapterBossFight && ascensionLevel >= AUTO_FIGHT_UNLOCK_ASCENSION ? FIGHT_TEXT.autoChapterBoss : FIGHT_TEXT.autoLocked)}</span>
    </button>
  ) : null;

  if (!isOpen) return null;
  
  const containerClass = isMainScreen 
    ? "absolute inset-0 flex overflow-y-auto p-4 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950"
    : "fixed inset-0 z-50 flex overflow-y-auto p-4 df-overlay";
  
  const contentClass = isMainScreen
    ? "df-dialog relative w-full max-w-3xl m-auto overflow-hidden"
    : "df-dialog relative w-full max-w-2xl m-auto overflow-hidden";
  
  return (
    <AnimatePresence>
      <motion.div
        className={containerClass}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {isMainScreen && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            
            <div 
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 50%, ${currentBoss.color}15 0%, transparent 50%)`,
              }}
            />
          </div>
        )}
        
        <motion.div
          ref={encounterContentRef}
          className={contentClass}
          style={{ '--ac': currentBoss.color } as React.CSSProperties}
          initial={{ scale: 0.8, y: 50 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.8, y: 50 }}
        >
          {phase === 'intro' && (
            <div className="p-8 text-center space-y-6 [@media(max-height:820px)]:p-5 [@media(max-height:820px)]:space-y-3">
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                <img src={bossArt} alt="" draggable={false} className="mx-auto h-52 w-auto [@media(max-height:820px)]:h-28" />
              </motion.div>
              
              <div className="space-y-2">
                {chapterBossNumber !== null && (
                  <motion.p
                    className="mx-auto w-fit rounded border border-rose-400/60 bg-rose-950/40 px-3 py-1 font-display text-xs font-bold tracking-[0.3em] text-rose-200"
                    initial={{ opacity: 0, scale: 1.4, letterSpacing: '0.8em' }}
                    animate={{ opacity: 1, scale: 1, letterSpacing: '0.3em' }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    data-testid="chapter-boss-tag"
                  >
                    {pick6(language, CHAPTER_BOSS_TAG).replace("{n}", String(chapterBossNumber))}
                  </motion.p>
                )}
                <h2 className="df-dialog-title justify-center !text-3xl">
                  {currentBossName}
                </h2>
                <p className="text-muted-foreground">
                  {storyFight ? storyLayerLine : isFinale ? l('FINAL BREACH: break the Core', 'SON SIZMA: Çekirdeği kır', 'INVASÃO FINAL: quebre o Núcleo', 'BRECHA FINAL: rompe el Núcleo', 'ФИНАЛЬНЫЙ ВЗЛОМ: сломай Ядро') : kind === 'signal' ? pick6(language, ['The Core is calling. Silence its signal: the final Core loses 15% HP.', 'Çekirdek çağırıyor. Sinyalini sustur: son Çekirdek %15 can kaybeder.', 'O Núcleo está chamando. Cale o sinal: o Núcleo final perde 15% de vida.', 'El Núcleo llama. Silencia su señal: el Núcleo final pierde un 15% de vida.', 'Ядро зовёт. Заглуши сигнал: финальное Ядро теряет 15% HP.', '核心在呼唤。压制它的信号：最终核心生命 -15%。']) : kind === 'echo' ? pick6(language, [`Endless depth ${variant?.depth}: an echo of the Core. Win for x${echoPrestigeMultiplier} prestige.`, `Sonsuz derinlik ${variant?.depth}: Çekirdeğin yankısı. Kazanırsan x${echoPrestigeMultiplier} prestij.`, `Profundidade infinita ${variant?.depth}: um eco do Núcleo. Vença para x${echoPrestigeMultiplier} de prestígio.`, `Profundidad infinita ${variant?.depth}: un eco del Núcleo. Gana para x${echoPrestigeMultiplier} de prestigio.`, `Бесконечная глубина ${variant?.depth}: эхо Ядра. Победа даёт x${echoPrestigeMultiplier} престижа.`, `无尽深度 ${variant?.depth}：核心的回响。获胜可得 x${echoPrestigeMultiplier} 声望。`]) : l(
                    `Ascension Level ${ascensionLevel + 1} Boss`,
                    `Yükseliş ${ascensionLevel + 1} Bossu`,
                    `Chefe da Ascensão ${ascensionLevel + 1}`,
                    `Jefe de Ascensión ${ascensionLevel + 1}`,
                    `Босс возвышения ${ascensionLevel + 1}`,
                  )}
                </p>
              </div>
              {chapterBossNumber !== null && (
                <div className="mx-auto max-w-md rounded-lg border border-cyan-400/30 bg-cyan-950/30 px-4 py-3 text-left">
                  <AriaLine text={pick6(language, CHAPTER_BOSS_INTROS[chapterBossNumber - 1])} testId="chapter-boss-aria" />
                </div>
              )}
              {modList.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2" data-testid="boss-modifiers">
                  {modList.map(id => (
                    <span key={id} className="rounded border border-amber-500/40 bg-amber-950/30 px-2 py-1 text-xs font-mono text-amber-200" title={pick6(language, BOSS_MODIFIERS[id].desc)}>
                      {pick6(language, BOSS_MODIFIERS[id].name)}: <span className="text-amber-100/70">{pick6(language, BOSS_MODIFIERS[id].desc)}</span>
                    </span>
                  ))}
                </div>
              )}
              
              <div className="bg-slate-900/50 rounded-lg p-4 space-y-2 border border-slate-700">
                {autoActive ? null : fightStyle !== 'classic' ? (
                  <div className="space-y-1 text-left" data-testid="fight-style-rule">
                    <p className="flex items-center gap-2 text-sm font-bold text-fuchsia-200">
                      <Target className="w-4 h-4" />
                      {pick6(language, FIGHT_STYLE_TEXT[fightStyle].name)}
                      {isStyleIntroFight(ascensionLevel, fightStyle) && (
                        <span className="rounded border border-amber-400/60 bg-amber-900/40 px-1.5 py-0.5 text-[10px] tracking-widest text-amber-200" data-testid="new-fight-tag">{pick6(language, FIGHT_TEXT.newStyle)}</span>
                      )}
                    </p>
                    <p className="text-sm text-cyan-200">
                      {pick6(language, FIGHT_STYLE_TEXT[fightStyle].rule)
                        .replace('{x}', String(fightStyle === 'relays' ? RELAY_EXPOSED_MULTIPLIER : fightStyle === 'cipher' ? CIPHER_BURST_CLICKS : MIRROR_EXPOSED_MULTIPLIER))
                        .replace('{n}', String(Math.round(CIPHER_CLICK_MULTIPLIER * 100)))
                        .replace('{s}', String(PURGE_TIME_PENALTY_S))}
                    </p>
                  </div>
                ) : (<>
                <p className="text-sm text-cyan-400">
                  <Zap className="w-4 h-4 inline mr-1" />
                  {l(
                    `Click anywhere to attack - hit the glowing weak spots for ${weakSpotMultiplier.toFixed(1)}x damage!`,
                    `Saldırmak için herhangi bir yere tıkla - parlayan zayıf noktalara vurarak ${weakSpotMultiplier.toFixed(1)}x hasar ver!`,
                    `Clique em qualquer lugar para atacar. Acerte os pontos fracos brilhantes para causar ${weakSpotMultiplier.toFixed(1)}x de dano!`,
                    `Haz clic en cualquier lugar para atacar. Golpea los puntos debiles brillantes para causar ${weakSpotMultiplier.toFixed(1)}x de daño!`,
                    `Нажимайте где угодно для атаки — бейте по светящимся слабым точкам и наносите ${weakSpotMultiplier.toFixed(1)}x урона!`,
                  )}
                </p>
                <p className="text-sm text-fuchsia-300">
                  <Keyboard className="w-4 h-4 inline mr-1" />
                  {l(
                    `Breach Sequence (Optional): Press shown keys in order anytime for Overclock, +${TIME_BONUS_ON_BREACH}s battle time, and +${WEAK_SPOT_BONUS_ON_BREACH} weak spot spawns.`,
                    `İhlal Dizisi (İsteğe Bağlı): Gösterilen tuşlara istediğin zaman sırayla bas; Overclock, +${TIME_BONUS_ON_BREACH}sn savaş süresi ve +${WEAK_SPOT_BONUS_ON_BREACH} zayıf nokta kazan.`,
                    `Sequência de Invasão (Opcional): pressione as teclas exibidas na ordem, a qualquer momento, para ativar Overclock, ganhar +${TIME_BONUS_ON_BREACH}s de batalha e +${WEAK_SPOT_BONUS_ON_BREACH} pontos fracos.`,
                    `Secuencia de Brecha (Opcional): pulsa las teclas mostradas en orden en cualquier momento para activar Overclock, ganar +${TIME_BONUS_ON_BREACH}s de combate y +${WEAK_SPOT_BONUS_ON_BREACH} apariciones de puntos debiles.`,
                    `Последовательность взлома (необязательно): нажимайте показанные клавиши по порядку в любой момент, чтобы активировать Оверклок, получить +${TIME_BONUS_ON_BREACH}с ко времени боя и +${WEAK_SPOT_BONUS_ON_BREACH} слабые точки.`,
                  )}
                </p>
                </>)}
                <p className="text-xs text-muted-foreground">
                  {(weakSpotsOn ? (x: string) => x : (x: string) => x.replace(/ \| [^|]*$/, ''))(l(
                    `Battle Timer: ${timeLimit}s | Click Power: ${Math.round(damagePerClick)} | Weak Spot: ${Math.round(damagePerClick * weakSpotMultiplier)}`,
                    `Savaş Sayacı: ${timeLimit}sn | Tıklama Gücü: ${Math.round(damagePerClick)} | Zayıf Nokta: ${Math.round(damagePerClick * weakSpotMultiplier)}`,
                    `Tempo de Batalha: ${timeLimit}s | Poder de Clique: ${Math.round(damagePerClick)} | Ponto Fraco: ${Math.round(damagePerClick * weakSpotMultiplier)}`,
                    `Temporizador de Combate: ${timeLimit}s | Poder de Clic: ${Math.round(damagePerClick)} | Punto Debil: ${Math.round(damagePerClick * weakSpotMultiplier)}`,
                    `Таймер боя: ${timeLimit}с | Сила клика: ${Math.round(damagePerClick)} | Слабая точка: ${Math.round(damagePerClick * weakSpotMultiplier)}`,
                  ))}
                </p>
                {powerMultiplier > 1 && (
                  <p className="text-xs text-emerald-300" data-testid="boss-power-bonus">
                    {pick6(language, [
                      `Permanent power: +${Math.round((powerMultiplier - 1) * 100)}% boss damage (from your permanent upgrades)`,
                      `Kalıcı güç: +%${Math.round((powerMultiplier - 1) * 100)} boss hasarı (kalıcı yükseltmelerinden)`,
                      `Poder permanente: +${Math.round((powerMultiplier - 1) * 100)}% de dano ao chefe (das suas melhorias permanentes)`,
                      `Poder permanente: +${Math.round((powerMultiplier - 1) * 100)}% de daño al jefe (de tus mejoras permanentes)`,
                      `Постоянная сила: +${Math.round((powerMultiplier - 1) * 100)}% урона боссу (от постоянных улучшений)`,
                      `永久力量：Boss 伤害 +${Math.round((powerMultiplier - 1) * 100)}%（来自永久升级）`,
                    ])}
                  </p>
                )}
              </div>
              
              {assistToggle}
{autoToggle}

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3">
                  <Trophy className="w-5 h-5 mx-auto mb-1 text-emerald-400" />
                  <p className="text-emerald-400 font-bold">{l('Victory', 'Zafer', 'Vitória', 'Victoria', 'Победа')}</p>
                  <p className="text-xs text-muted-foreground">+{victoryPrestige} {l('Prestige', 'Prestij', 'Prestígio', 'Prestigio', 'Престиж')}</p>
                  <p className="text-xs text-emerald-300">{l('Full Ascension', 'Tam Yükseliş', 'Ascensão Completa', 'Ascensión Completa', 'Полное вознесение')}</p>
                </div>
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  <Skull className="w-5 h-5 mx-auto mb-1 text-red-400" />
                  <p className="text-red-400 font-bold">{l('Defeat', 'Yenilgi', 'Derrota', 'Derrota', 'Поражение')}</p>
                  <p className="text-xs text-muted-foreground">+{penaltyPrestige} {l('Prestige', 'Prestij', 'Prestígio', 'Prestigio', 'Престиж')} ({pick6(language, [`keep ${keptPercent}%`, `%${keptPercent} korunur`, `mantém ${keptPercent}%`, `conservas ${keptPercent}%`, `сохраняется ${keptPercent}%`, `保留 ${keptPercent}%`])})</p>
                  <p className="text-xs text-red-300">{storyFight ? pick6(language, BOSS_DEFEAT_SHORT) : pick6(language, ['Ascension still counts, no loot box', 'Yükseliş yine sayılır, ganimet kutusu yok', 'A ascensão conta, sem caixa de recompensa', 'La ascensión cuenta, sin caja de botín', 'Вознесение засчитывается, без лутбокса', '飞升仍计入，无战利品箱'])}</p>
                  {!isFinale && retriesLeft > 0 && (
                    <p className="text-xs text-cyan-300">{pick6(language, [`${retriesLeft} free retry if you lose`, `Kaybedersen ${retriesLeft} ücretsiz tekrar`, `${retriesLeft} nova tentativa grátis se perder`, `${retriesLeft} reintento gratis si pierdes`, `${retriesLeft} бесплатная попытка при поражении`, `失败可免费重试 ${retriesLeft} 次`])}</p>
                  )}
                </div>
              </div>
              
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={onClose}
                  className="h-12 flex-1"
                >
                  {l('Retreat', 'Geri Çekil', 'Recuar', 'Retirarse', 'Отступить')}
                </Button>
                <Button
                  onClick={startBattle}
                  className="df-btn-main df-boss-go h-12 flex-1 text-base"
                  data-testid="button-start-boss"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  {l('INITIATE HACK', 'SALDIRIYI BAŞLAT', 'INICIAR HACK', 'INICIAR HACK', 'НАЧАТЬ ВЗЛОМ')}
                </Button>
              </div>
            </div>
          )}
          
          {phase === 'battle' && (
            <div className="relative">
              <div className="border-b border-slate-700/60 bg-slate-950/50 p-4">
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5" style={{ color: currentBoss.color }} />
                    <span className="font-bold" style={{ color: currentBoss.color }}>{currentBossName}</span>
                    {modList.map(id => <span key={id} className="rounded border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-mono text-amber-200">{pick6(language, BOSS_MODIFIERS[id].name)}</span>)}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-sm">{l(`Clicks: ${clicks}`, `Tıklama: ${clicks}`, `Cliques: ${clicks}`, `Clics: ${clicks}`, `Клики: ${clicks}`)}</span>
                    <span className={`font-mono text-lg font-bold ${timeLeft <= 5 ? 'text-red-400 animate-pulse' : 'text-cyan-400'}`}>
                      {timeLeft}s
                    </span>
                  </div>
                </div>
                
                <div className="df-bar df-bar--big relative">
                  <i style={{ width: `${healthPercent}%` }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-mono text-xs font-bold text-white drop-shadow-lg">
                      {Math.ceil(bossHealth)} / {maxHealth} {l('HP', 'Can', 'HP', 'HP', 'HP')}
                      {usesShields && (
                        <span className="ml-2 font-bold text-orange-300" data-testid="finale-phase">
                          {phaseShields ? <>{l('PHASE', 'AŞAMA', 'FASE', 'FASE', 'ФАЗА')} {getFinalePhaseIndex(bossHealth, maxHealth) + 1}/3 · </> : null}{l('SHIELD', 'KALKAN', 'ESCUDO', 'ESCUDO', 'ЩИТ')} {Math.round(Math.max(flatShield, phaseShields ? phaseShields[getFinalePhaseIndex(bossHealth, maxHealth)] : 0) * 100)}% · {l('crits & weak spots pierce', 'kritik ve zayıf noktalar deler', 'críticos e pontos fracos perfuram', 'críticos y puntos débiles perforan', 'криты и слабые точки пробивают')}
                          {finaleWeaken > 0 && <> · {l('Core weakened', 'Çekirdek zayıfladı', 'Núcleo enfraquecido', 'Núcleo debilitado', 'Ядро ослаблено')}: -{Math.round(Math.min(0.5, finaleWeaken) * 100)}%</>}
                        </span>
                      )}
                    </span>
                  </div>
                </div>
                <div className={`df-bar mt-2 ${timeLeft <= 5 ? 'df-c-red' : 'df-c-cyan'}`}>
                  <i style={{ width: `${timePercent}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-yellow-300">{l(`Weak Spots: ${weakSpots.length}`, `Zayıf Nokta: ${weakSpots.length}`, `Pontos Fracos: ${weakSpots.length}`, `Puntos Debiles: ${weakSpots.length}`, `Слабые точки: ${weakSpots.length}`)}</span>
                  <span className={overclockActive ? 'text-emerald-300' : 'text-slate-400'}>
                    {overclockActive
                      ? l(
                        `Overclock x${OVERCLOCK_MULTIPLIER.toFixed(2)} (${(overclockRemaining / 1000).toFixed(1)}s)`,
                        `Overclock x${OVERCLOCK_MULTIPLIER.toFixed(2)} (${(overclockRemaining / 1000).toFixed(1)}sn)`,
                        `Overclock x${OVERCLOCK_MULTIPLIER.toFixed(2)} (${(overclockRemaining / 1000).toFixed(1)}s)`,
                      )
                      : l('Overclock: idle', 'Overclock: bekliyor', 'Overclock: ocioso', 'Overclock: inactivo', 'Оверклок: ожидание')}
                  </span>
                </div>
              </div>
              
              <div
                ref={battleAreaRef}
                className="relative h-[420px] cursor-crosshair select-none overflow-hidden"
                onPointerDown={handleBattlePointerDown}
                onPointerMove={handleBattlePointerMove}
                data-fight-style={autoActive ? 'auto' : mechanic.current ?? 'classic'}
                style={{
                  background: `radial-gradient(circle at center, ${currentBoss.color}20 0%, transparent 70%), 
                               linear-gradient(180deg, #0a1024 0 70%, ${currentBoss.color}55 70% 70.4%, #0c1430 70.4%)`,
                  touchAction: 'none',
                }}
                data-testid="boss-battle-area"
              >
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(180deg, rgba(148,163,184,0.06) 0px, rgba(148,163,184,0.06) 1px, transparent 1px, transparent 4px)',
                    mixBlendMode: 'screen',
                  }}
                />
                {lowHealthDanger && (
                  <motion.div
                    className="absolute inset-0 pointer-events-none"
                    animate={{ opacity: [0.06, 0.22, 0.06] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                    style={{ background: 'radial-gradient(circle, rgba(239, 68, 68, 0.45) 0%, transparent 72%)' }}
                  />
                )}
                {/* Boss visual in center */}
                <motion.div
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  animate={{
                    scale: damageFlash ? 0.95 : 1,
                    filter: damageFlash ? 'brightness(2)' : 'brightness(1)',
                  }}
                  transition={{ duration: 0.05 }}
                >
                  <motion.div
                    className="relative flex items-center justify-center"
                    animate={{ 
                      y: [0, -10, 0],
                      rotate: [0, 3, -3, 0],
                    }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <img src={bossArt} alt="" draggable={false} className="h-60 w-auto max-w-none" style={{ opacity: bossPhased ? 0.2 : 1, transition: 'opacity 150ms' }} />
                  </motion.div>
                </motion.div>

                {/* Weak spots - clickable targets for bonus damage */}
                <AnimatePresence>
                  {weakSpots.map((spot) => {
                    const lifeRatio = Math.max(0, 1 - (battleNow - spot.createdAt) / weakSpotLifetimeMs);
                    return (
                      <motion.div
                        key={spot.id}
                        className="absolute"
                        style={{ 
                          left: `${spot.xPercent}%`, 
                          top: `${spot.yPercent}%`,
                          width: spot.size,
                          height: spot.size,
                          transform: 'translate(-50%, -50%)',
                        }}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <button
                          type="button"
                          aria-label={l('Weak spot', 'Zayıf nokta', 'Ponto fraco', 'Punto debil', 'Слабая точка')}
                          className="absolute rounded-full bg-transparent border-0 outline-none"
                          style={{
                            left: '50%',
                            top: '50%',
                            width: spot.size * 1.9,
                            height: spot.size * 1.9,
                            transform: 'translate(-50%, -50%)',
                          }}
                          onPointerDown={(event) => handleWeakSpotPointerDown(event, spot)}
                        />
                        <motion.div
                          className="relative w-full h-full rounded-full border-4 border-yellow-400 flex items-center justify-center pointer-events-none"
                          style={{
                            background: 'radial-gradient(circle, rgba(250, 204, 21, 0.42) 0%, rgba(250, 204, 21, 0.1) 70%)',
                            boxShadow: '0 0 24px rgba(250, 204, 21, 0.68), inset 0 0 20px rgba(250, 204, 21, 0.34)',
                          }}
                          animate={{ 
                            scale: [1, 1.1, 1],
                            borderColor: ['#facc15', '#fef08a', '#facc15'],
                          }}
                          transition={{ duration: 0.5, repeat: Infinity }}
                        >
                          <Target className="w-6 h-6 text-yellow-300" />
                          <svg className="absolute inset-0 -rotate-90 pointer-events-none" viewBox="0 0 100 100">
                            <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="4" />
                            <circle
                              cx="50"
                              cy="50"
                              r="45"
                              fill="none"
                              stroke="#fde047"
                              strokeWidth="4"
                              strokeDasharray={`${Math.PI * 2 * 45}`}
                              strokeDashoffset={`${(1 - lifeRatio) * Math.PI * 2 * 45}`}
                              strokeLinecap="round"
                            />
                          </svg>
                        </motion.div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                
                {mechanic.overlay(battleNow)}

                {/* Hit effects */}
                <AnimatePresence>
                  {hitEffects.map((hit) => (
                    <motion.div
                      key={hit.id}
                      className="absolute pointer-events-none"
                      style={{ left: hit.x, top: hit.y }}
                      initial={{ scale: 0, opacity: 1 }}
                      animate={{ scale: hit.isWeakSpot ? 3 : hit.isOverclocked ? 2.4 : 2, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div 
                        className="w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full"
                        style={{ 
                          background: hit.isWeakSpot 
                            ? 'radial-gradient(circle, #facc15 0%, transparent 70%)' 
                            : hit.isOverclocked
                              ? 'radial-gradient(circle, #22d3ee 0%, transparent 70%)'
                              : `radial-gradient(circle, ${currentBoss.color} 0%, transparent 70%)`
                        }}
                      />
                      {hit.label && (
                        <motion.span
                          className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-2xl font-black text-fuchsia-200"
                          initial={{ y: 0, opacity: 1 }}
                          animate={{ y: -40, opacity: 0 }}
                          transition={{ duration: 0.8 }}
                        >
                          {hit.label}
                        </motion.span>
                      )}
                      {hit.isWeakSpot && !hit.label && (
                        <motion.span 
                          className="absolute -top-4 left-1/2 -translate-x-1/2 text-yellow-400 font-bold text-lg whitespace-nowrap"
                          initial={{ y: 0, opacity: 1 }}
                          animate={{ y: -30, opacity: 0 }}
                          transition={{ duration: 0.5 }}
                        >
                          {l(
                            `${weakSpotMultiplier.toFixed(1)}x DAMAGE!`,
                            `${weakSpotMultiplier.toFixed(1)}x HASAR!`,
                            `${weakSpotMultiplier.toFixed(1)}x DANO!`,
                            `¡${weakSpotMultiplier.toFixed(1)}x DAÑO!`,
                            `${weakSpotMultiplier.toFixed(1)}x УРОН!`,
                          )}
                        </motion.span>
                      )}
                      {!hit.isWeakSpot && hit.isOverclocked && (
                        <motion.span 
                          className="absolute -top-4 left-1/2 -translate-x-1/2 text-cyan-300 font-bold text-sm whitespace-nowrap"
                          initial={{ y: 0, opacity: 1 }}
                          animate={{ y: -22, opacity: 0 }}
                          transition={{ duration: 0.45 }}
                        >
                          {l('OVERCLOCK', 'AŞIRI YÜK', 'OVERCLOCK', 'OVERCLOCK', 'ОВЕРКЛОК')}
                        </motion.span>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>

                {!breachOn && (fightStyle !== 'classic' || autoActive) && (() => {
                  const st = autoActive ? { text: pick6(language, FIGHT_TEXT.autoRunning), tone: 'info' as const } : mechanic.status(battleNow);
                  return (
                    <div className={`absolute top-3 left-3 rounded-lg border bg-slate-950/85 px-3 py-2 pointer-events-none font-mono text-xs font-bold tracking-wide ${st.tone === 'warn' ? 'border-rose-400/60 text-rose-200' : st.tone === 'good' ? 'border-emerald-400/60 text-emerald-200' : 'border-cyan-400/50 text-cyan-100'}`} data-testid="fight-style-status">
                      {fightStyle === 'architect' && !autoActive && <span className="mr-2 text-amber-200">{pick6(language, FIGHT_TEXT.architectPhase).replace('{n}', String(mechanic.architectPhase + 1))}</span>}
                      {st.text}
                    </div>
                  );
                })()}
                {breachOn && <div className="absolute top-3 left-3 w-64 rounded-lg border border-fuchsia-400/35 bg-slate-950/80 p-2 pointer-events-none">
                  <div className="flex items-center justify-between mb-1">
                    <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-fuchsia-300 font-semibold">
                      <Keyboard className="w-3 h-3" /> {l('Breach Sequence', 'İhlal Dizisi', 'Sequência de Invasão', 'Secuencia de Brecha', 'Последовательность взлома')}
                    </span>
                    <span className="text-[10px] text-slate-300">
                      {breachSequence ? l('optional', 'isteğe bağlı', 'opcional', 'opcional', 'необязательно') : l('idle', 'bekliyor', 'ocioso', 'inactivo', 'ожидание')}
                    </span>
                  </div>

                  {breachSequence ? (
                    <>
                      <div className="flex items-center gap-1.5 mb-1">
                        {breachSequence.sequence.map((key, index) => {
                          const done = index < breachSequence.progress;
                          const active = index === breachSequence.progress;
                          return (
                            <span
                              key={`${breachSequence.id}-${key}-${index}`}
                              className={`w-8 h-8 rounded-md border text-center leading-8 font-mono text-sm ${
                                done
                                  ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                                  : active
                                    ? 'bg-fuchsia-500/25 border-fuchsia-300 text-fuchsia-100'
                                    : 'bg-slate-800/90 border-slate-600 text-slate-300'
                              }`}
                            >
                              {key}
                            </span>
                          );
                        })}
                      </div>
                      <p className="text-[10px] text-cyan-300/85">
                        {l(
                          `No time limit. Reward: +${TIME_BONUS_ON_BREACH}s and +${WEAK_SPOT_BONUS_ON_BREACH} weak spots.`,
                          `Süre sınırı yok. Ödül: +${TIME_BONUS_ON_BREACH}sn ve +${WEAK_SPOT_BONUS_ON_BREACH} zayıf nokta.`,
                          `Sem limite de tempo. Recompensa: +${TIME_BONUS_ON_BREACH}s e +${WEAK_SPOT_BONUS_ON_BREACH} pontos fracos.`,
                          `Sin limite de tiempo. Recompensa: +${TIME_BONUS_ON_BREACH}s y +${WEAK_SPOT_BONUS_ON_BREACH} puntos debiles.`,
                          `Без лимита времени. Награда: +${TIME_BONUS_ON_BREACH}с и +${WEAK_SPOT_BONUS_ON_BREACH} слабых точки.`,
                        )}
                      </p>
                    </>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      {l(
                        `Optional prompt appears periodically. Complete it for Overclock, +${TIME_BONUS_ON_BREACH}s, and +${WEAK_SPOT_BONUS_ON_BREACH} weak spots.`,
                        `İsteğe bağlı komut belli aralıklarla gelir. Tamamlarsan Overclock, +${TIME_BONUS_ON_BREACH}sn ve +${WEAK_SPOT_BONUS_ON_BREACH} zayıf nokta kazanırsın.`,
                        `O comando opcional aparece periodicamente. Complete-o para ganhar Overclock, +${TIME_BONUS_ON_BREACH}s e +${WEAK_SPOT_BONUS_ON_BREACH} pontos fracos.`,
                        `La secuencia opcional aparece periodicamente. Completala para ganar Overclock, +${TIME_BONUS_ON_BREACH}s y +${WEAK_SPOT_BONUS_ON_BREACH} puntos debiles.`,
                        `Дополнительная последовательность появляется периодически. Завершите её, чтобы получить Overclock, +${TIME_BONUS_ON_BREACH}с и +${WEAK_SPOT_BONUS_ON_BREACH} слабых точки.`,
                      )}
                    </p>
                  )}
                </div>}

                <AnimatePresence>
                  {breachFeedback && (
                    <motion.div
                      className={`absolute top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-md border font-bold text-sm ${
                        breachFeedback === 'success'
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                          : 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                      }`}
                      initial={{ opacity: 0, y: -12, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    >
                      {breachFeedback === 'success'
                        ? l(
                          `SEQUENCE BREACHED! OVERCLOCK x${OVERCLOCK_MULTIPLIER.toFixed(2)} +${TIME_BONUS_ON_BREACH}s +${WEAK_SPOT_BONUS_ON_BREACH} WEAK SPOTS`,
                          `DİZİ AŞILDI! OVERCLOCK x${OVERCLOCK_MULTIPLIER.toFixed(2)} +${TIME_BONUS_ON_BREACH}sn +${WEAK_SPOT_BONUS_ON_BREACH} ZAYIF NOKTA`,
                          `SEQUÊNCIA CONCLUIDA! OVERCLOCK x${OVERCLOCK_MULTIPLIER.toFixed(2)} +${TIME_BONUS_ON_BREACH}s +${WEAK_SPOT_BONUS_ON_BREACH} PONTOS FRACOS`,
                          `SECUENCIA COMPLETADA! OVERCLOCK x${OVERCLOCK_MULTIPLIER.toFixed(2)} +${TIME_BONUS_ON_BREACH}s +${WEAK_SPOT_BONUS_ON_BREACH} PUNTOS DEBILES`,
                          `ВЗЛОМ УСПЕШЕН! ОВЕРКЛОК x${OVERCLOCK_MULTIPLIER.toFixed(2)} +${TIME_BONUS_ON_BREACH}с +${WEAK_SPOT_BONUS_ON_BREACH} СЛАБЫЕ ТОЧКИ`,
                        )
                        : l('SEQUENCE FAILED', 'DİZİ BAŞARISIZ', 'SEQUÊNCIA FALHOU', 'SECUENCIA FALLIDA', 'ПОСЛЕДОВАТЕЛЬНОСТЬ ПРОВАЛЕНА')}
                    </motion.div>
                  )}
                </AnimatePresence>
                
                <div className="absolute bottom-4 left-0 right-0 px-3 text-center">
                  {/* The fight's rule: light text on a dark strip, so it reads on red bosses too. */}
                  <motion.p 
                    className="mx-auto w-fit max-w-full rounded bg-slate-950/70 px-2 py-0.5 text-sm font-bold uppercase tracking-widest text-slate-100"
                    style={{ textShadow: `0 0 8px ${currentBoss.color}` }}
                    animate={{ opacity: [0.8, 1, 0.8] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                  >
                    {autoActive ? pick6(language, FIGHT_TEXT.autoRunning) : fightStyle !== 'classic' && mechanic.current ? pick6(language, FIGHT_STYLE_TEXT[mechanic.current].hint) : l(
                      `Click anywhere - Hit yellow targets for ${weakSpotMultiplier.toFixed(1)}x! | Optional breach (no timer): OVERCLOCK +${TIME_BONUS_ON_BREACH}s +${WEAK_SPOT_BONUS_ON_BREACH} weak spots`,
                      `Herhangi bir yere tıkla - sarı hedeflerde ${weakSpotMultiplier.toFixed(1)}x! | İsteğe bağlı ihlal (süresiz): OVERCLOCK +${TIME_BONUS_ON_BREACH}sn +${WEAK_SPOT_BONUS_ON_BREACH} zayıf nokta`,
                      `Clique em qualquer lugar. Acerte os alvos amarelos para ${weakSpotMultiplier.toFixed(1)}x! | Invasão opcional (sem timer): OVERCLOCK +${TIME_BONUS_ON_BREACH}s +${WEAK_SPOT_BONUS_ON_BREACH} pontos fracos`,
                      `Haz clic en cualquier lugar. Golpea los objetivos amarillos para ${weakSpotMultiplier.toFixed(1)}x! | Brecha opcional (sin temporizador): OVERCLOCK +${TIME_BONUS_ON_BREACH}s +${WEAK_SPOT_BONUS_ON_BREACH} puntos debiles`,
                      `Нажимайте где угодно. Попадайте по жёлтым целям для ${weakSpotMultiplier.toFixed(1)}x! | Доп. взлом (без таймера): ОВЕРКЛОК +${TIME_BONUS_ON_BREACH}с +${WEAK_SPOT_BONUS_ON_BREACH} слабые точки`,
                    )}
                  </motion.p>
                </div>
              </div>
            </div>
          )}
          
          {phase === 'victory' && (
            <div className="p-8 text-center space-y-6">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", duration: 0.8 }}
              >
                <img src={getUiIcon('achievements')} alt="" className="mx-auto h-28 w-28" />
              </motion.div>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-bold text-emerald-400">{storyFight ? pick6(language, BOSS_VICTORY_TITLE) : l('FIREWALL BREACHED!', 'GÜVENLİK AŞILDI!', 'FIREWALL ROMPIDO!', '¡FIREWALL ROTO!', 'ФАЙРВОЛ ВЗЛОМАН!')}</h2>
                <p className="text-muted-foreground">
                  {l(
                    `${currentBossName} defeated in ${clicks} clicks`,
                    `${currentBossName}, ${clicks} tıklamada yenildi`,
                    `${currentBossName} foi derrotado em ${clicks} cliques`,
                    `${currentBossName} fue derrotado en ${clicks} clics`,
                    `${currentBossName} побежден за ${clicks} кликов`,
                  )}
                </p>
              </div>
              
              <motion.div
                className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-6"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                <p className="text-sm text-muted-foreground mb-2">{l('Prestige Reward', 'Prestij Ödülü', 'Recompensa de Prestígio', 'Recompensa de Prestigio', 'Награда престижа')}</p>
                <p className="text-4xl font-bold text-emerald-400">+{victoryPrestige}</p>
                <p className="text-sm text-cyan-400 mt-2">
                  {storyFight ? storyNextLine : l(
                    `Ascending to Level ${ascensionLevel + 2}!`,
                    `${ascensionLevel + 2}. seviyeye yükseliyorsun!`,
                    `Ascendendo para o Nível ${ascensionLevel + 2}!`,
                    `Ascendiendo al Nivel ${ascensionLevel + 2}!`,
                    `Возвышение до уровня ${ascensionLevel + 2}!`,
                  )}
                </p>
              </motion.div>
              
              <Button
                onClick={handleVictory}
                className="df-btn-main df-c-green h-12 w-full text-base"
                data-testid="button-claim-victory"
              >
                <Trophy className="w-5 h-5 mr-2" />
                {storyFight ? pick6(language, BREACH_CLAIM_BUTTON) : l('CLAIM REWARDS & ASCEND', 'ÖDÜLLERİ AL VE YÜKSEL', 'RESGATAR RECOMPENSAS E ASCENDER', 'RECLAMAR RECOMPENSAS Y ASCENDER', 'ЗАБРАТЬ НАГРАДЫ И ВОЗНЕСТИСЬ')}
              </Button>
            </div>
          )}
          
          {phase === 'defeat' && (
            <div className="p-8 text-center space-y-6">
              <motion.div
                initial={{ scale: 1.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                <Skull className="w-24 h-24 mx-auto text-red-500" />
              </motion.div>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-bold text-red-400">{l('HACK FAILED!', 'SALDIRI BAŞARISIZ!', 'HACK FALHOU!', '¡HACK FALLÓ!', 'ВЗЛОМ ПРОВАЛЕН!')}</h2>
                <p className="text-muted-foreground">
                  {l(
                    `${currentBossName} resisted your attack`,
                    `${currentBossName} saldırına direndi`,
                    `${currentBossName} resistiu ao seu ataque`,
                    `${currentBossName} resistio tu ataque`,
                    `${currentBossName} отразил вашу атаку`,
                  )}
                </p>
              </div>
              
              {isFinale ? (
                <p className="text-sm text-cyan-300" data-testid="finale-defeat-note">
                  {pick6(language, [
                    'No penalty. Each failed attempt weakens the Core for the next try.',
                    'Ceza yok. Her başarısız deneme bir sonraki deneme için Çekirdeği zayıflatır.',
                    'Sem penalidade. Cada tentativa falha enfraquece o Núcleo para a próxima.',
                    'Sin penalización. Cada intento fallido debilita el Núcleo para el siguiente.',
                    'Без штрафа. Каждая неудачная попытка ослабляет Ядро для следующей.',
                    '没有惩罚。每次失败都会削弱核心，下次更容易。',
                  ])}
                </p>
              ) : (
              <motion.div
                className="bg-red-500/10 border border-red-500/30 rounded-lg p-6"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                <div className="flex items-center justify-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                   <p className="text-sm text-amber-400">{pick6(language, ['If you accept', 'Kabul edersen', 'Se aceitar', 'Si aceptas', 'Если принять', '如果接受'])}</p>
                  </div>
                 <p className="text-sm text-muted-foreground mb-2">{pick6(language, [
                   `You keep ${keptPercent}% of the prestige (${100 - keptPercent}% lost)`,
                   `Prestijin %${keptPercent}'ini korursun (%${100 - keptPercent} kaybolur)`,
                   `Você mantém ${keptPercent}% do prestígio (${100 - keptPercent}% perdido)`,
                   `Conservas el ${keptPercent}% del prestigio (se pierde el ${100 - keptPercent}%)`,
                   `Вы сохраняете ${keptPercent}% престижа (${100 - keptPercent}% теряется)`,
                   `保留 ${keptPercent}% 声望（损失 ${100 - keptPercent}%）`,
                 ])}</p>
                 <p className="text-3xl font-bold text-amber-400">+{penaltyPrestige}</p>
                 <p className="text-xs text-muted-foreground mt-3">
                   {storyFight ? `${pick6(language, BOSS_DEFEAT_NOTE)} ${storyNextLine}` : pick6(language, [
                     `You still reach ascension ${ascensionLevel + 1}, but get no loot box.`,
                     `Yine de ${ascensionLevel + 1}. yükselişe ulaşırsın, ama ganimet kutusu yok.`,
                     `Você ainda chega à ascensão ${ascensionLevel + 1}, mas sem caixa de recompensa.`,
                     `Aun así llegas a la ascensión ${ascensionLevel + 1}, pero sin caja de botín.`,
                     `Вы всё равно достигаете вознесения ${ascensionLevel + 1}, но без лутбокса.`,
                     `你仍会达到第 ${ascensionLevel + 1} 次飞升，但没有战利品箱。`,
                   ])}
                 </p>
                 {!storyFight && <p className="text-xs text-cyan-400 mt-1">
                   {l('Run resets - try again to break through!', 'Koşu sıfırlanır - yeniden dene ve aş!', 'A run reinicia. Tente de novo para romper a defesa!', 'La partida se reinicia. Vuelve a intentarlo para romper la defensa!', 'Забег будет сброшен — попробуйте снова, чтобы прорваться!')}
                  </p>}
              </motion.div>
              )}

              {!isFinale && retriesLeft > 0 && (
                <div className="space-y-3">
                  {assistToggle}
{autoToggle}
                  <Button
                    onClick={handleRetry}
                    className="w-full text-white font-bold py-6"
                    style={{ backgroundColor: currentBoss.color }}
                    data-testid="button-retry-boss"
                  >
                    <Zap className="w-5 h-5 mr-2" />
                    {pick6(language, [
                      `RETRY THE SAME BOSS (${retriesLeft} left)`,
                      `AYNI BOSSU TEKRAR DENE (${retriesLeft} hak)`,
                      `TENTAR DE NOVO (${retriesLeft} restante)`,
                      `REINTENTAR (${retriesLeft} restante)`,
                      `ПОВТОРИТЬ БОЙ (осталось ${retriesLeft})`,
                      `重试同一 Boss（剩余 ${retriesLeft} 次）`,
                    ])}
                  </Button>
                </div>
              )}
              
              <Button
                onClick={handleDefeat}
                className="df-btn-main df-c-amber h-12 w-full text-base"
                data-testid="button-accept-defeat"
              >
                <RotateCcw className="w-5 h-5 mr-2" />
                 {l('ACCEPT & RESTART RUN', 'KABUL ET VE YENİDEN BAŞLA', 'ACEITAR E REINICIAR RUN', 'ACEPTAR Y REINICIAR PARTIDA', 'ПРИНЯТЬ И ПЕРЕЗАПУСТИТЬ ЗАБЕГ')}
              </Button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function RotateCcw(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
      <path d="M3 3v5h5"/>
    </svg>
  );
}

