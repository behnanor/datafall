// v1.05 Weekly Run and Daily Run: a short timed run where every player gets the same start and the same rules,
// with a Steam leaderboard per week / per day. Opens at ascension 10, never in the demo.
//
// Save safety: the run is a sandbox. Before it starts the main game is saved, then every save is blocked until
// the main game is put back (useGame checks isSandboxSaveLocked and the weeklySandbox marker). Closing the game
// during a run loses only that attempt; the main save on disk is the one from just before the run.
//
// Same rules for everyone: fresh machines, no prestige upgrades, no cosmetic/relic/Paragon/Black Market/
// challenge bonuses, layer 10, the period's Run Protocol, a preset skill path and one twist (a challenge rule).
// Score = crypto in the wallet when the time runs out (nothing in a run costs crypto).
import type { L6 } from "./bossVariants";
import { RUN_PROTOCOLS, type RunProtocolId } from "./runVariety";
import { SKILLS, type SkillId, type SkillPath } from "./skillTree";
import type { ChallengeId } from "./challenges";

export type SandboxMode = "weekly" | "daily";
export const WEEKLY_UNLOCK_ASCENSION = 10;
// The layer the run is played at (ascension cost, skill points, auto-buy and other unlocks follow it).
export const SANDBOX_LAYER = 10;
export const SANDBOX_DURATION_SECONDS: Record<SandboxMode, number> = { weekly: 10 * 60, daily: 5 * 60 };
export const SANDBOX_START_DATA = 100;
// Steam scores are 32-bit.
export const MAX_SANDBOX_SCORE = 2_000_000_000;

// The twist list: challenge rules that fit a short run (Blind Descent would cancel the preset skills).
const TWISTS: Array<ChallengeId | null> = [null, "throttled_grid", "short_circuit", "air_gap", "half_crypto", "market_crash", "monoculture", "no_clicks"];
const PATHS: SkillPath[] = ["clicker", "automation", "miner"];

/** ISO week, e.g. "2026W52" (weeks start on Monday, UTC). */
export const getWeekKey = (date: Date = new Date()): string => {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}W${String(week).padStart(2, "0")}`;
};
/** UTC day, e.g. "20261224". */
export const getDayKey = (date: Date = new Date()): string =>
  `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}${String(date.getUTCDate()).padStart(2, "0")}`;
export const getPeriodKey = (mode: SandboxMode, date: Date = new Date()): string => (mode === "weekly" ? getWeekKey(date) : getDayKey(date));
/** Steam leaderboard name. Created by the game on first use (like the daily ascension boards). */
export const getSandboxLeaderboardName = (mode: SandboxMode, key: string): string => `${mode}_run_${key}`;

/** Milliseconds until the current week / day ends (UTC). */
export const getPeriodEndsInMs = (mode: SandboxMode, now: Date = new Date()): number => {
  const startOfDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (mode === "daily") return startOfDay + 86400000 - now.getTime();
  const day = now.getUTCDay() || 7; // Monday = 1
  return startOfDay + (8 - day) * 86400000 - now.getTime();
};

const hashKey = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

export interface SandboxRules {
  mode: SandboxMode;
  key: string;
  protocol: RunProtocolId;
  skillPath: SkillPath;
  twist: ChallengeId | null;
}
export const getSandboxRules = (mode: SandboxMode, key: string): SandboxRules => {
  const h = hashKey(`${mode}:${key}`);
  return {
    mode,
    key,
    protocol: RUN_PROTOCOLS[h % RUN_PROTOCOLS.length].id,
    skillPath: PATHS[Math.floor(h / 7) % PATHS.length],
    twist: TWISTS[Math.floor(h / 97) % TWISTS.length],
  };
};
/** The preset skills: the whole path (6 of the 8 points at layer 10; the other 2 are the player's choice). */
export const getSandboxSkills = (rules: SandboxRules): SkillId[] =>
  SKILLS.filter(s => s.path === rules.skillPath).sort((a, b) => a.tier - b.tier).map(s => s.id);

export const toSandboxScore = (crypto: number): number =>
  Math.max(0, Math.min(MAX_SANDBOX_SCORE, Math.floor(Number.isFinite(crypto) ? crypto : 0)));

// ---- Saved results (in the main save, optional field `sandboxRuns`) ----
export interface SandboxRecord { key: string | null; best: number; attempts: number; last: number | null }
export interface SandboxRunsState { weekly: SandboxRecord; daily: SandboxRecord }
const EMPTY_RECORD: SandboxRecord = { key: null, best: 0, attempts: 0, last: null };
export const INITIAL_SANDBOX_RUNS: SandboxRunsState = { weekly: EMPTY_RECORD, daily: EMPTY_RECORD };
const migrateRecord = (saved: unknown): SandboxRecord => {
  const s = (saved || {}) as Partial<SandboxRecord>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  return {
    key: typeof s.key === "string" ? s.key : null,
    best: num(s.best),
    attempts: num(s.attempts),
    last: typeof s.last === "number" && Number.isFinite(s.last) ? Math.max(0, Math.floor(s.last)) : null,
  };
};
export const migrateSandboxRuns = (saved: unknown): SandboxRunsState => {
  const s = (saved || {}) as Partial<SandboxRunsState>;
  return { weekly: migrateRecord(s.weekly), daily: migrateRecord(s.daily) };
};
/** The record for the current period (an older period counts as no attempts yet). */
export const getCurrentRecord = (state: SandboxRunsState, mode: SandboxMode, key: string): SandboxRecord =>
  (state[mode].key === key ? state[mode] : { ...EMPTY_RECORD, key });
export const recordSandboxScore = (state: SandboxRunsState, mode: SandboxMode, key: string, score: number): SandboxRunsState => {
  const current = getCurrentRecord(state, mode, key);
  return { ...state, [mode]: { key, best: Math.max(current.best, score), attempts: current.attempts + 1, last: score } };
};

// ---- Save lock (module level, so the storage adapter can check it without React state) ----
let sandboxSaveLock = false;
export const setSandboxSaveLock = (locked: boolean) => { sandboxSaveLock = locked; };
export const isSandboxSaveLocked = () => sandboxSaveLock;

// ---- Texts ----
export const WEEKLY_UI: Record<string, L6> = {
  title: ["Weekly & Daily Run", "Haftalık ve Günlük Tur", "Rodada Semanal e Diária", "Partida Semanal y Diaria", "Недельный и дневной забег", "每周与每日挑战赛"],
  weekly: ["Weekly Run", "Haftalık Tur", "Rodada Semanal", "Partida Semanal", "Недельный забег", "每周挑战赛"],
  daily: ["Daily Run", "Günlük Tur", "Rodada Diária", "Partida Diaria", "Дневной забег", "每日挑战赛"],
  unlocked: ["Weekly & Daily Run unlocked", "Haftalık ve Günlük Tur açıldı", "Rodada Semanal e Diária liberadas", "Partida Semanal y Diaria desbloqueadas", "Открыты недельный и дневной забеги", "每周与每日挑战赛已解锁"],
  intro: [
    "Everyone gets the same start and the same rules. Mine as much crypto as you can before time runs out.",
    "Herkes aynı başlangıç ve aynı kurallarla oynar. Süre bitmeden olabildiğince çok kripto kaz.",
    "Todos começam igual e com as mesmas regras. Minere o máximo de cripto antes do tempo acabar.",
    "Todos empiezan igual y con las mismas reglas. Mina toda la cripto que puedas antes de que acabe el tiempo.",
    "У всех одинаковый старт и одни правила. Добудьте как можно больше крипты, пока не вышло время.",
    "所有人起点和规则完全相同。在时间耗尽前尽可能多地挖出加密货币。",
  ],
  safe: [
    "Your main game is saved and paused until you come back. Closing the game during the run only loses that attempt.",
    "Ana oyunun kaydedilir ve sen dönene kadar bekler. Tur sırasında oyunu kapatırsan sadece o deneme kaybolur.",
    "Seu jogo principal é salvo e fica pausado até você voltar. Fechar o jogo durante a rodada só perde essa tentativa.",
    "Tu partida principal se guarda y queda en pausa hasta que vuelvas. Cerrar el juego durante la partida solo pierde ese intento.",
    "Основная игра сохраняется и ждёт вас. Если закрыть игру во время забега, пропадёт только эта попытка.",
    "你的主存档会先保存并暂停，直到你回来。挑战中关闭游戏只会丢失这次尝试。",
  ],
  protocol: ["Protocol", "Protokol", "Protocolo", "Protocolo", "Протокол", "协议"],
  skills: ["Skills", "Yetenekler", "Habilidades", "Habilidades", "Навыки", "技能"],
  twist: ["Twist", "Ek kural", "Regra extra", "Regla extra", "Особое правило", "特殊规则"],
  noTwist: ["None", "Yok", "Nenhuma", "Ninguna", "Нет", "无"],
  time: ["Time", "Süre", "Tempo", "Tiempo", "Время", "时间"],
  minutes: ["min", "dk", "min", "min", "мин", "分钟"],
  best: ["Your best", "En iyin", "Seu melhor", "Tu mejor", "Ваш рекорд", "你的最佳"],
  attempts: ["Attempts", "Deneme", "Tentativas", "Intentos", "Попыток", "尝试次数"],
  endsIn: ["Ends in", "Bitmesine", "Termina em", "Termina en", "До конца", "剩余"],
  start: ["Start", "Başla", "Começar", "Empezar", "Начать", "开始"],
  confirm: ["Confirm: start run", "Onayla: turu başlat", "Confirmar: começar", "Confirmar: empezar", "Подтвердить: начать", "确认：开始"],
  leaderboard: ["Leaderboard", "Sıralama", "Placar", "Clasificación", "Рейтинг", "排行榜"],
  score: ["Crypto", "Kripto", "Cripto", "Cripto", "Крипта", "加密货币"],
  end: ["End run", "Turu bitir", "Encerrar", "Terminar", "Завершить", "结束"],
  endConfirm: ["Confirm: end now", "Onayla: şimdi bitir", "Confirmar: encerrar", "Confirmar: terminar", "Подтвердить: завершить", "确认：立即结束"],
  resultTitle: ["Run complete", "Tur bitti", "Rodada concluída", "Partida terminada", "Забег завершён", "挑战结束"],
  newBest: ["New best!", "Yeni rekor!", "Novo recorde!", "¡Nuevo récord!", "Новый рекорд!", "新纪录！"],
  back: ["Back to the main game", "Ana oyuna dön", "Voltar ao jogo principal", "Volver a la partida principal", "Вернуться в основную игру", "返回主游戏"],
  noSteam: ["Leaderboard needs Steam.", "Sıralama için Steam gerekli.", "O placar precisa da Steam.", "La clasificación necesita Steam.", "Для рейтинга нужен Steam.", "排行榜需要 Steam。"],
  noScores: ["No scores yet. Be the first!", "Henüz skor yok. İlk sen ol!", "Ainda sem pontuações. Seja o primeiro!", "Aún no hay puntuaciones. ¡Sé el primero!", "Пока нет результатов. Будьте первым!", "暂无成绩，快来抢第一！"],
  locked: [
    `Unlocks at ascension ${WEEKLY_UNLOCK_ASCENSION}`,
    `Yükseliş ${WEEKLY_UNLOCK_ASCENSION} ile açılır`,
    `Desbloqueia na ascensão ${WEEKLY_UNLOCK_ASCENSION}`,
    `Se desbloquea en la ascensión ${WEEKLY_UNLOCK_ASCENSION}`,
    `Открывается на вознесении ${WEEKLY_UNLOCK_ASCENSION}`,
    `第 ${WEEKLY_UNLOCK_ASCENSION} 次飞升后解锁`,
  ],
  busy: ["Finish your challenge or boss fight first.", "Önce meydan okumanı ya da boss dövüşünü bitir.", "Termine antes o desafio ou a luta de chefe.", "Termina antes el desafío o la pelea de jefe.", "Сначала завершите испытание или бой с боссом.", "请先完成当前挑战或首领战。"],
  noBreach: ["No breaching in this run: mine crypto for the leaderboard.", "Bu turda kırma yok: sıralama için kripto kaz.", "Sem rompimento nesta rodada: minere cripto para o placar.", "Sin ruptura en esta partida: mina cripto para la clasificación.", "В этом забеге прорыва нет: добывайте крипту для рейтинга.", "本轮无法突破：为排行榜挖取加密货币。"],
};
