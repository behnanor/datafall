import { memo, useEffect, useRef, useState } from "react";
import { CheckCircle2, Target } from "lucide-react";
import { formatNumber } from "@/lib/useGame";
import type { Language } from "@/lib/i18n";
import { pick6, getBossVariant, BOSS_MODIFIERS } from "@/lib/bossVariants";
import { formatDepth, getStoryPosition, getTargetName } from "@/lib/story";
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

      <AriaLine text={ready ? pick6(language, QUEST_TEXT.ariaReady) : active ? getQuestAria(active, language) : null} />

      {active && !ready && (
        <div className="space-y-1" data-testid="quest-active" data-quest-id={active.def.id}>
          <div className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
            <span className="text-[14px] font-semibold text-white">{getQuestText(active.def, language)}</span>
            {activeProgress && !active.def.id.endsWith("_breach") && (
              <span className="ml-auto shrink-0 text-[12px] tabular-nums text-cyan-200/80">{formatNumber(Math.floor(activeProgress[0]))}/{formatNumber(activeProgress[1])}</span>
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
        <div className="df-bar df-c-violet"><i style={{ width: `${fillPct}%` }} /></div>
      </div>

      {board.side.length > 0 && (
        <ul className="space-y-0.5" data-testid="quest-side">
          {board.side.map(v => (
            <li key={v.def.id} className="flex items-center justify-between gap-2 text-[12px] text-slate-300">
              <span className="truncate">◇ {getQuestText(v.def, language)}</span>
              <span className="shrink-0 tabular-nums text-slate-400">{v.progress ? `${formatNumber(Math.floor(v.progress[0]))}/${formatNumber(v.progress[1])}` : ""}</span>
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

