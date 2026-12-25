// v1.05 new flow: the quest system that replaces the tutorial, the Next goal card and the contracts.
//
// Rules (see /mnt/project-files/datafall/v1.05-yeni-akis/):
// - A quest is done when the GAME STATE says so (counts, amounts), never when a button is pressed. A player who
//   reaches a step another way, or loads an old save, completes it at once.
// - Quests already true when a save loads are marked done WITHOUT reward (primeQuestsOnLoad).
// - Only one quest is "active" (the first open one in the chain): it alone gets ARIA's line and the highlight.
// - Run 0 (layer 1) has a guided chain. Every later layer has the "break the layer" goal plus a few side goals
//   whose crypto reward is a share of the layer's cost, capped at the crypto still missing, never repeatable.
//
// Pure functions only (no React, no useGame import): the sim and tools/save-check can run them.
import type { Language } from "./i18n";
import { pick6, type L6 } from "./bossVariants";
import { QUEST_TEXT, TEASER_TEXT } from "./questText";
import { ROOM_GRID_TEXT } from "./roomGridText";
import { ROOM_GRID_UNLOCK_ASCENSION } from "./roomGrid";
import { AUTO_SELL_AFTER_MANUAL_SELLS, CLICK_TAB_MINERS, MINING_TAB_BOTNETS, MINING_TAB_DATA_PER_SECOND } from "./firstHour";
import { SIGNAL_LAYER } from "./story";

// ---- Snapshot of the game state the quests read ----

export interface QuestSnapshot {
  totalAscensions: number;
  totalClicks: number;
  /** Converts done by hand (stats.manualSells). The first one switches on pay-with-data (firstHour.ts). */
  manualSells: number;
  /** story.layerSeconds: play time of the layers broken so far (index = layer - 1, 0 = unknown). */
  layerSeconds?: readonly number[];
  data: number;
  credits: number;
  crypto: number;
  dataPerSecond: number;
  cryptoPerSecond: number;
  /** Crypto needed to break the current layer (getAscensionCost(totalAscensions)). */
  layerCost: number;
  /** Owned count by upgrade id (this run). */
  owned: Record<string, number>;
  /** v1.05 Room Grid (lib/roomGrid.ts): live links, and machines on a Core tap with 2+ links. Missing = 0. */
  grid?: { liveLinks: number; tapWithLinks: number };
}

export const DATA_MACHINE_IDS = ["data_miner_v1", "data_miner_v2", "botnet_node", "darknet_relay", "quantum_server", "photonic_array", "ai_core", "drone_hive", "neural_network", "orbital_uplink", "singularity_nexus", "overclock_core"];
export const MINING_RIG_IDS = ["crypto_rig_basic", "gpu_stack_rig", "crypto_rig_advanced", "blockchain_validator", "crypto_farm", "defi_engine", "quantum_miner", "cryo_hash_vault", "mining_datacenter", "overclock_rig"];
const count = (s: QuestSnapshot, id: string) => s.owned[id] ?? 0;
const sumOwned = (s: QuestSnapshot, ids: string[]) => ids.reduce((n, id) => n + count(s, id), 0);

// ---- Rewards ----

export type QuestReward = { data?: number; credits?: number; crypto?: number };

/**
 * Crypto rewards of the side goals on layers 2+, as a share of the layer's cost (review 2: about 25-30% per run
 * keeps today's pace; each 10% shortens a run by only ~3-5%). The economy thread tunes these.
 */
export const QUEST_REWARD_SHARES = { build: 0.08, mine: 0.1, halfway: 0.08, signal: 0.25 } as const;

/** Crypto paid by a quest can never push the player past the layer cost (that would raise the overshoot bonus). */
export const capCryptoReward = (s: QuestSnapshot, crypto: number): number =>
  Math.max(0, Math.min(Math.floor(crypto), Math.floor(s.layerCost - s.crypto)));

// ---- Quest definitions ----

/** UI element a quest points at (same strings as the old tutorialHighlight). */
export type QuestTarget = "core" | "upgrades" | "click_tab" | "crypto_tab" | "sell_button" | "ascend_button" | "arrange_button" | null;

export interface QuestDef {
  /** Stable id; layer quests carry their layer (`l3_build`) so each layer has its own. */
  id: string;
  kind: "main" | "side";
  text: L6;
  /** ARIA's line while the quest is active (main chain only). */
  aria?: L6;
  /** Optional state-dependent ARIA line; overrides `aria` when it returns non-undefined. */
  ariaFor?: (s: QuestSnapshot) => L6 | undefined;
  target: QuestTarget;
  /** Optional state-dependent target; overrides `target` when it returns non-undefined. */
  targetFor?: (s: QuestSnapshot) => QuestTarget | undefined;
  done: (s: QuestSnapshot) => boolean;
  /** Current / needed, for the progress bar. */
  progress?: (s: QuestSnapshot) => [number, number];
  reward?: (s: QuestSnapshot) => QuestReward;
}

const needsConvert = (s: QuestSnapshot): QuestTarget | undefined => (s.manualSells < AUTO_SELL_AFTER_MANUAL_SELLS ? "sell_button" : undefined);

const fill = (text: L6, values: Record<string, string | number>): L6 =>
  text.map(t => Object.entries(values).reduce((acc, [k, v]) => acc.split(`{${k}}`).join(String(v)), t)) as L6;

const T = QUEST_TEXT;

/** Thresholds of the layer-1 chain (economy thread may tune them). */
// clickTabMiners / miningDataPerSecond come from the tab gates in lib/firstHour.ts (economy part): the quest only
// shows the way there; it is done when the unlock is owned, however it came.
export const FIRST_LAYER = { clicks: 10, miners: 3, nodes: 5, clickTabMiners: CLICK_TAB_MINERS, botnets: MINING_TAB_BOTNETS, miningDataPerSecond: MINING_TAB_DATA_PER_SECOND, rigs: 3 } as const;

// Layer 1: one guided chain from the first click to the first breach.
const FIRST_LAYER_CHAIN: QuestDef[] = [
  { id: "l1_click", kind: "main", text: fill(T.click, { n: FIRST_LAYER.clicks }), aria: T.ariaClick, target: "core",
    done: s => s.totalClicks >= FIRST_LAYER.clicks, progress: s => [Math.min(s.totalClicks, FIRST_LAYER.clicks), FIRST_LAYER.clicks],
    reward: () => ({ data: 20 }) },
  { id: "l1_miner", kind: "main", text: fill(T.miners, { n: FIRST_LAYER.miners }), aria: T.ariaMiner, target: "upgrades",
    done: s => count(s, "data_miner_v1") >= FIRST_LAYER.miners, progress: s => [Math.min(count(s, "data_miner_v1"), FIRST_LAYER.miners), FIRST_LAYER.miners],
    reward: () => ({ data: 60 }) },
  // Done by one Convert (not by the passive trickle): that first sale is what switches on pay-with-data, so
  // later Nodes prices (rigs) are paid from data automatically. Old saves past layer 1 never see this quest.
  { id: "l1_nodes", kind: "main", text: T.nodes, aria: T.ariaNodes, target: "sell_button",
    done: s => s.manualSells >= AUTO_SELL_AFTER_MANUAL_SELLS,
    reward: () => ({ credits: 10 }) },
  { id: "l1_click_tab", kind: "main", text: fill(T.clickTab, { n: FIRST_LAYER.clickTabMiners }), aria: T.ariaClickTab, target: "upgrades",
    done: s => count(s, "unlock_click_upgrades") > 0,
    progress: s => [Math.min(count(s, "data_miner_v1"), FIRST_LAYER.clickTabMiners), FIRST_LAYER.clickTabMiners] },
  { id: "l1_override", kind: "main", text: T.override, aria: T.ariaOverride, target: "click_tab",
    done: s => count(s, "manual_override") > 0, reward: () => ({ data: 150 }) },
  { id: "l1_botnet", kind: "main", text: T.botnet, aria: T.ariaBotnet, target: "upgrades",
    done: s => count(s, "botnet_node") >= FIRST_LAYER.botnets, reward: () => ({ data: 1000 }) },
  { id: "l1_mining", kind: "main", text: fill(T.mining, { n: FIRST_LAYER.miningDataPerSecond }), aria: T.ariaMining, target: "upgrades",
    done: s => count(s, "unlock_crypto_mining") > 0, reward: () => ({ credits: 100 }),
    progress: s => [Math.min(Math.floor(s.dataPerSecond), FIRST_LAYER.miningDataPerSecond), FIRST_LAYER.miningDataPerSecond] },
  // Rigs cost Nodes. After one hand Convert, purchases pay with data on their own; before it, point at Convert.
  { id: "l1_rig", kind: "main", text: T.rig, aria: T.ariaRig, target: "crypto_tab", targetFor: needsConvert,
    done: s => sumOwned(s, MINING_RIG_IDS) > 0 },
  { id: "l1_rigs", kind: "main", text: fill(T.rigs, { n: FIRST_LAYER.rigs }), aria: T.ariaRigs, target: "crypto_tab", targetFor: needsConvert,
    done: s => sumOwned(s, MINING_RIG_IDS) >= FIRST_LAYER.rigs, progress: s => [Math.min(sumOwned(s, MINING_RIG_IDS), FIRST_LAYER.rigs), FIRST_LAYER.rigs],
    reward: s => ({ crypto: capCryptoReward(s, s.layerCost * 0.1) }) },
  { id: "l1_breach", kind: "main", text: T.fillLayer, aria: T.ariaFill, target: "ascend_button",
    done: s => s.crypto >= s.layerCost, progress: s => [Math.min(s.crypto, s.layerCost), s.layerCost] },
];

/** Room Grid intro: layer 3 teaches links, layer 4 the Core taps. Done by the layout, however it came about. */
export const ROOM_GRID_QUESTS = { links: 3, rewardShare: 0.06 } as const;
const roomGridQuests = (layer: number): QuestDef[] => {
  const totalAscensions = layer - 1;
  if (totalAscensions === ROOM_GRID_UNLOCK_ASCENSION) {
    const n = ROOM_GRID_QUESTS.links;
    return [{ id: `l${layer}_grid_links`, kind: "main", text: fill(ROOM_GRID_TEXT.questLinks, { n }), aria: ROOM_GRID_TEXT.ariaLinks, target: "arrange_button",
      done: s => (s.grid?.liveLinks ?? 0) >= n, progress: s => [Math.min(s.grid?.liveLinks ?? 0, n), n],
      reward: s => ({ crypto: capCryptoReward(s, s.layerCost * ROOM_GRID_QUESTS.rewardShare) }) }];
  }
  if (totalAscensions === ROOM_GRID_UNLOCK_ASCENSION + 1) {
    return [{ id: `l${layer}_grid_tap`, kind: "main", text: ROOM_GRID_TEXT.questTap, aria: ROOM_GRID_TEXT.ariaTap, target: "arrange_button",
      done: s => (s.grid?.tapWithLinks ?? 0) >= 1,
      reward: s => ({ crypto: capCryptoReward(s, s.layerCost * ROOM_GRID_QUESTS.rewardShare) }) }];
  }
  return [];
};

/** New flow: on layer 1 no Network Event starts before this quest is done (useGame's event tick). */
export const FIRST_EVENT_AFTER_QUEST = "l1_botnet";

/** Layers 2+: side goals scale with the run (machines reset each run, so counts are run-local). */
const layerQuests = (layer: number): QuestDef[] => {
  const build = 10 + 5 * Math.min(layer, 10);
  const rigs = 3 + Math.min(layer, 12);
  const quests: QuestDef[] = [
    { id: `l${layer}_build`, kind: "side", text: fill(T.sideBuild, { n: build }), target: "upgrades",
      done: s => sumOwned(s, DATA_MACHINE_IDS) >= build, progress: s => [Math.min(sumOwned(s, DATA_MACHINE_IDS), build), build],
      reward: s => ({ crypto: capCryptoReward(s, s.layerCost * QUEST_REWARD_SHARES.build) }) },
    { id: `l${layer}_mine`, kind: "side", text: fill(T.sideMine, { n: rigs }), target: "crypto_tab",
      done: s => sumOwned(s, MINING_RIG_IDS) >= rigs, progress: s => [Math.min(sumOwned(s, MINING_RIG_IDS), rigs), rigs],
      reward: s => ({ crypto: capCryptoReward(s, s.layerCost * QUEST_REWARD_SHARES.mine) }) },
    { id: `l${layer}_halfway`, kind: "side", text: T.sideHalfway, target: null,
      done: s => s.crypto >= s.layerCost / 2, progress: s => [Math.min(s.crypto, s.layerCost / 2), s.layerCost / 2],
      reward: s => ({ crypto: capCryptoReward(s, s.layerCost * QUEST_REWARD_SHARES.halfway) }) },
    ...roomGridQuests(layer),
    { id: `l${layer}_breach`, kind: "main", text: T.fillLayer, aria: layer === 2 ? T.ariaLayer2 : T.ariaLayer, target: "ascend_button",
      ariaFor: layer === 2 ? ariaWithLayer1Time : undefined,
      done: s => s.crypto >= s.layerCost, progress: s => [Math.min(s.crypto, s.layerCost), s.layerCost] },
  ];
  // Layer 9 (the longest run of chapter 1): the signal scene promises ARIA's cache, so halfway pays big and comes first.
  if (layer !== SIGNAL_LAYER) return quests;
  const signal: QuestDef = { id: `l${layer}_signal`, kind: "side", text: T.sideSignal, target: null,
    done: s => s.crypto >= s.layerCost / 2, progress: s => [Math.min(s.crypto, s.layerCost / 2), s.layerCost / 2],
    reward: s => ({ crypto: capCryptoReward(s, s.layerCost * QUEST_REWARD_SHARES.signal) }) };
  return [signal, ...quests.filter(q => q.id !== `l${layer}_halfway`)];
};

/** "9:42" (or "1:02:05"). */
export const formatClock = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

/** Run 2: ARIA says how long layer 1 took, so the faster second run is felt (plan: "layer 2 broke 2.8x faster"). */
const ariaWithLayer1Time = (s: QuestSnapshot): L6 | undefined => {
  const first = s.layerSeconds?.[0] ?? 0;
  return first > 0 ? fill(T.ariaLayer2Timed, { time: formatClock(first) }) : undefined;
};

/** Layer being broken now: 1 + ascensions. Past 50 the Abyss keeps counting (layer 51, 52, ...). */
export const getCurrentLayer = (totalAscensions: number): number => Math.max(0, Math.floor(totalAscensions)) + 1;

/** Every quest of the current layer, in order. */
export const getLayerQuests = (totalAscensions: number): QuestDef[] => {
  const layer = getCurrentLayer(totalAscensions);
  return layer === 1 ? FIRST_LAYER_CHAIN : layerQuests(layer);
};

export interface QuestView {
  def: QuestDef;
  /** ARIA's line now (def.ariaFor, else def.aria). */
  aria?: L6;
  /** Where the hint points now (def.targetFor, else def.target). */
  target: QuestTarget;
  done: boolean;
  /** True now in the game state (it may not be paid yet). */
  met: boolean;
  progress: [number, number] | null;
  /** Reward it would pay now (crypto already capped). */
  reward: QuestReward | null;
}

export interface QuestBoard {
  /** The one quest that talks and points (first open main quest). */
  active: QuestView | null;
  /** Open side goals, at most 2, shown under the active quest. */
  side: QuestView[];
  /** Quests met in the game state but not marked done yet: pay these. */
  toComplete: QuestDef[];
}

export const getQuestBoard = (s: QuestSnapshot, questsDone: string[]): QuestBoard => {
  const quests = getLayerQuests(s.totalAscensions);
  const views: QuestView[] = quests.map(def => ({ def, aria: def.ariaFor?.(s) ?? def.aria, target: def.targetFor?.(s) ?? def.target, done: questsDone.includes(def.id), met: def.done(s), progress: def.progress?.(s) ?? null, reward: def.reward?.(s) ?? null }));
  const toComplete = views.filter(v => v.met && !v.done).map(v => v.def);
  const open = views.filter(v => !v.done && !v.met);
  const active = open.find(v => v.def.kind === "main") ?? null;
  const side = open.filter(v => v.def.kind === "side").slice(0, 2);
  return { active, side, toComplete };
};

/** Load rule: quests already true in a loaded save count as done without reward. */
export const primeQuestsOnLoad = (s: QuestSnapshot, questsDone: string[]): string[] => {
  const already = getLayerQuests(s.totalAscensions).filter(q => !questsDone.includes(q.id) && q.done(s)).map(q => q.id);
  return already.length ? [...questsDone, ...already] : questsDone;
};

/** Sum of the rewards of quests completed together (crypto capped once more over the whole batch). */
export const sumQuestRewards = (s: QuestSnapshot, quests: QuestDef[]): QuestReward => {
  const total = { data: 0, credits: 0, crypto: 0 };
  for (const q of quests) {
    const r = q.reward?.(s);
    if (!r) continue;
    total.data += r.data ?? 0;
    total.credits += r.credits ?? 0;
    total.crypto += r.crypto ?? 0;
  }
  total.crypto = capCryptoReward(s, total.crypto);
  return total;
};

export const getQuestText = (q: QuestDef, language: Language): string => pick6(language, q.text);
export const getQuestAria = (q: QuestView, language: Language): string | null => (q.aria ? pick6(language, q.aria) : null);

// ---- What the left panel shows (locked systems stay hidden) ----

export interface PanelReveal {
  /** Convert panel: from the Nodes step of layer 1 on. */
  convert: boolean;
  /** Prestige button: once there is prestige. */
  prestige: boolean;
  /** Tiles for systems that unlock by ascension: shown only when unlocked. */
  ascensionTiles: boolean;
}

export const getPanelReveal = (s: QuestSnapshot, questsDone: string[], prestige: number): PanelReveal => ({
  convert: s.totalAscensions > 0 || questsDone.includes("l1_miner") || s.credits > 0,
  prestige: s.totalAscensions > 0 || prestige > 0,
  ascensionTiles: s.totalAscensions > 0,
});

// ---- Teaser: one "???" for the next unlock, not a list ----

/** Next unlock after `totalAscensions` among the milestone levels, as "Layer N: ???" + one flavour line. */
export const getTeaser = (totalAscensions: number, milestoneLevels: number[], language: Language): string | null => {
  const next = milestoneLevels.filter(at => at > totalAscensions).sort((a, b) => a - b)[0];
  if (next === undefined) return null;
  const flavour = TEASER_TEXT[next] ?? TEASER_TEXT[0];
  // An unlock "at ascension N" opens when layer N is broken, i.e. on the way into layer N + 1.
  return pick6(language, fill(flavour, { layer: next }));
};

// ---- Building the snapshot from game state (loose types so the save loader, the page and the sim share it) ----

type ResourceLike = { amount?: number; perSecond?: number } | undefined;
export const makeQuestSnapshot = (input: {
  resources: Record<string, ResourceLike>;
  upgrades: ReadonlyArray<{ id: string; count?: number }>;
  totalAscensions: number;
  totalClicks: number;
  /** stats.manualSells; leave out where hand sales don't exist (the sim). */
  manualSells?: number;
  /** story.layerSeconds. */
  layerSeconds?: readonly number[];
  layerCost: number;
  grid?: { liveLinks: number; tapWithLinks: number };
}): QuestSnapshot => {
  const owned: Record<string, number> = {};
  for (const u of input.upgrades) owned[u.id] = u.count ?? 0;
  const amount = (k: string) => Number(input.resources[k]?.amount) || 0;
  return {
    totalAscensions: Math.max(0, Math.floor(input.totalAscensions || 0)),
    totalClicks: Number(input.totalClicks) || 0,
    manualSells: Number(input.manualSells) || 0,
    layerSeconds: input.layerSeconds,
    data: amount("data"),
    credits: amount("credits"),
    crypto: amount("crypto"),
    dataPerSecond: Number(input.resources.data?.perSecond) || 0,
    cryptoPerSecond: Number(input.resources.crypto?.perSecond) || 0,
    layerCost: input.layerCost,
    owned,
    grid: input.grid,
  };
};
