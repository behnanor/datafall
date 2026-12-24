import { useEffect, useMemo, useRef, useState } from "react";
import { getAscensionCost, type Resource, type ResourceType, type Upgrade } from "./useGame";
import { getQuestBoard, getQuestText, makeQuestSnapshot, sumQuestRewards, type QuestBoard, type QuestReward } from "./quests";
import type { StoryState } from "./story";
import type { Language } from "./i18n";
import type { QuestFlash } from "@/components/game/QuestPanel";

const EMPTY_BOARD: QuestBoard = { active: null, side: [], toComplete: [] };
const FLASH_MS = 3500;

/**
 * v1.05 new flow: evaluates the quests against the live game state and pays the ones that became true.
 * Runs only while the story flow is on and the opening is done. Paying is idempotent (completeQuests skips ids
 * already done), so a re-render or a double tick never pays twice.
 */
export function useQuestBoard(opts: {
  enabled: boolean;
  language: Language;
  story: StoryState;
  resources: Record<ResourceType, Resource>;
  upgrades: Upgrade[];
  totalAscensions: number;
  totalClicks: number;
  manualSells: number;
  /** v1.05 Room Grid counts for the layer 3-4 quests. */
  grid?: { liveLinks: number; tapWithLinks: number };
  completeQuests: (ids: string[], reward: QuestReward) => boolean;
  onQuestDone?: () => void;
}): { board: QuestBoard; flash: QuestFlash | null; layerCost: number } {
  const { enabled, language, story, resources, upgrades, totalAscensions, totalClicks, manualSells, completeQuests, onQuestDone } = opts;
  const gridLinks = opts.grid?.liveLinks ?? 0;
  const gridTaps = opts.grid?.tapWithLinks ?? 0;
  const layerCost = getAscensionCost(totalAscensions);
  const snapshot = useMemo(
    () => makeQuestSnapshot({ resources, upgrades, totalAscensions, totalClicks, manualSells, layerSeconds: story.layerSeconds, layerCost, grid: { liveLinks: gridLinks, tapWithLinks: gridTaps } }),
    [resources, upgrades, totalAscensions, totalClicks, manualSells, story.layerSeconds, layerCost, gridLinks, gridTaps],
  );
  const board = useMemo(
    () => (enabled ? getQuestBoard(snapshot, story.questsDone) : EMPTY_BOARD),
    [enabled, snapshot, story.questsDone],
  );

  const [flash, setFlash] = useState<QuestFlash | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const onDoneRef = useRef(onQuestDone);
  onDoneRef.current = onQuestDone;

  useEffect(() => {
    if (!enabled || board.toComplete.length === 0) return;
    const reward = sumQuestRewards(snapshot, board.toComplete);
    if (!completeQuests(board.toComplete.map(q => q.id), reward)) return;
    // The flash names the main quest if one was among them (the player was told to do that one).
    const named = board.toComplete.find(q => q.kind === "main") ?? board.toComplete[0];
    setFlash({ text: getQuestText(named, language), reward });
    onDoneRef.current?.();
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlash(null), FLASH_MS);
  }, [enabled, board, snapshot, completeQuests, language]);

  useEffect(() => () => { if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current); }, []);

  return { board, flash, layerCost };
}
