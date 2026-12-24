import { memo, type ReactNode } from "react";
import { Flame, Link2, Zap } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { pick6, type L6 } from "@/lib/bossVariants";
import { HEAT_LIMIT, LINK_BONUS, TAP_BONUS, type RoomGridState } from "@/lib/roomGrid";
import { ROOM_GRID_TEXT as T } from "@/lib/roomGridText";

const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((acc, [k, v]) => acc.split(`{${k}}`).join(String(v)), text);
const pct = (fraction: number) => Math.round(fraction * 100);

/** Overall gain of the layout, for the Arrange Room button (the bigger of data and crypto). */
export const getRoomGridButtonLabel = (grid: RoomGridState | undefined, language: Language): string | null => {
  if (!grid?.enabled) return null;
  const best = Math.max(grid.dataGain, grid.cryptoGain);
  if (best < 0.005) return null;
  return fill(pick6(language, T.button), { n: pct(best) });
};

// Rules card while Arrange Room is open: three rules with the same icons and colours as the floor, then the
// live result of the current layout.
export const RoomGridPanel = memo(function RoomGridPanel({ grid, language }: { grid?: RoomGridState; language: Language }) {
  const p = (t: L6) => pick6(language, t);
  if (!grid?.enabled) {
    return <p className="text-center text-sm text-slate-100">{p(T.drag)} <span className="text-slate-300">{p(T.locked)}</span></p>;
  }
  const rule = (icon: ReactNode, title: L6, text: string, color: string) => (
    <div className="flex items-start gap-2">
      <span className={`mt-0.5 shrink-0 ${color}`}>{icon}</span>
      <span className="text-[13px] leading-snug text-slate-200"><span className={`font-semibold ${color}`}>{p(title)}:</span> {text}</span>
    </div>
  );
  return (
    <div className="w-[min(560px,80vw)] space-y-1.5" data-testid="room-grid-panel">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-display text-sm font-semibold text-violet-200">{p(T.title)}</span>
        <span className="font-display text-sm font-semibold text-emerald-300" data-testid="room-grid-gain">
          {fill(p(T.gain), { d: pct(grid.dataGain), c: pct(grid.cryptoGain) })}
        </span>
      </div>
      <div className="grid gap-1 sm:grid-cols-3">
        {rule(<Link2 className="h-4 w-4" />, T.ruleLinkTitle, fill(p(T.ruleLink), { n: pct(LINK_BONUS) }), "text-cyan-300")}
        {rule(<Flame className="h-4 w-4" />, T.ruleHeatTitle, fill(p(T.ruleHeat), { n: HEAT_LIMIT }), "text-red-400")}
        {rule(<Zap className="h-4 w-4" />, T.ruleTapTitle, fill(p(T.ruleTap), { n: pct(TAP_BONUS) }), "text-amber-300")}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[12px] text-slate-400">
        <span data-testid="room-grid-counts">{fill(p(T.counts), { links: grid.liveLinks, taps: grid.onTap, hot: grid.overheated })}</span>
        <span>{p(T.drag)} {p(T.tapsMove)}</span>
      </div>
    </div>
  );
});
