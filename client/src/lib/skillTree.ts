// v1.05 Skill Tree: three paths (Clicker, Automation, Miner) of three skills each. Every skill changes a rule
// of the run instead of adding a flat bonus. Skill Points come from ascensions and are capped below the price
// of the whole tree, so players commit to a build; one free reset per run lets them try another one.
// Kept out of useGame.ts so the numbers are easy to tune (the pacing sim imports this file too).
// Every player-facing string is an L6 tuple: en, tr, pt-BR, es, ru, zh-CN.
import type { L6 } from "./bossVariants";
import type { Upgrade } from "./useGame";

export type SkillPath = "clicker" | "automation" | "miner";
export type SkillId =
  | "live_wire" | "chain_reaction" | "time_breaker"
  | "autopilot" | "self_replication" | "cascade_build"
  | "data_interest" | "power_grid" | "final_sprint";

// ---- Tuning ----
export const SKILL_TREE_UNLOCK_ASCENSION = 1;
// Reaching each of these ascensions gives 1 point. 10 points in total, the whole tree costs 18.
export const SKILL_POINT_ASCENSIONS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20];

export const LIVE_WIRE_SECONDS = 0.06;
export const CHAIN_REACTION_SECONDS = 3;
export const CHAIN_REACTION_COOLDOWN_MS = 1000;
export const TIME_BREAKER_CLICKS = 200;
export const TIME_BREAKER_MAX_SECONDS = 30;

export const AUTOPILOT_DELAY_MS = 20000;
export const AUTOPILOT_MULTIPLIER = 1.5;
export const SELF_REPLICATION_MS = 20000;
// The skill tick runs every second (at worst once a minute in a hidden window). Anything longer is a sleeping PC.
export const SKILL_TICK_SLEEP_GAP_MS = 2 * 60 * 1000;

export const DATA_INTEREST_PER_SECOND = 0.01;
export const DATA_INTEREST_CAP = 0.5;
export const POWER_GRID_PER_CHECKPOINT = 0.03;
export const POWER_GRID_LEVELS = 25;
export const POWER_GRID_MAX_CHECKPOINTS = 4; // per machine: the last checkpoint is at level 100
export const FINAL_SPRINT_THRESHOLD = 0.5;
export const FINAL_SPRINT_MULTIPLIER = 2;

export interface SkillDef {
  id: SkillId;
  path: SkillPath;
  tier: 1 | 2 | 3;
  cost: number;
  name: L6;
  desc: L6;
}

const AP_SEC = AUTOPILOT_DELAY_MS / 1000;
const AP_PCT = Math.round((AUTOPILOT_MULTIPLIER - 1) * 100);
const SR_SEC = SELF_REPLICATION_MS / 1000;
const LW_PCT = Math.round(LIVE_WIRE_SECONDS * 100);
const DI_PCT = Math.round(DATA_INTEREST_PER_SECOND * 100);
const DI_CAP = Math.round(DATA_INTEREST_CAP * 100);
const PG_PCT = Math.round(POWER_GRID_PER_CHECKPOINT * 100);
const FS_PCT = Math.round(FINAL_SPRINT_THRESHOLD * 100);

export const SKILLS: SkillDef[] = [
  {
    id: "live_wire", path: "clicker", tier: 1, cost: 1,
    name: ["Live Wire", "Canlı Hat", "Fio Vivo", "Cable Vivo", "Живой провод", "带电导线"],
    desc: [
      `Every click also pays ${LW_PCT}% of one second of your data production. Clicks grow with your machines.`,
      `Her tıklama ayrıca bir saniyelik veri üretiminin %${LW_PCT}'sını verir. Tıklamaların makinelerinle birlikte büyür.`,
      `Cada clique também paga ${LW_PCT}% de um segundo da sua produção de dados. Os cliques crescem com as máquinas.`,
      `Cada clic también paga el ${LW_PCT}% de un segundo de tu producción de datos. Los clics crecen con tus máquinas.`,
      `Каждый клик также даёт ${LW_PCT}% от секунды производства данных. Клики растут вместе с машинами.`,
      `每次点击还会获得一秒数据产量的 ${LW_PCT}%。点击随机器一起成长。`,
    ],
  },
  {
    id: "chain_reaction", path: "clicker", tier: 2, cost: 2,
    name: ["Chain Reaction", "Zincirleme Tepki", "Reação em Cadeia", "Reacción en Cadena", "Цепная реакция", "连锁反应"],
    desc: [
      `A critical click triggers one of your machines: it instantly makes ${CHAIN_REACTION_SECONDS} s of its output. At most once per second.`,
      `Kritik tıklama makinelerinden birini tetikler: anında ${CHAIN_REACTION_SECONDS} sn'lik üretimini verir. En fazla saniyede bir.`,
      `Um clique crítico aciona uma das suas máquinas: ela produz ${CHAIN_REACTION_SECONDS} s na hora. No máximo uma vez por segundo.`,
      `Un clic crítico activa una de tus máquinas: produce ${CHAIN_REACTION_SECONDS} s al instante. Como máximo una vez por segundo.`,
      `Критический клик запускает одну из машин: она сразу выдаёт ${CHAIN_REACTION_SECONDS} с производства. Не чаще раза в секунду.`,
      `暴击会触发一台机器：立即产出其 ${CHAIN_REACTION_SECONDS} 秒的产量。每秒最多一次。`,
    ],
  },
  {
    id: "time_breaker", path: "clicker", tier: 3, cost: 3,
    name: ["Time Breaker", "Zaman Kıran", "Quebra-Tempo", "Rompetiempo", "Разрыв времени", "时间破碎者"],
    desc: [
      `Every ${TIME_BREAKER_CLICKS}th click tears open a small Time Warp worth up to ${TIME_BREAKER_MAX_SECONDS} s of production.`,
      `Her ${TIME_BREAKER_CLICKS}. tıklama, ${TIME_BREAKER_MAX_SECONDS} sn'ye kadar üretim veren küçük bir Zaman Yarığı açar.`,
      `A cada ${TIME_BREAKER_CLICKS} cliques abre-se uma pequena Distorção Temporal de até ${TIME_BREAKER_MAX_SECONDS} s de produção.`,
      `Cada ${TIME_BREAKER_CLICKS} clics se abre una pequeña Distorsión Temporal de hasta ${TIME_BREAKER_MAX_SECONDS} s de producción.`,
      `Каждый ${TIME_BREAKER_CLICKS}-й клик открывает малый разлом времени: до ${TIME_BREAKER_MAX_SECONDS} с производства.`,
      `每第 ${TIME_BREAKER_CLICKS} 次点击会撕开一个小型时间扭曲，最多价值 ${TIME_BREAKER_MAX_SECONDS} 秒的产量。`,
    ],
  },
  {
    id: "autopilot", path: "automation", tier: 1, cost: 1,
    name: ["Autopilot", "Otopilot", "Piloto Automático", "Piloto Automático", "Автопилот", "自动巡航"],
    desc: [
      `Leave the core alone for ${AP_SEC} s and data machines run ${AP_PCT}% faster until your next click. Also works while the game is closed.`,
      `Çekirdeğe ${AP_SEC} sn dokunma, veri makineleri bir sonraki tıklamana kadar %${AP_PCT} hızlı çalışsın. Oyun kapalıyken de geçerli.`,
      `Deixe o núcleo em paz por ${AP_SEC} s e as máquinas de dados rodam ${AP_PCT}% mais rápido até o próximo clique. Vale também com o jogo fechado.`,
      `Deja el núcleo en paz ${AP_SEC} s y las máquinas de datos van un ${AP_PCT}% más rápido hasta tu próximo clic. También con el juego cerrado.`,
      `Не трогайте ядро ${AP_SEC} с, и машины данных работают на ${AP_PCT}% быстрее до следующего клика. Действует и при закрытой игре.`,
      `${AP_SEC} 秒不点击核心，数据机器就会提速 ${AP_PCT}%，直到你下次点击。关闭游戏时同样有效。`,
    ],
  },
  {
    id: "self_replication", path: "automation", tier: 2, cost: 2,
    name: ["Self-Replication", "Kendini Kopyalama", "Autorreplicação", "Autorreplicación", "Саморепликация", "自我复制"],
    desc: [
      `Every ${SR_SEC} s, your cheapest data machine builds one free level by itself.`,
      `Her ${SR_SEC} sn'de bir, en ucuz veri makinen kendi kendine bedava bir seviye kurar.`,
      `A cada ${SR_SEC} s, sua máquina de dados mais barata constrói um nível grátis sozinha.`,
      `Cada ${SR_SEC} s, tu máquina de datos más barata construye sola un nivel gratis.`,
      `Каждые ${SR_SEC} с самая дешёвая машина данных сама строит один бесплатный уровень.`,
      `每 ${SR_SEC} 秒，你最便宜的数据机器会自动免费建造一级。`,
    ],
  },
  {
    id: "cascade_build", path: "automation", tier: 3, cost: 3,
    name: ["Cascade Build", "Kademeli Kurulum", "Construção em Cascata", "Construcción en Cascada", "Каскадная сборка", "级联建造"],
    desc: [
      "Buying a level of any machine or crypto rig also builds one free level of the one a tier below it.",
      "Bir makineden ya da kripto makinesinden seviye alınca, bir alt kademedekine de bedava bir seviye kurulur.",
      "Comprar um nível de uma máquina ou rig de cripto também constrói um nível grátis na do nível logo abaixo.",
      "Comprar un nivel de una máquina o equipo de cripto también construye un nivel gratis en la del rango inferior.",
      "Покупка уровня любой машины или крипто-фермы даёт бесплатный уровень той, что на ступень ниже.",
      "购买任意机器或矿机的等级时，低一阶的机器也会免费建造一级。",
    ],
  },
  {
    id: "data_interest", path: "miner", tier: 1, cost: 1,
    name: ["Data Interest", "Veri Faizi", "Juros de Dados", "Interés de Datos", "Проценты на данные", "数据利息"],
    desc: [
      `Unspent data earns ${DI_PCT}% interest every second, up to ${DI_CAP}% of your data production. Spend now or let it grow?`,
      `Harcanmayan veri her saniye %${DI_PCT} faiz kazanır, en fazla veri üretiminin %${DI_CAP}'si kadar. Şimdi mi harca, büyüsün mü?`,
      `Dados não gastos rendem ${DI_PCT}% por segundo, até ${DI_CAP}% da sua produção de dados. Gastar agora ou deixar crescer?`,
      `Los datos sin gastar rinden un ${DI_PCT}% por segundo, hasta el ${DI_CAP}% de tu producción de datos. ¿Gastar o dejar crecer?`,
      `Непотраченные данные приносят ${DI_PCT}% в секунду, но не больше ${DI_CAP}% производства данных. Тратить или копить?`,
      `未花费的数据每秒获得 ${DI_PCT}% 利息，上限为数据产量的 ${DI_CAP}%。现在花掉，还是让它增长？`,
    ],
  },
  {
    id: "power_grid", path: "miner", tier: 2, cost: 2,
    name: ["Power Grid", "Güç Şebekesi", "Rede Elétrica", "Red Eléctrica", "Энергосеть", "供电网络"],
    desc: [
      `Data machines power your rigs: every ${POWER_GRID_LEVELS}-level checkpoint on a data machine gives all rigs +${PG_PCT}% crypto.`,
      `Veri makineleri kripto makinelerini besler: bir veri makinesindeki her ${POWER_GRID_LEVELS} seviyelik eşik, tüm kripto üretimine +%${PG_PCT} verir.`,
      `Máquinas de dados alimentam os rigs: cada marco de ${POWER_GRID_LEVELS} níveis em uma delas dá +${PG_PCT}% de cripto a todos os rigs.`,
      `Las máquinas de datos alimentan tus equipos: cada hito de ${POWER_GRID_LEVELS} niveles en una de ellas da +${PG_PCT}% de cripto a todos.`,
      `Машины данных питают фермы: каждый рубеж в ${POWER_GRID_LEVELS} уровней на машине данных даёт всем фермам +${PG_PCT}% крипты.`,
      `数据机器为矿机供电：数据机器每达到一个 ${POWER_GRID_LEVELS} 级检查点，所有矿机的加密货币产量 +${PG_PCT}%。`,
    ],
  },
  {
    id: "final_sprint", path: "miner", tier: 3, cost: 3,
    name: ["Final Sprint", "Son Depar", "Arrancada Final", "Sprint Final", "Финальный рывок", "最后冲刺"],
    desc: [
      `Once you hold ${FS_PCT}% of the crypto for your next ascension, all rigs run x${FINAL_SPRINT_MULTIPLIER}.`,
      `Sıradaki yükseliş için gereken kriptonun %${FS_PCT}'sine ulaşınca tüm kripto makineleri x${FINAL_SPRINT_MULTIPLIER} çalışır.`,
      `Ao ter ${FS_PCT}% da cripto da próxima ascensão, todos os rigs rodam a x${FINAL_SPRINT_MULTIPLIER}.`,
      `Al tener el ${FS_PCT}% de la cripto de tu próxima ascensión, todos los equipos van a x${FINAL_SPRINT_MULTIPLIER}.`,
      `Когда накоплено ${FS_PCT}% крипты для следующего вознесения, все фермы работают x${FINAL_SPRINT_MULTIPLIER}.`,
      `当你持有下次飞升所需加密货币的 ${FS_PCT}% 时，所有矿机以 x${FINAL_SPRINT_MULTIPLIER} 运行。`,
    ],
  },
];

export const SKILL_PATHS: Array<{ id: SkillPath; color: string; name: L6; hint: L6 }> = [
  {
    id: "clicker", color: "#f472b6",
    name: ["Clicker", "Tıklayıcı", "Clicador", "Clicador", "Кликер", "点击流"],
    hint: ["For active play", "Aktif oyun için", "Para jogo ativo", "Para juego activo", "Для активной игры", "适合主动游玩"],
  },
  {
    id: "automation", color: "#34d399",
    name: ["Automation", "Otomasyon", "Automação", "Automatización", "Автоматизация", "自动化"],
    hint: ["For idle play", "Boşta oyun için", "Para jogo ocioso", "Para juego pasivo", "Для АФК-игры", "适合挂机"],
  },
  {
    id: "miner", color: "#fbbf24",
    name: ["Miner", "Madenci", "Minerador", "Minero", "Майнер", "矿工"],
    hint: ["For planners", "Plan yapanlar için", "Para quem planeja", "Para quien planifica", "Для стратегов", "适合精打细算"],
  },
];

export const SKILL_TREE_UI: Record<string, L6> = {
  title: ["Skill Tree", "Yetenek Ağacı", "Árvore de Habilidades", "Árbol de Habilidades", "Дерево навыков", "技能树"],
  subtitle: [
    "Skills change the rules of your runs. You can't have them all, so pick a build.",
    "Yetenekler turlarının kurallarını değiştirir. Hepsini birden alamazsın, kendine bir tarz seç.",
    "Habilidades mudam as regras das suas rodadas. Não dá para ter todas, então escolha um estilo.",
    "Las habilidades cambian las reglas de tus partidas. No puedes tenerlas todas: elige un estilo.",
    "Навыки меняют правила забега. Все сразу не взять, поэтому выберите свой стиль.",
    "技能会改变每一轮的规则。无法全部学会，选择你的流派吧。",
  ],
  points: ["Skill Points", "Yetenek Puanı", "Pontos de Habilidade", "Puntos de Habilidad", "Очки навыков", "技能点"],
  learn: ["Learn", "Öğren", "Aprender", "Aprender", "Изучить", "学习"],
  learned: ["Learned", "Öğrenildi", "Aprendida", "Aprendida", "Изучено", "已学会"],
  needPrevious: ["Learn the skill above first", "Önce üstteki yeteneği öğren", "Aprenda antes a habilidade acima", "Aprende antes la habilidad de arriba", "Сначала изучите навык выше", "请先学会上方技能"],
  needPoints: ["Not enough points", "Yeterli puan yok", "Pontos insuficientes", "Puntos insuficientes", "Не хватает очков", "技能点不足"],
  reset: ["Reset for free", "Ücretsiz sıfırla", "Redefinir grátis", "Reiniciar gratis", "Сбросить бесплатно", "免费重置"],
  resetUsed: ["Next free reset after you ascend", "Sıradaki ücretsiz sıfırlama yükselince", "Próxima redefinição grátis após ascender", "Próximo reinicio gratis tras ascender", "Следующий сброс после вознесения", "飞升后可再次免费重置"],
  resetHint: ["One free reset per run.", "Her turda bir ücretsiz sıfırlama hakkın var.", "Uma redefinição grátis por rodada.", "Un reinicio gratis por partida.", "Один бесплатный сброс за забег.", "每轮可免费重置一次。"],
  allPoints: ["All points earned", "Tüm puanlar kazanıldı", "Todos os pontos obtidos", "Todos los puntos conseguidos", "Все очки получены", "已获得全部技能点"],
  nextPoint: ["Next point at ascension", "Sıradaki puan: yükseliş", "Próximo ponto na ascensão", "Próximo punto en la ascensión", "Следующее очко на вознесении", "下一点：飞升"],
  chip: ["Skill Point ready", "Yetenek puanın var", "Ponto de Habilidade disponível", "Punto de Habilidad disponible", "Есть очко навыка", "有可用技能点"],
  sprintOn: ["All rigs run", "Tüm kripto makineleri", "Todos os rigs a", "Todos los equipos a", "Все фермы работают", "所有矿机运行速度"],
};

export const getSkill = (id: SkillId): SkillDef => SKILLS.find(s => s.id === id)!;
const isSkillId = (value: unknown): value is SkillId => SKILLS.some(s => s.id === value);

export interface SkillTreeState {
  learned: SkillId[];
  // Ascension count at which the free reset was last used. A new run (higher count) brings it back.
  resetAt: number | null;
}
export const INITIAL_SKILL_TREE: SkillTreeState = { learned: [], resetAt: null };

// bonus: extra points from challenge perks (Hidden Branch, Deep Branch in lib/challenges.ts).
export const getTotalSkillPoints = (ascensions: number, bonus = 0): number => SKILL_POINT_ASCENSIONS.filter(a => ascensions >= a).length + bonus;
export const getNextSkillPointAscension = (ascensions: number): number | null => SKILL_POINT_ASCENSIONS.find(a => a > ascensions) ?? null;
export const getSpentSkillPoints = (learned: SkillId[]): number => learned.reduce((sum, id) => sum + getSkill(id).cost, 0);
export const getFreeSkillPoints = (state: SkillTreeState, ascensions: number, bonus = 0): number =>
  Math.max(0, getTotalSkillPoints(ascensions, bonus) - getSpentSkillPoints(state.learned));

export type SkillStatus = "learned" | "available" | "need_previous" | "need_points";
export const getSkillStatus = (state: SkillTreeState, ascensions: number, id: SkillId, bonus = 0): SkillStatus => {
  const skill = getSkill(id);
  if (state.learned.includes(id)) return "learned";
  const previous = SKILLS.find(s => s.path === skill.path && s.tier === skill.tier - 1);
  if (previous && !state.learned.includes(previous.id)) return "need_previous";
  return getFreeSkillPoints(state, ascensions, bonus) >= skill.cost ? "available" : "need_points";
};
export const hasLearnableSkill = (state: SkillTreeState, ascensions: number, bonus = 0): boolean =>
  SKILLS.some(s => getSkillStatus(state, ascensions, s.id, bonus) === "available");
export const canResetSkills = (state: SkillTreeState, ascensions: number): boolean =>
  state.learned.length > 0 && state.resetAt !== ascensions;

// Saved as an optional field, so v1.04 saves load without it (then: nothing learned, all earned points free).
// Skills are re-learned in order, which drops unknown ids, broken prerequisites and anything over the budget.
export const migrateSkillTree = (saved: unknown, ascensions: number, bonus = 0): SkillTreeState => {
  const s = (saved || {}) as Partial<SkillTreeState>;
  const wanted = Array.isArray(s.learned) ? s.learned.filter(isSkillId) : [];
  const state: SkillTreeState = {
    learned: [],
    resetAt: typeof s.resetAt === "number" && Number.isFinite(s.resetAt) ? s.resetAt : null,
  };
  for (const skill of [...SKILLS].sort((a, b) => a.tier - b.tier)) {
    if (wanted.includes(skill.id) && getSkillStatus(state, ascensions, skill.id, bonus) === "available") state.learned.push(skill.id);
  }
  return state;
};

// ---------------------------------------------------------------------------------------------
// Effects (pure, shared by the game loop, offline progress and the pacing sim)
// ---------------------------------------------------------------------------------------------
type MachineLike = Pick<Upgrade, "id" | "category" | "count" | "effect" | "baseCost" | "costMultiplier">;
const isDataMachine = (u: MachineLike) => u.effect.type === "production" && u.effect.resource === "data";

/** Data Interest: extra data per second from the unspent stock. */
export const getDataInterest = (learned: SkillId[], dataAmount: number, dataPerSecond: number): number =>
  learned.includes("data_interest")
    ? Math.max(0, Math.min(dataAmount * DATA_INTEREST_PER_SECOND, dataPerSecond * DATA_INTEREST_CAP))
    : 0;

/** Power Grid: checkpoints passed by all data machines. */
export const getPowerGridCheckpoints = (upgrades: MachineLike[]): number =>
  upgrades.reduce((sum, u) => (isDataMachine(u) ? sum + Math.min(POWER_GRID_MAX_CHECKPOINTS, Math.floor(u.count / POWER_GRID_LEVELS)) : sum), 0);

export const getSkillRunMods = (learned: SkillId[], ctx: { upgrades: MachineLike[]; autopilot: boolean; sprint: boolean }): { data: number; crypto: number } => ({
  data: learned.includes("autopilot") && ctx.autopilot ? AUTOPILOT_MULTIPLIER : 1,
  crypto:
    (learned.includes("power_grid") ? 1 + getPowerGridCheckpoints(ctx.upgrades) * POWER_GRID_PER_CHECKPOINT : 1) *
    (learned.includes("final_sprint") && ctx.sprint ? FINAL_SPRINT_MULTIPLIER : 1),
});

/** Self-Replication: the owned data machine whose next level costs the least. */
export const getReplicationTarget = <T extends MachineLike>(upgrades: T[]): T | null => {
  let best: T | null = null;
  let bestCost = Infinity;
  for (const u of upgrades) {
    if (!isDataMachine(u) || u.count <= 0) continue;
    const cost = (u.baseCost.data ?? 0) * Math.pow(u.costMultiplier, u.count);
    if (cost < bestCost) { best = u; bestCost = cost; }
  }
  return best;
};

/** Cascade Build: the machine one tier below in the same category (null for the first tier). */
export const getCascadeTarget = <T extends MachineLike>(upgrades: T[], boughtId: string): T | null => {
  const bought = upgrades.find(u => u.id === boughtId);
  if (!bought || bought.effect.type !== "production") return null;
  const line = upgrades.filter(u => u.category === bought.category && u.effect.type === "production");
  return line[line.findIndex(u => u.id === boughtId) - 1] ?? null;
};

// ---------------------------------------------------------------------------------------------
// Live signals for the HUD. Kept outside React state so a click or a proc never re-renders the game screen.
// ---------------------------------------------------------------------------------------------
export interface SkillProc { upgradeId: string; text: string; color: string }
const procListeners = new Set<(proc: SkillProc) => void>();
export const emitSkillProc = (proc: SkillProc) => procListeners.forEach(listener => listener(proc));
export const onSkillProc = (listener: (proc: SkillProc) => void) => {
  procListeners.add(listener);
  return () => { procListeners.delete(listener); };
};

let timeBreakerClicks = 0;
const clickListeners = new Set<() => void>();
export const getTimeBreakerClicks = () => timeBreakerClicks;
export const setTimeBreakerClicks = (value: number) => {
  timeBreakerClicks = value;
  clickListeners.forEach(listener => listener());
};
export const subscribeTimeBreakerClicks = (listener: () => void) => {
  clickListeners.add(listener);
  return () => { clickListeners.delete(listener); };
};
