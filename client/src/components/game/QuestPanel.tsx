import { memo, useEffect, useRef, useState } from "react";
import { CheckCircle2, Copy, Crown, KeyRound, ScanLine, Shield, Target, type LucideIcon } from "lucide-react";
import { formatNumber } from "@/lib/useGame";
import type { Language } from "@/lib/i18n";
import { pick6, getBossVariant, BOSS_MODIFIERS } from "@/lib/bossVariants";
import { CHAPTERS, LAYER_COUNT, formatDepth, getChapterBossName, getStoryPosition, getTargetName, type StoryPosition } from "@/lib/story";
import { getQuestAria, getQuestText, type QuestBoard, type QuestReward } from "@/lib/quests";
import { QUEST_TEXT } from "@/lib/questText";
import { getResourceLabel } from "@/lib/gameText";
import { AriaLine } from "./AriaLine";

// v1.05 new flow: the one guide on screen. Replaces the tutorial box, the Next goal card and the contracts.
// Depth + layer name on top, ARIA's line, the active quest, the layer bar, up to two side goals, one teaser.

// The ETA shows only once crypto has been flowing for a while; before that a near-zero rate gives "33 min"
// at minute 6 (player review, 3-oyuncu-gozu.md).
const ETA_AFTER_MS = 30_000;

const formatEta = (seconds: number, language: Language): string => {
  const s = Math.max(1, Math.ceil(seconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const u = language === "tr" ? ["sa", "dk", "sn"] : language === "ru" ? ["ч", "м", "с"] : language === "zh-CN" ? ["小时", "分", "秒"] : ["h", "m", "s"];
  return h > 0 ? `${h}${u[0]} ${m}${u[1]}` : m > 0 ? `${m}${u[1]} ${r}${u[2]}` : `${r}${u[2]}`;
};

const rewardText = (r: QuestReward | null | undefined, language: Language): string => {
  if (!r) return "";
  const parts: string[] = [];
  // Russian: "Данные +20" (a number before the label would need its case form: "+20 данных").
  const part = (amount: number, kind: "data" | "credits" | "crypto") => language === "ru"
    ? `${getResourceLabel(kind, language)} +${formatNumber(amount)}`
    : `+${formatNumber(amount)} ${getResourceLabel(kind, language)}`;
  if (r.data) parts.push(part(r.data, "data"));
  if (r.credits) parts.push(part(r.credits, "credits"));
  if (r.crypto) parts.push(part(r.crypto, "crypto"));
  return parts.join(" · ");
};

// v1.05: the five chapter bosses on a line under the depth label, so the descent has visible landmarks.
// One icon per fight style (bossFights.ts CHAPTER_FIGHT_STYLES): relays, cipher, purge, mirror, the Architect.
const CHAPTER_BOSS_ICONS: LucideIcon[] = [Shield, KeyRound, ScanLine, Copy, Crown];
const BEATEN_LABEL: [string, string, string, string, string, string] = ["beaten", "yenildi", "derrotado", "derrotado", "побеждён", "已击败"];

function ChapterTrack({ pos, language }: { pos: StoryPosition; language: Language }) {
  const broken = pos.layersBroken;
  const nextIndex = pos.kind === "layer" ? pos.chapter.number - 1 : -1;
  return (
    <div className="relative mx-3 mt-1 h-6" data-testid="chapter-track">
      <div className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 rounded bg-violet-300/15" />
      <div className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 rounded bg-violet-300/70" style={{ width: `${Math.min(100, (broken / LAYER_COUNT) * 100)}%` }} />
      {CHAPTERS.map((chapter, i) => {
        const Icon = CHAPTER_BOSS_ICONS[i];
        const beaten = broken >= chapter.lastLayer;
        const next = i === nextIndex;
        const name = getChapterBossName(chapter, language);
        return (
          <div
            key={chapter.number}
            className={`absolute top-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border ${beaten ? "border-emerald-300/70 bg-emerald-500/20 text-emerald-200" : next ? "border-fuchsia-300 bg-fuchsia-500/25 text-fuchsia-100 shadow-[0_0_8px_rgba(232,121,249,0.6)]" : "border-slate-500/50 bg-slate-900/80 text-slate-500"}`}
            style={{ left: `${(chapter.lastLayer / LAYER_COUNT) * 100}%` }}
            title={`${chapter.lastLayer}: ${name}${beaten ? ` (${pick6(language, BEATEN_LABEL)})` : ""}`}
            data-testid={`chapter-boss-${chapter.number}`}
            data-state={beaten ? "beaten" : next ? "next" : "locked"}
          >
            <Icon className="h-3.5 w-3.5" />
          </div>
        );
      })}
    </div>
  );
}

export interface QuestFlash { text: string; reward: QuestReward }

interface QuestPanelProps {
  language: Language;
  board: QuestBoard;
  totalAscensions: number;
  finaleCompleted: boolean;
  crypto: number;
  cryptoPerSecond: number;
  layerCost: number;
  teaser: string | null;
  flash: QuestFlash | null;
}

export const QuestPanel = memo(function QuestPanel({ language, board, totalAscensions, finaleCompleted, crypto, cryptoPerSecond, layerCost, teaser, flash }: QuestPanelProps) {
  const pos = getStoryPosition(totalAscensions, finaleCompleted);
  const flowingSinceRef = useRef<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (cryptoPerSecond > 0 && flowingSinceRef.current === null) flowingSinceRef.current = Date.now();
    if (cryptoPerSecond <= 0) flowingSinceRef.current = null;
  }, [cryptoPerSecond]);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  const fillPct = layerCost > 0 ? Math.max(0, Math.min(100, (crypto / layerCost) * 100)) : 0;
  const ready = crypto >= layerCost;
  const showEta = !ready && cryptoPerSecond > 0 && flowingSinceRef.current !== null && now - flowingSinceRef.current >= ETA_AFTER_MS;
  const eta = showEta ? (layerCost - crypto) / cryptoPerSecond : Infinity;
  const active = board.active;
  const activeProgress = active?.progress;
  const bossVariant = getBossVariant(totalAscensions);

  return (
    <div className="space-y-2" data-testid="quest-panel">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-[13px] font-bold tracking-wider text-violet-200" data-testid="depth-label">{formatDepth(pos, language)}</span>
        <span className="truncate text-[12px] text-violet-200/70" data-testid="layer-name">{getTargetName(pos, language)}</span>
      </div>
      {pos.kind !== "abyss" && <ChapterTrack pos={pos} language={language} />}

      <AriaLine text={pos.kind === "core" ? pick6(language, QUEST_TEXT.ariaCore) : ready ? pick6(language, QUEST_TEXT.ariaReady) : active ? getQuestAria(active, language) : null} />

      {pos.kind === "core" && (
        <div className="flex items-center gap-1.5" data-testid="quest-core">
          <Target className="h-3.5 w-3.5 shrink-0 text-orange-300" />
          <span className="text-[14px] font-semibold text-orange-200">{pick6(language, QUEST_TEXT.coreGoal)}</span>
        </div>
      )}

      {active && !ready && pos.kind !== "core" && (
        <div className="space-y-1" data-testid="quest-active" data-quest-id={active.def.id}>
          <div className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
            <span className="text-[14px] font-semibold text-white">{getQuestText(active.def, language)}</span>
            {activeProgress && !active.def.id.endsWith("_breach") && (
              <span className="ml-auto shrink-0 text-[12px] tabular-nums text-cyan-200/80">{formatNumber(Math.floor(activeProgress[0]))}/{formatNumber(Math.ceil(activeProgress[1]))}</span>
            )}
          </div>
          {rewardText(active.reward, language) && (
            <div className="pl-5 text-[11px] text-emerald-300/80">{pick6(language, QUEST_TEXT.reward)}: {rewardText(active.reward, language)}</div>
          )}
        </div>
      )}

      <div>
        <div className="mb-0.5 flex items-center justify-between text-[11px]">
          <span className="df-dim tabular-nums">{formatNumber(Math.floor(Math.min(crypto, layerCost)))} / {formatNumber(layerCost)} {getResourceLabel("crypto", language)}</span>
          <span className={ready ? "font-semibold text-emerald-300" : "text-violet-200/80 tabular-nums"} data-testid="layer-eta">
            {ready ? pick6(language, QUEST_TEXT.layerReady) : showEta && Number.isFinite(eta) && eta <= 99 * 3600 ? `≈ ${formatEta(eta, language)}` : ""}
          </span>
        </div>
        <div className="df-bar df-c-violet"><i className="df-bar-slide" style={{ transform: `translateX(${Math.round(fillPct * 4) / 4 - 100}%)` }} /></div>
      </div>

      {board.side.length > 0 && (
        <ul className="space-y-0.5" data-testid="quest-side">
          {board.side.map(v => (
            <li key={v.def.id} className="flex items-center justify-between gap-2 text-[12px] text-slate-300">
              <span className="truncate">◇ {getQuestText(v.def, language)}</span>
              <span className="shrink-0 tabular-nums text-slate-400">{v.progress ? `${formatNumber(Math.floor(v.progress[0]))}/${formatNumber(Math.ceil(v.progress[1]))}` : ""}</span>
            </li>
          ))}
        </ul>
      )}

      {flash && (
        <div className="flex items-center gap-1.5 text-[12px] text-emerald-300" data-testid="quest-flash">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{flash.text}{rewardText(flash.reward, language) ? ` · ${rewardText(flash.reward, language)}` : ""}</span>
        </div>
      )}

      {bossVariant.modifiers.length > 0 && (
        <div className="truncate text-[11px] text-amber-300/80">
          {pick6(language, ["Boss modifiers", "Boss değiştiricileri", "Modificadores do chefe", "Modificadores del jefe", "Модификаторы босса", "首领词缀"])}: {bossVariant.modifiers.map(id => pick6(language, BOSS_MODIFIERS[id].name)).join(", ")}
        </div>
      )}
      {teaser && <div className="truncate text-[11px] text-fuchsia-300/80" data-testid="quest-teaser">{teaser}</div>}
    </div>
  );
});

