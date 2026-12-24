// v1.05 Weekly Run / Daily Run UI: the side panel card, the timer bar during a run and the result window.
// Rules and texts: lib/weeklyRun.ts. The run itself is started and ended by useGame (startSandboxRun / endSandboxRun).
import { useEffect, useState } from "react";
import { pick6 } from "@/lib/bossVariants";
import type { Language } from "@/lib/i18n";
import { formatNumber } from "@/lib/useGame";
import { getRunProtocol } from "@/lib/runVariety";
import { SKILL_PATHS } from "@/lib/skillTree";
import { CHALLENGE_TEXT } from "@/lib/challenges";
import {
  SANDBOX_DURATION_SECONDS, WEEKLY_UI, WEEKLY_UNLOCK_ASCENSION, getCurrentRecord, getPeriodEndsInMs, getPeriodKey,
  getSandboxLeaderboardName, getSandboxRules, type SandboxMode, type SandboxRules, type SandboxRunsState,
} from "@/lib/weeklyRun";
import { getSteamLeaderboardEntries, isSteamAvailable, type SteamLeaderboardEntry } from "@/lib/steamIntegration";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const ui = (language: Language, key: keyof typeof WEEKLY_UI) => pick6(language, WEEKLY_UI[key]);
const MODES: SandboxMode[] = ["weekly", "daily"];

const formatClock = (seconds: number) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const formatPeriodLeft = (ms: number) => {
  const h = Math.max(0, Math.floor(ms / 3600000));
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${Math.floor((ms % 3600000) / 60000)}m`;
};

export function RulesList({ rules, language }: { rules: SandboxRules; language: Language }) {
  const protocol = getRunProtocol(rules.protocol);
  const path = SKILL_PATHS.find(p => p.id === rules.skillPath)!;
  return (
    <ul className="space-y-0.5 text-[10px] text-slate-300">
      <li><span className="text-slate-500">{ui(language, "protocol")}:</span> {protocol ? pick6(language, protocol.name) : "-"}</li>
      <li><span className="text-slate-500">{ui(language, "skills")}:</span> <span style={{ color: path.color }}>{pick6(language, path.name)}</span></li>
      <li><span className="text-slate-500">{ui(language, "twist")}:</span> {rules.twist ? `${pick6(language, CHALLENGE_TEXT[rules.twist].name)} (${pick6(language, CHALLENGE_TEXT[rules.twist].rule)})` : ui(language, "noTwist")}</li>
      <li><span className="text-slate-500">{ui(language, "time")}:</span> {SANDBOX_DURATION_SECONDS[rules.mode] / 60} {ui(language, "minutes")}</li>
    </ul>
  );
}

function LeaderboardList({ mode, periodKey, language, refreshKey = 0 }: { mode: SandboxMode; periodKey: string; language: Language; refreshKey?: number }) {
  const [entries, setEntries] = useState<SteamLeaderboardEntry[] | null>(null);
  const steam = isSteamAvailable();
  useEffect(() => {
    if (!steam) return;
    let cancelled = false;
    setEntries(null);
    void getSteamLeaderboardEntries(getSandboxLeaderboardName(mode, periodKey), { limit: 10, mode: "global" })
      .then(result => { if (!cancelled) setEntries(result.ok ? result.entries : []); })
      .catch(() => { if (!cancelled) setEntries([]); });
    return () => { cancelled = true; };
  }, [steam, mode, periodKey, refreshKey]);
  if (!steam) return <p className="text-[10px] text-slate-500">{ui(language, "noSteam")}</p>;
  if (entries === null) return <p className="text-[10px] text-slate-500">…</p>;
  if (entries.length === 0) return <p className="text-[10px] text-slate-500">{ui(language, "noScores")}</p>;
  return (
    <ol className="space-y-0.5 text-[10px] font-mono" data-testid={`sandbox-leaderboard-${mode}`}>
      {entries.slice(0, 10).map(e => (
        <li key={`${e.rank}-${e.steamId}`} className="flex justify-between gap-2 text-slate-300">
          <span className="truncate">#{e.rank} {e.personaName}</span>
          <span className="text-amber-200">{formatNumber(e.score)}</span>
        </li>
      ))}
    </ol>
  );
}

/** Side panel card with both runs. */
export function SandboxRunPanel({ language, ascensions, records, canStart, onStart }: {
  language: Language;
  ascensions: number;
  records: SandboxRunsState;
  canStart: boolean;
  onStart: (mode: SandboxMode) => void;
}) {
  const [armed, setArmed] = useState<SandboxMode | null>(null);
  const [openBoard, setOpenBoard] = useState<SandboxMode | null>(null);
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 60000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="df-panel df-c-amber shrink-0 p-3 space-y-2.5" data-testid="sandbox-panel">
      <h3 className="df-title">{ui(language, "title")}</h3>
      {ascensions < WEEKLY_UNLOCK_ASCENSION ? (
        <p className="text-[10px] font-mono text-slate-400">{ui(language, "locked")}</p>
      ) : (
        <>
          <p className="text-[10px] text-slate-400">{ui(language, "intro")}</p>
          {MODES.map(mode => {
            const key = getPeriodKey(mode);
            const rules = getSandboxRules(mode, key);
            const record = getCurrentRecord(records, mode, key);
            return (
              <div key={mode} className="rounded border border-slate-700 bg-slate-900/40 px-2 py-1.5 space-y-1" data-testid={`sandbox-${mode}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold text-amber-100">{ui(language, mode)}</span>
                  <span className="text-[10px] font-mono text-slate-500">{ui(language, "endsIn")} {formatPeriodLeft(getPeriodEndsInMs(mode))}</span>
                </div>
                <RulesList rules={rules} language={language} />
                <p className="text-[10px] font-mono text-emerald-300/90">
                  {ui(language, "best")}: {formatNumber(record.best)} · {ui(language, "attempts")}: {record.attempts}
                </p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={() => {
                      if (armed === mode) { setArmed(null); onStart(mode); }
                      else setArmed(mode);
                    }}
                    className={`flex-1 rounded border px-2 py-0.5 text-[10px] disabled:opacity-40 ${armed === mode ? "border-amber-400 bg-amber-500/25 text-amber-100" : "border-slate-600 text-slate-300 hover:bg-slate-800"}`}
                    data-testid={`sandbox-start-${mode}`}
                  >
                    {armed === mode ? ui(language, "confirm") : ui(language, "start")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenBoard(openBoard === mode ? null : mode)}
                    className="rounded border border-slate-600 px-2 py-0.5 text-[10px] text-slate-300 hover:bg-slate-800"
                    data-testid={`sandbox-board-${mode}`}
                  >
                    {ui(language, "leaderboard")}
                  </button>
                </div>
                {armed === mode && <p className="text-[10px] text-amber-200/80">{ui(language, "safe")}</p>}
                {!canStart && <p className="text-[10px] text-slate-500">{ui(language, "busy")}</p>}
                {openBoard === mode && <LeaderboardList mode={mode} periodKey={key} language={language} />}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

/** Bar at the top of the screen during a run: time left, score, end button. */
export function SandboxRunHud({ language, rules, endsAt, crypto, cryptoPerSecond, onEnd }: {
  language: Language;
  rules: SandboxRules;
  endsAt: number;
  crypto: number;
  cryptoPerSecond: number;
  onEnd: () => void;
}) {
  const [now, setNow] = useState(Date.now());
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const left = (endsAt - now) / 1000;
  return (
    <div className="pointer-events-auto fixed left-1/2 top-[84px] z-[60] -translate-x-1/2 rounded-lg border border-amber-400/60 bg-slate-950/90 px-4 py-2 shadow-lg" data-testid="sandbox-hud">
      <div className="flex items-center gap-4">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-200">{ui(language, rules.mode)}</span>
        <span className={`font-mono text-lg tabular-nums ${left < 30 ? "text-red-300" : "text-slate-100"}`} data-testid="sandbox-time">{formatClock(left)}</span>
        <span className="font-mono text-sm text-amber-100" data-testid="sandbox-score">{ui(language, "score")}: {formatNumber(Math.floor(crypto))} <span className="text-[10px] text-slate-400">(+{formatNumber(cryptoPerSecond)}/s)</span></span>
        <button
          type="button"
          onClick={() => { if (armed) { setArmed(false); onEnd(); } else setArmed(true); }}
          onMouseLeave={() => setArmed(false)}
          className={`rounded border px-2 py-0.5 text-[10px] ${armed ? "border-red-400 bg-red-500/25 text-red-100" : "border-slate-600 text-slate-300 hover:bg-slate-800"}`}
          data-testid="sandbox-end"
        >
          {armed ? ui(language, "endConfirm") : ui(language, "end")}
        </button>
      </div>
      <p className="mt-0.5 text-center text-[10px] text-slate-400">{ui(language, "noBreach")}</p>
    </div>
  );
}

/** Result window after a run. */
export function SandboxResultDialog({ language, result, onClose }: {
  language: Language;
  result: { mode: SandboxMode; key: string; score: number; best: number; newBest: boolean } | null;
  onClose: () => void;
}) {
  // The score upload needs a moment; ask the board again shortly after.
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    if (!result) return;
    const id = setTimeout(() => setRefreshKey(k => k + 1), 2500);
    return () => clearTimeout(id);
  }, [result]);
  return (
    <Dialog open={result !== null} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="df-c-amber max-w-md z-[70]" data-testid="sandbox-result">
        {result && (
          <>
            <DialogHeader>
              <DialogTitle>{ui(language, result.mode)}: {ui(language, "resultTitle")}</DialogTitle>
              <DialogDescription>{ui(language, "intro")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="text-center">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">{ui(language, "score")}</p>
                <p className="font-mono text-3xl text-amber-100" data-testid="sandbox-result-score">{formatNumber(result.score)}</p>
                {result.newBest && <p className="text-sm font-semibold text-emerald-300">{ui(language, "newBest")}</p>}
                <p className="text-[11px] font-mono text-slate-400">{ui(language, "best")}: {formatNumber(result.best)}</p>
              </div>
              <div>
                <p className="mb-1 text-[11px] font-semibold text-slate-200">{ui(language, "leaderboard")}</p>
                <LeaderboardList mode={result.mode} periodKey={result.key} language={language} refreshKey={refreshKey} />
              </div>
              <button type="button" onClick={onClose} className="w-full rounded border border-amber-400/60 bg-amber-500/15 px-3 py-1.5 text-sm text-amber-100 hover:bg-amber-500/25" data-testid="sandbox-result-close">
                {ui(language, "back")}
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
