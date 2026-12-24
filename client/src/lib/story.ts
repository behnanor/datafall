// v1.05 new flow, foundation: the descent into the Core.
// The player breaks one layer per ascension: 50 layers in 5 chapters of 10, then the Core itself (the
// existing finale), then the Abyss (Endless). Chapters line up with the colour eras in colorEra.ts
// (floor(ascensions / 10)).
//
// Pure functions only (no React, no useGame import), so tools/save-check can run them on sample saves.
// Names live in storyText.ts.
import type { Language } from "./i18n";
import { pick6 } from "./bossVariants";
import type { L6 } from "./bossVariants";
import { ABYSS_NAME, BREACH_LABEL, CHAPTER_TEXT, CORE_TARGET_NAME, DEPTH_LABEL } from "./storyText";

export const LAYER_COUNT = 50; // same as FINALE_UNLOCK_ASCENSION in useGame.ts
export const LAYERS_PER_CHAPTER = 10;
export const CHAPTER_COUNT = LAYER_COUNT / LAYERS_PER_CHAPTER;

// v1.05 new flow: opening scene + quests replace the old tutorial, contracts and Next goal.
// Set false to get the old tutorial back (the `story` save slice is still written either way).
export const STORY_FLOW_ENABLED = true;

// ---- Chapters and layers ----

export interface Chapter {
  /** 1-based chapter number. */
  number: number;
  /** First and last layer of the chapter, 1-based (chapter 1 = layers 1-10). */
  firstLayer: number;
  lastLayer: number;
}

export const CHAPTERS: Chapter[] = Array.from({ length: CHAPTER_COUNT }, (_, i) => ({
  number: i + 1,
  firstLayer: i * LAYERS_PER_CHAPTER + 1,
  lastLayer: (i + 1) * LAYERS_PER_CHAPTER,
}));

const clampAsc = (totalAscensions: number): number =>
  Number.isFinite(totalAscensions) ? Math.max(0, Math.floor(totalAscensions)) : 0;

/** Chapter (1-5) that holds a layer (1-50). */
export const getChapterOfLayer = (layer: number): Chapter =>
  CHAPTERS[Math.min(CHAPTER_COUNT, Math.max(1, Math.ceil(layer / LAYERS_PER_CHAPTER))) - 1];

/** Chapter the player is in now: the one holding the layer they are breaking. Chapter 5 from asc 40 on, also past 50. */
export const getChapter = (totalAscensions: number): Chapter =>
  getChapterOfLayer(Math.min(LAYER_COUNT, clampAsc(totalAscensions) + 1));

export type StoryPosition =
  /** Breaking `layer` (1-50). `layersBroken` = ascensions so far. */
  | { kind: "layer"; chapter: Chapter; layer: number; layersBroken: number; isChapterEnd: boolean }
  /** All 50 layers broken, the finale (the Core itself) is next. */
  | { kind: "core"; layersBroken: number }
  /** Finale won: Endless. `depth` matches getEndlessDepth in useGame.ts. */
  | { kind: "abyss"; depth: number; layersBroken: number };

export const getStoryPosition = (totalAscensions: number, finaleCompleted: boolean): StoryPosition => {
  const asc = clampAsc(totalAscensions);
  if (asc < LAYER_COUNT) {
    const layer = asc + 1;
    const chapter = getChapterOfLayer(layer);
    return { kind: "layer", chapter, layer, layersBroken: asc, isChapterEnd: layer === chapter.lastLayer };
  }
  if (!finaleCompleted) return { kind: "core", layersBroken: LAYER_COUNT };
  return { kind: "abyss", depth: asc - LAYER_COUNT, layersBroken: LAYER_COUNT };
};

/**
 * True when the ascension the player is about to make ends a chapter (layer 10, 20, 30, 40, 50).
 * The boss shown then is announced with the chapter's bossName (BossEncounter keeps its fight).
 */
export const isChapterBossAscension = (totalAscensions: number): boolean => {
  const pos = getStoryPosition(totalAscensions, false);
  return pos.kind === "layer" && pos.isChapterEnd;
};

// ---- Chapter scenes ----

/** Id in `chaptersSeen` of the scene after layer 50 (all layers broken, the Core is next). Chapters use 1-5. */
export const CORE_SCENE_ID = CHAPTER_COUNT + 1;
/** Id in `chaptersSeen` of the layer 9 scene (ARIA's signal, before the first chapter boss). */
export const SIGNAL_SCENE_ID = CHAPTER_COUNT + 2;
/** The layer the signal scene and its big quest belong to. */
export const SIGNAL_LAYER = 9;
/** How many layers keep their play time in `story.layerSeconds` (enough for the layer 2 / layer 9 lines). */
export const TIMED_LAYERS = 10;

/**
 * Scene the player has not seen yet for where they are now: the intro of chapter 2-5 (it also closes the chapter
 * before), or the Core scene once all 50 layers are broken. Chapter 1 has none: the opening scene is its intro.
 * Nothing in the Abyss. Works from the saved state, so a scene that was cut off (quit, crash) shows on the next
 * load, and "Watch the story again" (chaptersSeen = []) shows the current chapter's scene once more.
 */
export const getPendingStoryScene = (totalAscensions: number, finaleCompleted: boolean, chaptersSeen: readonly number[]): number | null => {
  const pos = getStoryPosition(totalAscensions, finaleCompleted);
  const id = pos.kind === "core" ? CORE_SCENE_ID
    : pos.kind === "layer" && pos.layer === SIGNAL_LAYER ? SIGNAL_SCENE_ID
      : pos.kind === "layer" && pos.chapter.number >= 2 ? pos.chapter.number : null;
  return id !== null && !chaptersSeen.includes(id) ? id : null;
};

// ---- Names ----

/** Main button and its window title ("BREACH" / "KIR"). Stats, achievements and Steam keep "Ascension". */
export const getBreachLabel = (language: Language): string => pick6(language, BREACH_LABEL);
/** "Depth 3 / 50", shown next to the main button. Past 50 the Abyss depth counts on (Endless). */
export const formatDepth = (pos: StoryPosition, language: Language): string =>
  pick6(language, DEPTH_LABEL)
    .replace("{depth}", String(pos.kind === "abyss" ? pos.depth : pos.layersBroken))
    .replace("{total}", pos.kind === "abyss" ? "∞" : String(LAYER_COUNT));

/** All 6 names of the chapter boss for a chapter-ending ascension (BossEncounter needs every language). */
export const getChapterBossText = (totalAscensions: number): L6 => CHAPTER_TEXT[getChapter(totalAscensions).number - 1].bossName;

export const getChapterName = (chapter: Chapter, language: Language): string =>
  pick6(language, CHAPTER_TEXT[chapter.number - 1].name);
export const getChapterTagline = (chapter: Chapter, language: Language): string =>
  pick6(language, CHAPTER_TEXT[chapter.number - 1].tagline);
export const getChapterBossName = (chapter: Chapter, language: Language): string =>
  pick6(language, CHAPTER_TEXT[chapter.number - 1].bossName);
export const getLayerName = (layer: number, language: Language): string => {
  const chapter = getChapterOfLayer(layer);
  const index = Math.min(LAYERS_PER_CHAPTER, Math.max(1, layer - chapter.firstLayer + 1)) - 1;
  return pick6(language, CHAPTER_TEXT[chapter.number - 1].layers[index]);
};
/** Name of what the player is breaking now: a layer, the Core, or the Abyss. */
export const getTargetName = (pos: StoryPosition, language: Language): string =>
  pos.kind === "layer" ? getLayerName(pos.layer, language) : pick6(language, pos.kind === "core" ? CORE_TARGET_NAME : ABYSS_NAME);

// ---- Save slice ----

export const STORY_VERSION = 1;

export interface StoryState {
  version: number;
  /** false only for a brand new save: the opening scene plays once. */
  openingDone: boolean;
  /** Chapter numbers whose intro scene was already shown. */
  chaptersSeen: number[];
  /** Quest ids already paid out (or found already true on load, so never paid). */
  questsDone: string[];
  /** The demo's end-of-chapter scene was shown (demo only; the full game ignores it). */
  demoCliffhangerSeen: boolean;
  /** Play time in seconds of each broken layer, index = layer - 1, first TIMED_LAYERS layers only (0 = unknown). */
  layerSeconds: number[];
  /** One-time room tips already shown (ROOM_HINT_IDS). */
  hintsSeen: string[];
}

/** One-time room tips of the new flow (Game.tsx shows them when they're needed). */
export const ROOM_HINT_IDS = ["right_click", "camera"] as const;
export type RoomHintId = (typeof ROOM_HINT_IDS)[number];

export const INITIAL_STORY: StoryState = {
  version: STORY_VERSION,
  openingDone: false,
  chaptersSeen: [],
  questsDone: [],
  demoCliffhangerSeen: false,
  layerSeconds: [],
  hintsSeen: [],
};

/** Keeps the play time of a layer the player just broke (layers past TIMED_LAYERS are not kept). */
export const recordLayerSeconds = (story: StoryState, layer: number, seconds: number): StoryState => {
  if (!Number.isInteger(layer) || layer < 1 || layer > TIMED_LAYERS || !(seconds > 0)) return story;
  const next = story.layerSeconds.slice(0, TIMED_LAYERS);
  while (next.length < layer) next.push(0);
  next[layer - 1] = Math.round(seconds);
  return { ...story, layerSeconds: next };
};

/** How many times faster `layer` broke than the layer before it, or null when either time is unknown. */
export const getLayerSpeedup = (story: StoryState, layer: number): number | null => {
  const now = story.layerSeconds[layer - 1] ?? 0;
  const before = story.layerSeconds[layer - 2] ?? 0;
  return now > 0 && before > 0 ? before / now : null;
};

/** What migrateStory needs from the rest of the save. */
export interface StoryLoadContext {
  totalAscensions: number;
  totalClicks: number;
  /** Any upgrade with count > 0 in the save. */
  ownsAnyUpgrade: boolean;
}

/** Old save with any progress: such players never see the opening scene. */
export const hasRealProgress = (ctx: StoryLoadContext): boolean =>
  clampAsc(ctx.totalAscensions) > 0 || (Number(ctx.totalClicks) || 0) > 0 || ctx.ownsAnyUpgrade;

const uniqueInts = (value: unknown, min: number, max: number): number[] =>
  Array.isArray(value)
    ? Array.from(new Set(value.filter((n): n is number => typeof n === "number" && Number.isInteger(n) && n >= min && n <= max))).sort((a, b) => a - b)
    : [];
const uniqueStrings = (value: unknown): string[] =>
  Array.isArray(value) ? Array.from(new Set(value.filter((s): s is string => typeof s === "string" && s.length > 0))) : [];

/** Chapters 1..current, so an old save does not replay the intros of chapters it already played. From layer 50 on
 * the Core scene (CORE_SCENE_ID) counts as seen too. */
const chaptersUpTo = (totalAscensions: number): number[] => {
  const seen = Array.from({ length: getChapter(totalAscensions).number }, (_, i) => i + 1);
  const asc = clampAsc(totalAscensions);
  if (asc >= SIGNAL_LAYER) seen.push(SIGNAL_SCENE_ID);
  if (asc >= LAYER_COUNT) seen.push(CORE_SCENE_ID);
  return seen.sort((a, b) => a - b);
};

/**
 * Load the story slice. Rules (see /mnt/project-files/datafall/v1.05-yeni-akis/1-kod-ve-kayit-incelemesi.md):
 * - no slice + no progress: new player, the opening plays;
 * - no slice + any progress (v1.04/v1.05 save, old demo save, test-build import): opening done, every chapter
 *   up to the current one counts as seen, no quests done yet (quests that are already true get marked done
 *   without reward by the quest system);
 * - a slice: kept as saved, cleaned. A player who quits halfway through the opening at ascension 0 sees it
 *   again; from ascension 1 on, or when the flag is damaged and the save has progress, the opening counts as done.
 */
export const migrateStory = (saved: unknown, ctx: StoryLoadContext): StoryState => {
  const progress = hasRealProgress(ctx);
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
    return progress
      ? { ...INITIAL_STORY, openingDone: true, chaptersSeen: chaptersUpTo(ctx.totalAscensions), hintsSeen: [...ROOM_HINT_IDS] }
      : { ...INITIAL_STORY };
  }
  const raw = saved as Partial<Record<keyof StoryState, unknown>>;
  return {
    version: STORY_VERSION,
    openingDone: raw.openingDone === true || clampAsc(ctx.totalAscensions) > 0 || (typeof raw.openingDone !== "boolean" && progress),
    chaptersSeen: uniqueInts(raw.chaptersSeen, 1, SIGNAL_SCENE_ID),
    questsDone: uniqueStrings(raw.questsDone),
    demoCliffhangerSeen: raw.demoCliffhangerSeen === true,
    layerSeconds: Array.isArray(raw.layerSeconds)
      ? raw.layerSeconds.slice(0, TIMED_LAYERS).map(n => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n) : 0))
      : [],
    hintsSeen: uniqueStrings(raw.hintsSeen).filter(id => (ROOM_HINT_IDS as readonly string[]).includes(id)),
  };
};
