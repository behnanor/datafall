// v1.05 challenges: 10 challenge runs spread over ascensions 8-30 (there used to be 4, all at 30).
// Starting one restarts the current run with a handicap; ascending while it is active completes it.
// The four v1.03 challenges keep their flat bonus (saves already have them). The six new ones give a
// perk instead: a permanent rule change, like an extra skill tree point or a guaranteed crit.
// Kept out of useGame.ts so the pacing sim can import the same rules. Every string is an L6 tuple.
import type { L6 } from "./bossVariants";
import type { RunMods } from "./runVariety";

export type ChallengeId =
  | "no_clicks" | "throttled_grid" | "sprint" | "short_circuit" | "air_gap"
  | "half_crypto" | "market_crash" | "monoculture" | "blind_descent" | "bare_metal";

export type ChallengePerkId = "quick_boot" | "overcharge" | "wide_offer" | "hidden_branch" | "specialist" | "deep_branch";

export interface ChallengeBoost { productionBoost?: number; clickBoost?: number; critBoost?: number; cryptoBoost?: number; critDamageBoost?: number }

export interface ChallengeDef {
  id: ChallengeId;
  unlockAscension: number;
  // Flat reward (the v1.03 challenges) or a perk (the v1.05 ones).
  reward: ChallengeBoost;
  perk?: ChallengePerkId;
  // Handicap as run multipliers (the rest are rules checked in useGame).
  mods?: Partial<RunMods>;
}

export const CHALLENGE_UNLOCK_ASCENSION = 8;
export const CHALLENGE_SPRINT_LIMIT_SECONDS = 30 * 60;
export const MONOCULTURE_MAX_TYPES = 4;
export const QUICK_BOOT_LEVELS = 10;
export const QUICK_BOOT_DATA_MACHINES = 3;
export const OVERCHARGE_EVERY = 10;
export const SPECIALIST_MULTIPLIER = 2;
export const WIDE_OFFER_SIZE = 4;

export const CHALLENGES: ChallengeDef[] = [
  { id: "no_clicks", unlockAscension: CHALLENGE_UNLOCK_ASCENSION, reward: { productionBoost: 10 } },
  { id: "throttled_grid", unlockAscension: 10, reward: {}, perk: "quick_boot", mods: { data: 0.5 } },
  { id: "sprint", unlockAscension: 12, reward: { clickBoost: 15 } },
  { id: "short_circuit", unlockAscension: 14, reward: {}, perk: "overcharge" },
  { id: "air_gap", unlockAscension: 16, reward: {}, perk: "wide_offer" },
  { id: "half_crypto", unlockAscension: 20, reward: { cryptoBoost: 10 } },
  { id: "market_crash", unlockAscension: 22, reward: {}, perk: "hidden_branch", mods: { sell: 0.4 } },
  { id: "monoculture", unlockAscension: 25, reward: {}, perk: "specialist" },
  { id: "blind_descent", unlockAscension: 28, reward: {}, perk: "deep_branch" },
  { id: "bare_metal", unlockAscension: 30, reward: { productionBoost: 5, clickBoost: 5, cryptoBoost: 5 } },
];
export const CHALLENGE_UNLOCK_LEVELS = CHALLENGES.map(c => c.unlockAscension);

export interface ChallengeState {
  active: ChallengeId | null;
  completed: ChallengeId[];
}
export const INITIAL_CHALLENGES: ChallengeState = { active: null, completed: [] };
export const isChallengeId = (value: unknown): value is ChallengeId => CHALLENGES.some(c => c.id === value);
export const getChallenge = (id: ChallengeId): ChallengeDef => CHALLENGES.find(c => c.id === id)!;
export const migrateChallenges = (saved: unknown): ChallengeState => {
  const s = (saved || {}) as Partial<ChallengeState>;
  return {
    active: isChallengeId(s.active) ? s.active : null,
    completed: Array.isArray(s.completed) ? Array.from(new Set(s.completed.filter(isChallengeId))) : [],
  };
};

export const hasPerk = (completed: readonly ChallengeId[], perk: ChallengePerkId): boolean =>
  CHALLENGES.some(c => c.perk === perk && completed.includes(c.id));
/** Extra skill tree points from Hidden Branch and Deep Branch. */
export const getChallengeSkillPoints = (completed: readonly ChallengeId[]): number =>
  (hasPerk(completed, "hidden_branch") ? 1 : 0) + (hasPerk(completed, "deep_branch") ? 1 : 0);
/** Handicap multipliers of the active challenge (null when none or rule-only). */
export const getChallengeMods = (active: ChallengeId | null): Partial<RunMods> | null =>
  (active ? getChallenge(active).mods ?? null : null);

type MachineLike = { id: string; category: string; count: number; effect: { type: string; resource?: string } };
const isDataMachine = (u: MachineLike) => u.effect.type === "production" && u.effect.resource === "data";

/** Monoculture: a data machine of a new type can't be built once 4 types are owned. */
export const isBlockedByMonoculture = (active: ChallengeId | null, upgrades: MachineLike[], upgradeId: string): boolean => {
  if (active !== "monoculture") return false;
  const target = upgrades.find(u => u.id === upgradeId);
  if (!target || !isDataMachine(target) || target.count > 0) return false;
  return upgrades.filter(u => isDataMachine(u) && u.count > 0).length >= MONOCULTURE_MAX_TYPES;
};

/** Specialist: the id of the data machine with the most levels (the later one on a tie). */
export const getSpecialistId = (upgrades: MachineLike[]): string | null => {
  let best: MachineLike | null = null;
  for (const u of upgrades) if (isDataMachine(u) && u.count > 0 && (!best || u.count >= best.count)) best = u;
  return best?.id ?? null;
};

/** Quick Boot: the first data machines and the first crypto rig start a run with free levels. */
export const applyQuickBoot = <T extends MachineLike & { baseCost: Record<string, number | undefined>; costMultiplier: number; cost?: unknown }>(
  upgrades: T[], completed: readonly ChallengeId[],
): T[] => {
  if (!hasPerk(completed, "quick_boot")) return upgrades;
  const dataIds = upgrades.filter(isDataMachine).slice(0, QUICK_BOOT_DATA_MACHINES).map(u => u.id);
  const rig = upgrades.find(u => u.effect.type === "production" && u.effect.resource === "crypto");
  const boosted = new Set([...dataIds, ...(rig ? [rig.id] : [])]);
  return upgrades.map(u => {
    if (!boosted.has(u.id)) return u;
    const count = u.count + QUICK_BOOT_LEVELS;
    const cost: Record<string, number> = {};
    for (const [key, val] of Object.entries(u.baseCost)) cost[key] = Math.floor((val || 0) * Math.pow(u.costMultiplier, count));
    return { ...u, count, cost };
  });
};

// ---------------------------------------------------------------------------------------------
// Texts
// ---------------------------------------------------------------------------------------------
export const CHALLENGE_TEXT: Record<ChallengeId, { name: L6; rule: L6 }> = {
  no_clicks: {
    name: ["Hands Off", "Eller Uzakta", "Mãos Livres", "Manos Fuera", "Руки прочь", "放手一搏"],
    rule: ["Clicks earn nothing. Ascend on production alone.", "Tıklamalar hiçbir şey kazandırmaz. Sadece üretimle yüksel.", "Cliques não rendem nada. Ascenda só com produção.", "Los clics no dan nada. Asciende solo con producción.", "Клики ничего не дают. Вознеситесь только на производстве.", "点击没有任何收益，只靠产量飞升。"],
  },
  throttled_grid: {
    name: ["Throttled Grid", "Kısık Şebeke", "Rede Estrangulada", "Red Estrangulada", "Задушенная сеть", "限流电网"],
    rule: ["Data production is halved.", "Veri üretimi yarıya iner.", "A produção de dados cai pela metade.", "La producción de datos se reduce a la mitad.", "Производство данных уменьшено вдвое.", "数据产量减半。"],
  },
  sprint: {
    name: ["Overclock Sprint", "Hız Koşusu", "Sprint Overclock", "Sprint Overclock", "Разгонный спринт", "超频冲刺"],
    rule: ["Ascend within 30 minutes.", "30 dakika içinde yüksel.", "Ascenda em até 30 minutos.", "Asciende en menos de 30 minutos.", "Вознеситесь за 30 минут.", "在 30 分钟内飞升。"],
  },
  short_circuit: {
    name: ["Short Circuit", "Kısa Devre", "Curto-Circuito", "Cortocircuito", "Короткое замыкание", "短路"],
    rule: ["No critical clicks at all, not even from Crit Boost pickups.", "Hiç kritik tıklama yok, Kritik Güçlendirme bonusuyla bile.", "Nenhum clique crítico, nem com o bônus de Crítico.", "Ningún clic crítico, ni siquiera con el bonus de Crítico.", "Никаких критических кликов, даже с бонусом крита.", "完全没有暴击，暴击拾取物也无效。"],
  },
  air_gap: {
    name: ["Air Gap", "Hava Boşluğu", "Isolamento", "Aislamiento", "Воздушный зазор", "物理隔离"],
    rule: ["No Network Events and no Run Protocol.", "Ağ Olayı yok, Tur Protokolü yok.", "Sem Eventos de Rede e sem Protocolo.", "Sin Eventos de Red y sin Protocolo.", "Нет сетевых событий и протокола забега.", "没有网络事件，也没有本轮协议。"],
  },
  half_crypto: {
    name: ["Crypto Drought", "Kripto Kuraklığı", "Seca de Cripto", "Sequía de Cripto", "Криптозасуха", "加密干旱"],
    rule: ["All crypto production is halved.", "Tüm kripto üretimi yarıya iner.", "Toda a produção de cripto cai pela metade.", "Toda la producción de cripto se reduce a la mitad.", "Вся добыча крипты уменьшена вдвое.", "所有加密货币产量减半。"],
  },
  market_crash: {
    name: ["Market Crash", "Piyasa Çöküşü", "Quebra do Mercado", "Crac del Mercado", "Обвал рынка", "市场崩盘"],
    rule: ["Selling data gives 60% fewer Nodes, paying with data too.", "Veri satışı %60 daha az Dizin verir, veriyle ödemede de.", "Vender dados dá 60% menos Nodes, também ao pagar com dados.", "Vender datos da un 60% menos de Nodos, también al pagar con datos.", "Продажа данных даёт на 60% меньше узлов, и при оплате данными тоже.", "出售数据获得的节点 -60%，用数据支付时也一样。"],
  },
  monoculture: {
    name: ["Monoculture", "Tek Tip", "Monocultura", "Monocultivo", "Монокультура", "单一栽培"],
    rule: [`Build at most ${MONOCULTURE_MAX_TYPES} kinds of data machine.`, `En fazla ${MONOCULTURE_MAX_TYPES} çeşit veri makinesi kurabilirsin.`, `Construa no máximo ${MONOCULTURE_MAX_TYPES} tipos de máquina de dados.`, `Construye como máximo ${MONOCULTURE_MAX_TYPES} tipos de máquina de datos.`, `Можно построить не больше ${MONOCULTURE_MAX_TYPES} видов машин данных.`, `最多只能建造 ${MONOCULTURE_MAX_TYPES} 种数据机器。`],
  },
  blind_descent: {
    name: ["Blind Descent", "Kör İniş", "Descida às Cegas", "Descenso a Ciegas", "Слепой спуск", "盲目下潜"],
    rule: ["Your skills are switched off for the run.", "Yeteneklerin bu tur boyunca kapalı.", "Suas habilidades ficam desligadas na rodada.", "Tus habilidades quedan desactivadas en la partida.", "Навыки отключены на весь забег.", "本轮你的技能全部失效。"],
  },
  bare_metal: {
    name: ["Bare Metal", "Çıplak Metal", "Metal Puro", "Metal Desnudo", "Голое железо", "裸机"],
    rule: ["Cosmetic and relic bonuses are turned off.", "Kozmetik ve relik bonusları kapalı.", "Bônus de cosméticos e relíquias desligados.", "Bonos de cosméticos y reliquias desactivados.", "Бонусы косметики и реликвий отключены.", "外观与遗物加成全部关闭。"],
  },
};

export const CHALLENGE_PERK_TEXT: Record<ChallengePerkId, { name: L6; desc: L6 }> = {
  quick_boot: {
    name: ["Quick Boot", "Hızlı Açılış", "Inicialização Rápida", "Arranque Rápido", "Быстрый запуск", "快速启动"],
    desc: [
      `Every new run starts with ${QUICK_BOOT_LEVELS} free levels on your first ${QUICK_BOOT_DATA_MACHINES} data machines and your first rig.`,
      `Her yeni tur ilk ${QUICK_BOOT_DATA_MACHINES} veri makinende ve ilk kripto makinende ${QUICK_BOOT_LEVELS} bedava seviyeyle başlar.`,
      `Toda rodada nova começa com ${QUICK_BOOT_LEVELS} níveis grátis nas suas ${QUICK_BOOT_DATA_MACHINES} primeiras máquinas de dados e no primeiro rig.`,
      `Cada partida nueva empieza con ${QUICK_BOOT_LEVELS} niveles gratis en tus ${QUICK_BOOT_DATA_MACHINES} primeras máquinas de datos y tu primer equipo.`,
      `Каждый забег начинается с ${QUICK_BOOT_LEVELS} бесплатными уровнями первых ${QUICK_BOOT_DATA_MACHINES} машин данных и первой фермы.`,
      `每轮开局时，前 ${QUICK_BOOT_DATA_MACHINES} 台数据机器和第一台矿机各免费获得 ${QUICK_BOOT_LEVELS} 级。`,
    ],
  },
  overcharge: {
    name: ["Overcharge", "Aşırı Yük", "Sobrecarga", "Sobrecarga", "Перегрузка", "过载"],
    desc: [
      `Every ${OVERCHARGE_EVERY}th click is a guaranteed critical hit.`,
      `Her ${OVERCHARGE_EVERY}. tıklama kesin kritik vuruş olur.`,
      `A cada ${OVERCHARGE_EVERY} cliques, um é crítico garantido.`,
      `Cada ${OVERCHARGE_EVERY} clics, uno es crítico seguro.`,
      `Каждый ${OVERCHARGE_EVERY}-й клик гарантированно критический.`,
      `每第 ${OVERCHARGE_EVERY} 次点击必定暴击。`,
    ],
  },
  wide_offer: {
    name: ["Wide Offer", "Geniş Seçenek", "Oferta Ampla", "Oferta Amplia", "Широкий выбор", "更多选择"],
    desc: [
      `The Run Protocol picker offers ${WIDE_OFFER_SIZE} protocols instead of 3.`,
      `Tur Protokolü seçiminde 3 yerine ${WIDE_OFFER_SIZE} protokol çıkar.`,
      `A escolha de Protocolo oferece ${WIDE_OFFER_SIZE} protocolos em vez de 3.`,
      `La elección de Protocolo ofrece ${WIDE_OFFER_SIZE} protocolos en lugar de 3.`,
      `При выборе протокола предлагается ${WIDE_OFFER_SIZE} варианта вместо 3.`,
      `本轮协议可选项从 3 个增加到 ${WIDE_OFFER_SIZE} 个。`,
    ],
  },
  hidden_branch: {
    name: ["Hidden Branch", "Gizli Dal", "Ramo Oculto", "Rama Oculta", "Скрытая ветвь", "隐藏分支"],
    desc: ["+1 Skill Point for the Skill Tree.", "Yetenek Ağacı için +1 Yetenek Puanı.", "+1 Ponto de Habilidade para a Árvore.", "+1 Punto de Habilidad para el Árbol.", "+1 очко навыка для дерева.", "技能树 +1 技能点。"],
  },
  specialist: {
    name: ["Specialist", "Uzman", "Especialista", "Especialista", "Специалист", "专精"],
    desc: [
      `Your data machine with the most levels produces x${SPECIALIST_MULTIPLIER}.`,
      `En çok seviyeli veri makinen x${SPECIALIST_MULTIPLIER} üretir.`,
      `Sua máquina de dados com mais níveis produz x${SPECIALIST_MULTIPLIER}.`,
      `Tu máquina de datos con más niveles produce x${SPECIALIST_MULTIPLIER}.`,
      `Машина данных с наибольшим уровнем производит x${SPECIALIST_MULTIPLIER}.`,
      `等级最高的数据机器产量 x${SPECIALIST_MULTIPLIER}。`,
    ],
  },
  deep_branch: {
    name: ["Deep Branch", "Derin Dal", "Ramo Profundo", "Rama Profunda", "Глубокая ветвь", "深层分支"],
    desc: ["+1 Skill Point for the Skill Tree.", "Yetenek Ağacı için +1 Yetenek Puanı.", "+1 Ponto de Habilidade para a Árvore.", "+1 Punto de Habilidad para el Árbol.", "+1 очко навыка для дерева.", "技能树 +1 技能点。"],
  },
};

export const CHALLENGE_UI: Record<string, L6> = {
  unlocked: ["New challenge unlocked", "Yeni meydan okuma açıldı", "Novo desafio liberado", "Nuevo desafío desbloqueado", "Открыто новое испытание", "新挑战已解锁"],
  perk: ["Perk", "Kalıcı yetenek", "Vantagem", "Ventaja", "Перк", "永久特性"],
  monocultureBlocked: [
    `Monoculture: only ${MONOCULTURE_MAX_TYPES} kinds of data machine`,
    `Tek Tip: sadece ${MONOCULTURE_MAX_TYPES} çeşit veri makinesi`,
    `Monocultura: só ${MONOCULTURE_MAX_TYPES} tipos de máquina de dados`,
    `Monocultivo: solo ${MONOCULTURE_MAX_TYPES} tipos de máquina de datos`,
    `Монокультура: только ${MONOCULTURE_MAX_TYPES} вида машин данных`,
    `单一栽培：只能有 ${MONOCULTURE_MAX_TYPES} 种数据机器`,
  ],
  progress: ["completed", "tamamlandı", "concluídos", "completados", "пройдено", "已完成"],
};
