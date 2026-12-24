// v1.05 Skill Tree UI: the tree window, the "point ready" chip, small status pills and the machine pop when a
// skill fires. Rules and texts live in lib/skillTree.ts.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Flag, GitBranch, Layers, Link2, Lock, Percent, Plane, PlugZap, RotateCcw, Timer, Zap, type LucideIcon } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { pick6 } from "@/lib/bossVariants";
import { clickJuiceAllowed } from "@/lib/juice";
import { emitRoomFx } from "@/lib/roomFx";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  canResetSkills, getFreeSkillPoints, getNextSkillPointAscension, getSkill, getSkillStatus, getTimeBreakerClicks,
  getTotalSkillPoints, onSkillProc, subscribeTimeBreakerClicks,
  AUTOPILOT_MULTIPLIER, FINAL_SPRINT_MULTIPLIER, SKILLS, SKILL_PATHS, SKILL_TREE_UI, TIME_BREAKER_CLICKS,
  type SkillDef, type SkillId, type SkillProc, type SkillTreeState,
} from "@/lib/skillTree";

const SKILL_ICONS: Record<SkillId, LucideIcon> = {
  live_wire: Zap, chain_reaction: Link2, time_breaker: Timer,
  autopilot: Plane, self_replication: Copy, cascade_build: Layers,
  data_interest: Percent, power_grid: PlugZap, final_sprint: Flag,
};

function SkillCard({ skill, color, state, ascensions, bonusPoints = 0, language, onLearn }: {
  skill: SkillDef;
  bonusPoints?: number;
  color: string;
  state: SkillTreeState;
  ascensions: number;
  language: Language;
  onLearn: (id: SkillId) => void;
}) {
  const ui = (key: keyof typeof SKILL_TREE_UI) => pick6(language, SKILL_TREE_UI[key]);
  const status = getSkillStatus(state, ascensions, skill.id, bonusPoints);
  const Icon = SKILL_ICONS[skill.id];
  const learned = status === "learned";
  const available = status === "available";
  return (
    <div
      className={`flex flex-1 flex-col rounded-lg border p-3 transition-colors ${learned || available ? "" : "opacity-60"}`}
      style={{ borderColor: learned ? color : available ? `${color}99` : "rgba(100,116,139,0.45)", background: learned ? `${color}1f` : "rgba(15,23,42,0.6)" }}
      data-testid={`skill-${skill.id}`}
      data-status={status}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border" style={{ borderColor: color, color, background: `${color}1a` }}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1 text-sm font-bold leading-tight" style={{ color }}>{pick6(language, skill.name)}</span>
        <span className="shrink-0 font-mono text-xs text-white/70" title={ui("points")}>{"◆".repeat(skill.cost)}</span>
      </div>
      <p className="mt-2 flex-1 text-xs leading-snug text-slate-200">{pick6(language, skill.desc)}</p>
      <div className="mt-2">
        {learned ? (
          <div className="flex h-7 items-center justify-center gap-1 text-xs font-semibold" style={{ color }}><Check className="h-3.5 w-3.5" /> {ui("learned")}</div>
        ) : available ? (
          <Button size="sm" onClick={() => onLearn(skill.id)} className="h-7 w-full text-xs font-bold text-slate-950 hover:opacity-90" style={{ background: color }} data-testid={`button-learn-${skill.id}`}>
            {ui("learn")} · {"◆".repeat(skill.cost)}
          </Button>
        ) : (
          <div className="flex h-7 items-center justify-center gap-1 text-center text-[11px] text-slate-400"><Lock className="h-3 w-3 shrink-0" /> {ui(status === "need_previous" ? "needPrevious" : "needPoints")}</div>
        )}
      </div>
    </div>
  );
}

export function SkillTreeDialog({ open, onOpenChange, state, ascensions, bonusPoints = 0, language, onLearn, onReset }: {
  open: boolean;
  // Extra points from challenge perks.
  bonusPoints?: number;
  onOpenChange: (open: boolean) => void;
  state: SkillTreeState;
  ascensions: number;
  language: Language;
  onLearn: (id: SkillId) => void;
  onReset: () => void;
}) {
  const ui = (key: keyof typeof SKILL_TREE_UI) => pick6(language, SKILL_TREE_UI[key]);
  const free = getFreeSkillPoints(state, ascensions, bonusPoints);
  const next = getNextSkillPointAscension(ascensions);
  const canReset = canResetSkills(state, ascensions);
  const resetSpent = state.resetAt === ascensions;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="df-c-green z-[54] max-h-[92vh] max-w-4xl overflow-y-auto" data-testid="skill-tree-dialog">
        <DialogHeader>
          <DialogTitle art="skill_tree">
            {ui("title")}
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-2.5">
          <p className="max-w-md text-sm text-slate-200">{ui("subtitle")}</p>
          <div className="text-right">
            <p className="text-lg font-bold tabular-nums text-emerald-200" data-testid="skill-points">◆ {free} / {getTotalSkillPoints(ascensions, bonusPoints)} <span className="text-xs font-normal text-emerald-200/80">{ui("points")}</span></p>
            <p className="text-[11px] text-slate-400">{next === null ? ui("allPoints") : `${ui("nextPoint")} ${next}`}</p>
          </div>
        </div>
        {/* Row by row (not column by column), so the three skills of a tier always line up. */}
        <div className="grid grid-cols-3 gap-x-4">
          {SKILL_PATHS.map(path => (
            <div key={path.id} className="mb-2 text-center" data-testid={`skill-path-${path.id}`}>
              <p className="font-mono text-sm font-bold uppercase tracking-widest" style={{ color: path.color }}>{pick6(language, path.name)}</p>
              <p className="text-[11px] text-slate-400">{pick6(language, path.hint)}</p>
            </div>
          ))}
          {([1, 2, 3] as const).flatMap(tier => SKILL_PATHS.map(path => {
            const skill = SKILLS.find(s => s.path === path.id && s.tier === tier)!;
            const linked = getSkillStatus(state, ascensions, skill.id, bonusPoints) !== "need_previous";
            return (
              <div key={skill.id} className="flex flex-col">
                {tier > 1 && <div className="mx-auto h-4 w-0.5" style={{ background: linked ? path.color : "rgba(100,116,139,0.45)" }} />}
                <SkillCard skill={skill} color={path.color} state={state} ascensions={ascensions} bonusPoints={bonusPoints} language={language} onLearn={onLearn} />
              </div>
            );
          }))}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <span className="text-xs text-slate-400">{ui(resetSpent ? "resetUsed" : "resetHint")}</span>
          <Button variant="outline" size="sm" disabled={!canReset} onClick={onReset} className="h-8 gap-1.5 text-xs" data-testid="button-reset-skills">
            <RotateCcw className="h-3.5 w-3.5" /> {ui("reset")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Pill({ color, lit, title, children }: { color: string; lit: boolean; title: string; children: React.ReactNode }) {
  return (
    <div
      className="pointer-events-auto flex cursor-help items-center gap-1 whitespace-nowrap rounded-full border bg-slate-950/70 px-2.5 py-0.5 font-mono text-[11px] tabular-nums transition-opacity"
      style={{ borderColor: lit ? color : `${color}55`, color, opacity: lit ? 1 : 0.6 }}
      title={title}
    >
      {children}
    </div>
  );
}

function TimeBreakerPill({ language }: { language: Language }) {
  const clicks = useSyncExternalStore(subscribeTimeBreakerClicks, getTimeBreakerClicks, getTimeBreakerClicks);
  const skill = getSkill("time_breaker");
  return (
    <Pill color="#f472b6" lit={clicks > 0} title={`${pick6(language, skill.name)}: ${pick6(language, skill.desc)}`}>
      <Timer className="h-3 w-3" /> {clicks}/{TIME_BREAKER_CLICKS}
    </Pill>
  );
}

/** Row under the protocol chip: a button while a point can be spent, then the skills that switch on and off. */
export function SkillHud({ state, canLearn, language, autopilotActive, finalSprintActive, onOpen, shiftX = 0 }: {
  state: SkillTreeState;
  canLearn: boolean;
  language: Language;
  autopilotActive: boolean;
  finalSprintActive: boolean;
  onOpen: () => void;
  shiftX?: number;
}) {
  const has = (id: SkillId) => state.learned.includes(id);
  const tip = (id: SkillId) => `${pick6(language, getSkill(id).name)}: ${pick6(language, getSkill(id).desc)}`;
  if (!canLearn && !has("autopilot") && !has("time_breaker") && !has("final_sprint")) return null;
  return (
    <div
      className="pointer-events-none fixed top-[9.4rem] z-[25] flex -translate-x-1/2 items-center gap-1.5 transition-[left] duration-300"
      style={{ left: `calc(50% + ${shiftX}px)` }}
      data-testid="skill-hud"
    >
      {canLearn && (
        <button type="button" onClick={onOpen} data-testid="skill-point-chip"
          className="pointer-events-auto flex animate-pulse items-center gap-1 whitespace-nowrap rounded-full border border-emerald-400/60 bg-slate-950/80 px-3 py-0.5 font-mono text-[11px] text-emerald-200 hover:bg-emerald-500/20">
          <GitBranch className="h-3 w-3" /> {pick6(language, SKILL_TREE_UI.chip)}
        </button>
      )}
      {has("time_breaker") && <TimeBreakerPill language={language} />}
      {has("autopilot") && (
        <Pill color="#34d399" lit={autopilotActive} title={tip("autopilot")}><Plane className="h-3 w-3" /> x{autopilotActive ? AUTOPILOT_MULTIPLIER : 1}</Pill>
      )}
      {has("final_sprint") && (
        <Pill color="#fbbf24" lit={finalSprintActive} title={tip("final_sprint")}><Flag className="h-3 w-3" /> x{finalSprintActive ? FINAL_SPRINT_MULTIPLIER : 1}</Pill>
      )}
    </div>
  );
}

const PROC_LIFETIME_MS = 900;
const MAX_PROCS = 6;
type LiveProc = SkillProc & { key: number; x: number; y: number };

/** Shows which machine a skill just fired: the machine pops and a number rises from it. */
export function SkillProcLayer({ hidden = false }: { hidden?: boolean }) {
  const [procs, setProcs] = useState<LiveProc[]>([]);
  const nextKey = useRef(0);
  useEffect(() => {
    if (hidden) return;
    const timeouts = new Set<ReturnType<typeof setTimeout>>();
    const unsubscribe = onSkillProc(proc => {
      if (document.hidden || !clickJuiceAllowed()) return;
      const layers = document.querySelectorAll<HTMLElement>(`[data-machine-id="${proc.upgradeId}"]`);
      const machine = layers[layers.length - 1];
      if (!machine) return;
      const rect = machine.getBoundingClientRect();
      machine.animate([{ scale: "1" }, { scale: "1.22" }, { scale: "1" }], { duration: 260, easing: "ease-out" });
      emitRoomFx({ kind: "machine", upgradeId: proc.upgradeId });
      const key = nextKey.current++;
      setProcs(prev => [...prev.slice(-(MAX_PROCS - 1)), { ...proc, key, x: rect.left + rect.width / 2, y: rect.top }]);
      const timeout = setTimeout(() => {
        timeouts.delete(timeout);
        setProcs(prev => prev.filter(p => p.key !== key));
      }, PROC_LIFETIME_MS);
      timeouts.add(timeout);
    });
    return () => {
      unsubscribe();
      timeouts.forEach(clearTimeout);
      setProcs([]);
    };
  }, [hidden]);
  return (
    <div className="pointer-events-none fixed inset-0 z-[24]" data-testid="skill-procs">
      <AnimatePresence>
        {procs.map(proc => (
          <motion.div
            key={proc.key}
            initial={{ opacity: 0, y: 0 }}
            animate={{ opacity: 1, y: -28 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="absolute font-mono text-sm font-bold"
            style={{ left: proc.x, top: proc.y, color: proc.color, textShadow: "0 1px 3px #000" }}
          >
            <span className="absolute -translate-x-1/2 whitespace-nowrap">⚡{proc.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
