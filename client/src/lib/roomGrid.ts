// v1.05 Room Grid: where a machine stands in the room is a real choice from layer 3 on (2 breaches done).
//
// Three rules, each one readable on the floor at a glance:
// - LINK: two machines of the same colour (data = cyan, crypto rigs = red) side by side share power. Each such
//   neighbour gives the machine +LINK_BONUS output. The floor shows a glowing cable between them.
// - HEAT: a machine touching HEAT_LIMIT or more machines (any colour) overheats and loses its link bonus. It never
//   drops below its normal output. The tower flickers red.
// - CORE TAP: a few cracked floor tiles where the Core leaks power. A machine on one gets +TAP_BONUS and cannot
//   overheat. The taps move every chapter (10 layers), so each chapter asks for a new layout.
//
// The bonus is per machine (it multiplies that machine's own output), so the choice is which machine goes where:
// the best rig on a tap with rigs around it is worth far more than a cheap miner there.
// Nothing here ever lowers production: a player who never opens Arrange Room just gets the links their machines
// happen to have. Old saves keep their layout; it is scored by the same rules.
//
// Pure functions only (no React): the sim, the save loader, the room and the UI all share this.
import { resolveRoomMachines, type MachinePosition } from "@/components/game/roomLayout";

export const ROOM_GRID_UNLOCK_ASCENSION = 2;
export const LINK_BONUS = 0.08;
export const TAP_BONUS = 0.15;
export const HEAT_LIMIT = 3;

export type MachineFamily = "data" | "crypto";

/** Core tap tiles per chapter (row, col on the 8x8 floor). Index 5 = the Abyss past layer 50. */
const TAPS_BY_CHAPTER: Array<Array<[number, number]>> = [
  [[2, 2], [5, 4], [1, 6]],
  [[3, 1], [6, 5], [2, 5]],
  [[1, 3], [4, 6], [6, 1]],
  [[2, 4], [5, 2], [6, 6]],
  [[3, 3], [1, 6], [6, 4]],
  [[4, 4], [1, 1], [6, 6]],
];

export const isRoomGridUnlocked = (totalAscensions: number): boolean => totalAscensions >= ROOM_GRID_UNLOCK_ASCENSION;

/** Chapter of the layer being broken now (0-4), 5 past layer 50. */
export const getGridChapter = (totalAscensions: number): number => Math.min(5, Math.floor(Math.max(0, totalAscensions) / 10));

export const getCoreTaps = (totalAscensions: number): Array<{ row: number; col: number }> =>
  TAPS_BY_CHAPTER[getGridChapter(totalAscensions)].map(([row, col]) => ({ row, col }));

export interface GridMachine {
  upgradeId: string;
  row: number;
  col: number;
  family: MachineFamily;
  /** Machines on the four sides, any colour. */
  neighbours: number;
  /** Same-colour machines on the four sides that carry power (neither end overheated). */
  links: number;
  onTap: boolean;
  overheated: boolean;
  /** Extra output as a fraction (0.24 = +24%). */
  bonus: number;
}

export interface GridLink {
  a: { row: number; col: number };
  b: { row: number; col: number };
  family: MachineFamily;
  /** False when either end is overheated: the cable is drawn dim. */
  live: boolean;
}

export interface RoomGridState {
  enabled: boolean;
  taps: Array<{ row: number; col: number }>;
  machines: GridMachine[];
  links: GridLink[];
  /** Output multiplier per machine id (1 = no bonus). Empty when the grid is locked. */
  boosts: Record<string, number>;
  liveLinks: number;
  overheated: number;
  onTap: number;
  /** Machines on a Core tap with 2+ same-colour links (the layer-4 quest). */
  tapWithLinks: number;
  /** Weighted gain on the whole data / crypto output, as a fraction (only when weights are given). */
  dataGain: number;
  cryptoGain: number;
}

type UpgradeLike = { id: string; count?: number; effect?: { type?: string; resource?: string } };

const familyOf = (upgrade: UpgradeLike | undefined): MachineFamily | null => {
  if (!upgrade || upgrade.effect?.type !== "production") return null;
  if (upgrade.effect.resource === "data") return "data";
  if (upgrade.effect.resource === "crypto") return "crypto";
  return null;
};

const key = (row: number, col: number) => `${row}:${col}`;
const SIDES: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Scores the room as it is drawn (same tile resolver as the room, so what you see is what you get).
 * `weights`: current output per machine id, to report the gain on the whole data / crypto output.
 */
export function computeRoomGrid(
  upgrades: ReadonlyArray<UpgradeLike>,
  machinePositions: MachinePosition[],
  totalAscensions: number,
  weights?: Record<string, number>,
): RoomGridState {
  const enabled = isRoomGridUnlocked(totalAscensions);
  const taps = getCoreTaps(totalAscensions);
  const byId = new Map(upgrades.map(u => [u.id, u]));
  const placed = resolveRoomMachines(upgrades as any[], machinePositions)
    .map(m => ({ upgradeId: m.upgradeId, row: m.gridRow, col: m.gridCol, family: familyOf(byId.get(m.upgradeId)) }))
    .filter((m): m is { upgradeId: string; row: number; col: number; family: MachineFamily } => m.family !== null);

  const at = new Map(placed.map(m => [key(m.row, m.col), m]));
  const tapSet = new Set(taps.map(t => key(t.row, t.col)));

  // Pass 1: heat (any colour counts). Pass 2: links, only between two machines that are not overheated, so a
  // hot machine's cables go dark on both ends.
  const heat = placed.map(m => {
    let neighbours = 0;
    for (const [dr, dc] of SIDES) if (at.has(key(m.row + dr, m.col + dc))) neighbours += 1;
    const onTap = tapSet.has(key(m.row, m.col));
    return { ...m, neighbours, onTap, overheated: !onTap && neighbours >= HEAT_LIMIT };
  });
  const hotTiles = new Set(heat.filter(m => m.overheated).map(m => key(m.row, m.col)));
  const machines: GridMachine[] = heat.map(m => {
    let links = 0;
    if (!m.overheated) {
      for (const [dr, dc] of SIDES) {
        const k = key(m.row + dr, m.col + dc);
        const other = at.get(k);
        if (other && other.family === m.family && !hotTiles.has(k)) links += 1;
      }
    }
    const bonus = enabled ? links * LINK_BONUS + (m.onTap ? TAP_BONUS : 0) : 0;
    return { ...m, links, bonus };
  });

  const state = new Map(machines.map(m => [key(m.row, m.col), m]));
  const links: GridLink[] = [];
  for (const m of machines) {
    for (const [dr, dc] of [[1, 0], [0, 1]] as Array<[number, number]>) {
      const other = state.get(key(m.row + dr, m.col + dc));
      if (!other || other.family !== m.family) continue;
      // Drawn for every same-colour pair; dim when one end is overheated.
      links.push({ a: { row: m.row, col: m.col }, b: { row: other.row, col: other.col }, family: m.family, live: !m.overheated && !other.overheated });
    }
  }

  const boosts: Record<string, number> = {};
  if (enabled) for (const m of machines) if (m.bonus > 0) boosts[m.upgradeId] = 1 + m.bonus;

  const gain = (family: MachineFamily) => {
    if (!weights || !enabled) return 0;
    let base = 0;
    let boosted = 0;
    for (const m of machines) {
      if (m.family !== family) continue;
      const w = weights[m.upgradeId] ?? 0;
      base += w;
      boosted += w * (1 + m.bonus);
    }
    return base > 0 ? boosted / base - 1 : 0;
  };

  return {
    enabled,
    taps,
    machines,
    links,
    boosts,
    liveLinks: enabled ? links.filter(l => l.live).length : 0,
    overheated: enabled ? machines.filter(m => m.overheated).length : 0,
    onTap: enabled ? machines.filter(m => m.onTap).length : 0,
    tapWithLinks: enabled ? machines.filter(m => m.onTap && m.links >= 2).length : 0,
    dataGain: gain("data"),
    cryptoGain: gain("crypto"),
  };
}

/**
 * Layout after dragging `upgradeId` to (row, col), as the full list to save. Every machine on the floor is saved
 * where it stands now, so moving one never makes the others jump. A machine already on the target tile swaps
 * places with the dragged one. Saved spots of machines not owned this run are kept, unless the new layout takes
 * their tile.
 */
export function moveMachineInLayout(
  upgrades: ReadonlyArray<UpgradeLike>,
  machinePositions: MachinePosition[],
  upgradeId: string,
  row: number,
  col: number,
): MachinePosition[] {
  const current = resolveRoomMachines(upgrades as any[], machinePositions);
  const dragged = current.find(m => m.upgradeId === upgradeId);
  const occupant = current.find(m => m.gridRow === row && m.gridCol === col && m.upgradeId !== upgradeId);
  const next: MachinePosition[] = current.map(m => {
    if (m.upgradeId === upgradeId) return { upgradeId: m.upgradeId, gridX: col, gridY: row };
    if (occupant && m.upgradeId === occupant.upgradeId && dragged) return { upgradeId: m.upgradeId, gridX: dragged.gridCol, gridY: dragged.gridRow };
    return { upgradeId: m.upgradeId, gridX: m.gridCol, gridY: m.gridRow };
  });
  if (!dragged) next.push({ upgradeId, gridX: col, gridY: row });
  const onFloor = new Set(next.map(p => p.upgradeId));
  const taken = new Set(next.map(p => `${p.gridX}:${p.gridY}`));
  const kept = machinePositions.filter(p => !onFloor.has(p.upgradeId) && !taken.has(`${p.gridX}:${p.gridY}`));
  return [...next, ...kept];
}
