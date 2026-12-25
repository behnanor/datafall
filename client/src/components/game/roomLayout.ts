// Where every machine stands and which colours it has. Shared by the classic (HTML/SVG) room and the WebGL room.

export type MachineVariant = 'data' | 'data_gold' | 'crypto' | 'quantum' | 'ai' | 'botnet' | 'defi' | 'neural' | 'singularity' | 'mining1' | 'mining2' | 'mining3' | 'mining4' | 'mining5' | 'overclock' | 'mining6'
  // v1.05 extra tiers
  | 'relay' | 'photonic' | 'hive' | 'orbital' | 'mining_gpu' | 'mining_cryo';

export const VARIANT_COLORS: Record<MachineVariant, { primary: string; secondary: string; glow: string }> = {
  data: { primary: '#06b6d4', secondary: '#0891b2', glow: 'rgba(6, 182, 212, 0.6)' },
  data_gold: { primary: '#fbbf24', secondary: '#f59e0b', glow: 'rgba(251, 191, 36, 0.6)' },
  crypto: { primary: '#10b981', secondary: '#059669', glow: 'rgba(16, 185, 129, 0.6)' },
  quantum: { primary: '#a855f7', secondary: '#9333ea', glow: 'rgba(168, 85, 247, 0.6)' },
  ai: { primary: '#ec4899', secondary: '#db2777', glow: 'rgba(236, 72, 153, 0.6)' },
  botnet: { primary: '#f97316', secondary: '#ea580c', glow: 'rgba(249, 115, 22, 0.6)' },
  defi: { primary: '#facc15', secondary: '#eab308', glow: 'rgba(250, 204, 21, 0.6)' },
  neural: { primary: '#22c55e', secondary: '#16a34a', glow: 'rgba(34, 197, 94, 0.6)' },
  singularity: { primary: '#e879f9', secondary: '#d946ef', glow: 'rgba(232, 121, 249, 0.7)' },
  mining1: { primary: '#fca5a5', secondary: '#f87171', glow: 'rgba(252, 165, 165, 0.6)' },
  mining2: { primary: '#f87171', secondary: '#ef4444', glow: 'rgba(248, 113, 113, 0.6)' },
  mining3: { primary: '#ef4444', secondary: '#dc2626', glow: 'rgba(239, 68, 68, 0.6)' },
  mining4: { primary: '#dc2626', secondary: '#b91c1c', glow: 'rgba(220, 38, 38, 0.6)' },
  mining5: { primary: '#b91c1c', secondary: '#991b1b', glow: 'rgba(185, 28, 28, 0.7)' },
  // Overclock tier: hot orange/white, distinct from the violet singularity and red rigs.
  overclock: { primary: '#fb923c', secondary: '#f97316', glow: 'rgba(251, 146, 60, 0.8)' },
  // White-hot, clearly apart from the gold Server Rack.
  mining6: { primary: '#f8fafc', secondary: '#fdba74', glow: 'rgba(255, 237, 213, 0.9)' },
  // v1.05 extra tiers: each one a hue no other machine has.
  relay: { primary: '#38bdf8', secondary: '#0284c7', glow: 'rgba(56, 189, 248, 0.6)' },
  photonic: { primary: '#818cf8', secondary: '#6366f1', glow: 'rgba(129, 140, 248, 0.65)' },
  hive: { primary: '#a3e635', secondary: '#65a30d', glow: 'rgba(163, 230, 53, 0.6)' },
  orbital: { primary: '#2dd4bf', secondary: '#0d9488', glow: 'rgba(45, 212, 191, 0.65)' },
  mining_gpu: { primary: '#f0abfc', secondary: '#c026d3', glow: 'rgba(240, 171, 252, 0.6)' },
  mining_cryo: { primary: '#7dd3fc', secondary: '#38bdf8', glow: 'rgba(125, 211, 252, 0.7)' },
};

export interface MachineColorSkin {
  primary: string;
  secondary: string;
  glow: string;
  mix: number;
}

const clampColorMix = (value: number): number => Math.max(0, Math.min(1, value));

export const parseColor = (input: string): { r: number; g: number; b: number; a: number } => {
  const value = input.trim();

  if (value.startsWith('#')) {
    const hex = value.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      return { r, g, b, a: 1 };
    }
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return { r, g, b, a: 1 };
    }
  }

  const rgbaMatch = value.match(/rgba?\(([^)]+)\)/i);
  if (rgbaMatch) {
    const parts = rgbaMatch[1].split(',').map(part => Number(part.trim()));
    const [r = 0, g = 0, b = 0, a = 1] = parts;
    return {
      r: Math.max(0, Math.min(255, r)),
      g: Math.max(0, Math.min(255, g)),
      b: Math.max(0, Math.min(255, b)),
      a: Math.max(0, Math.min(1, a)),
    };
  }

  return { r: 0, g: 0, b: 0, a: 1 };
};

const blendColor = (base: string, target: string, mix: number): string => {
  const t = clampColorMix(mix);
  const b = parseColor(base);
  const c = parseColor(target);

  const r = Math.round(b.r + (c.r - b.r) * t);
  const g = Math.round(b.g + (c.g - b.g) * t);
  const bCh = Math.round(b.b + (c.b - b.b) * t);
  const a = b.a + (c.a - b.a) * t;

  return `rgba(${r}, ${g}, ${bCh}, ${a.toFixed(3)})`;
};

export const getSkinnedMachineColors = (
  variant: MachineVariant,
  machineColorSkin?: MachineColorSkin
): { primary: string; secondary: string; glow: string } => {
  const base = VARIANT_COLORS[variant];
  if (!machineColorSkin || machineColorSkin.mix <= 0) return base;

  const mix = clampColorMix(machineColorSkin.mix);
  return {
    primary: blendColor(base.primary, machineColorSkin.primary, mix),
    secondary: blendColor(base.secondary, machineColorSkin.secondary, mix),
    glow: blendColor(base.glow, machineColorSkin.glow, Math.min(1, mix + 0.12)),
  };
};

const GRID_SIZE = 8;
export const FLOOR_GRID_SIZE = 8;
export const TILE_WIDTH = 56;
export const TILE_HEIGHT = 28;
export const MACHINE_GLOBAL_X_OFFSET = 0;

export const MACHINE_VISUAL_ANCHOR: Record<MachineVariant, { x: number; y: number; scale: number }> = {
  data: { x: 0, y: 0, scale: 0.9 },
  data_gold: { x: 0, y: 0, scale: 0.9 },
  crypto: { x: 0, y: 0, scale: 0.9 },
  quantum: { x: 0, y: 0, scale: 0.88 },
  ai: { x: 0, y: 0, scale: 0.88 },
  botnet: { x: 0, y: 0, scale: 0.9 },
  defi: { x: 0, y: 0, scale: 0.9 },
  neural: { x: 0, y: 0, scale: 0.9 },
  singularity: { x: 0, y: 0, scale: 0.86 },
  mining1: { x: 0, y: 0, scale: 0.86 },
  mining2: { x: 0, y: 0, scale: 0.84 },
  mining3: { x: 0, y: 0, scale: 0.84 },
  mining4: { x: 0, y: 0, scale: 0.82 },
  mining5: { x: 0, y: 0, scale: 0.8 },
  overclock: { x: 0, y: 0, scale: 0.9 },
  mining6: { x: 0, y: 0, scale: 0.8 },
  relay: { x: 0, y: 0, scale: 0.9 },
  photonic: { x: 0, y: 0, scale: 0.88 },
  hive: { x: 0, y: 0, scale: 0.88 },
  orbital: { x: 0, y: 0, scale: 0.86 },
  mining_gpu: { x: 0, y: 0, scale: 0.86 },
  mining_cryo: { x: 0, y: 0, scale: 0.82 },
};

export function gridToScreen(row: number, col: number): { x: number; y: number } {
  const x = (col - row) * (TILE_WIDTH / 2);
  const y = (col + row) * (TILE_HEIGHT / 2);
  return { x, y };
}

interface MachineConfig {
  upgradeId: string;
  variant: MachineVariant;
  gridRow: number;
  gridCol: number;
  size: number;
  name: string;
}

const MACHINE_CONFIGS: MachineConfig[] = [
  { upgradeId: 'data_miner_v1', variant: 'data', gridRow: 0, gridCol: 0, size: 22, name: 'Basic Computer' },
  { upgradeId: 'data_miner_v2', variant: 'data_gold', gridRow: 0, gridCol: 0, size: 24, name: 'Server Rack' },
  { upgradeId: 'botnet_node', variant: 'botnet', gridRow: 0, gridCol: 0, size: 24, name: 'Botnet Cluster' },
  { upgradeId: 'neural_network', variant: 'neural', gridRow: 0, gridCol: 0, size: 22, name: 'Neural Network' },
  { upgradeId: 'crypto_rig_basic', variant: 'mining1', gridRow: 0, gridCol: 0, size: 24, name: 'Mining Rig Basic' },
  { upgradeId: 'crypto_rig_advanced', variant: 'mining2', gridRow: 0, gridCol: 0, size: 26, name: 'Mining Rig Pro' },
  { upgradeId: 'quantum_server', variant: 'quantum', gridRow: 0, gridCol: 0, size: 26, name: 'Quantum Computer' },
  { upgradeId: 'ai_core', variant: 'ai', gridRow: 0, gridCol: 0, size: 26, name: 'AI Core' },
  { upgradeId: 'singularity_nexus', variant: 'singularity', gridRow: 0, gridCol: 0, size: 28, name: 'Singularity Nexus' },
  { upgradeId: 'crypto_farm', variant: 'mining3', gridRow: 0, gridCol: 0, size: 26, name: 'Crypto Farm' },
  { upgradeId: 'quantum_miner', variant: 'mining4', gridRow: 0, gridCol: 0, size: 24, name: 'Quantum Miner' },
  { upgradeId: 'mining_datacenter', variant: 'mining5', gridRow: 0, gridCol: 0, size: 30, name: 'Mining Datacenter' },
  { upgradeId: 'overclock_core', variant: 'overclock', gridRow: 0, gridCol: 0, size: 30, name: 'Overclocked Core' },
  { upgradeId: 'overclock_rig', variant: 'mining6', gridRow: 0, gridCol: 0, size: 32, name: 'Overclocked Rig' },
  // v1.05 extra tiers. The two crypto ones reuse the old unused Blockchain Hub and DeFi looks.
  { upgradeId: 'darknet_relay', variant: 'relay', gridRow: 0, gridCol: 0, size: 24, name: 'Darknet Relay' },
  { upgradeId: 'photonic_array', variant: 'photonic', gridRow: 0, gridCol: 0, size: 26, name: 'Photonic Array' },
  { upgradeId: 'drone_hive', variant: 'hive', gridRow: 0, gridCol: 0, size: 26, name: 'Drone Swarm Hive' },
  { upgradeId: 'orbital_uplink', variant: 'orbital', gridRow: 0, gridCol: 0, size: 28, name: 'Orbital Uplink' },
  { upgradeId: 'gpu_stack_rig', variant: 'mining_gpu', gridRow: 0, gridCol: 0, size: 24, name: 'GPU Stack Rig' },
  { upgradeId: 'blockchain_validator', variant: 'crypto', gridRow: 0, gridCol: 0, size: 24, name: 'Blockchain Validator' },
  { upgradeId: 'defi_engine', variant: 'defi', gridRow: 0, gridCol: 0, size: 26, name: 'DeFi Liquidity Engine' },
  { upgradeId: 'cryo_hash_vault', variant: 'mining_cryo', gridRow: 0, gridCol: 0, size: 28, name: 'Cryo Hash Vault' },
];

export function getEvolutionTier(count: number): number {
  if (count >= 150) return 4;
  if (count >= 75) return 3;
  if (count >= 25) return 2;
  return 1;
}

export const TIER_COLORS = {
  1: { badge: '#6b7280', glow: 'rgba(107, 114, 128, 0.3)' },
  2: { badge: '#3b82f6', glow: 'rgba(59, 130, 246, 0.5)' },
  3: { badge: '#a855f7', glow: 'rgba(168, 85, 247, 0.6)' },
  4: { badge: '#f59e0b', glow: 'rgba(245, 158, 11, 0.7)' },
};

export interface MachinePosition {
  upgradeId: string;
  gridX: number;
  gridY: number;
}

// Helper: Generate consistent random position for a machine based on upgradeId
function generateRandomPosition(upgradeId: string): { row: number; col: number } {
  const hash = upgradeId.split('').reduce((acc, char) => {
    return ((acc << 5) - acc) + char.charCodeAt(0);
  }, 0);
  const seededRandom = Math.abs(Math.sin(hash) * 10000) % 1;
  // Use GRID_SIZE - 1 to avoid the right-bottom boundary (grid edge)
  const row = Math.floor(seededRandom * (GRID_SIZE - 1));
  const col = Math.floor((seededRandom * 100 % 1) * (GRID_SIZE - 1));
  return { row, col };
}

export const toTileKey = (row: number, col: number): string => `${row}:${col}`;

const clampGridCoord = (value: number): number =>
  Math.max(0, Math.min(FLOOR_GRID_SIZE - 1, Math.floor(value)));

function resolveTilePlacement(preferredRow: number, preferredCol: number, occupiedTiles: Set<string>): { row: number; col: number } {
  const startRow = clampGridCoord(preferredRow);
  const startCol = clampGridCoord(preferredCol);
  const startKey = toTileKey(startRow, startCol);

  if (!occupiedTiles.has(startKey)) {
    return { row: startRow, col: startCol };
  }

  let best: { row: number; col: number; distance: number } | null = null;
  for (let row = 0; row < FLOOR_GRID_SIZE; row++) {
    for (let col = 0; col < FLOOR_GRID_SIZE; col++) {
      const key = toTileKey(row, col);
      if (occupiedTiles.has(key)) continue;

      const distance = Math.abs(row - startRow) + Math.abs(col - startCol);
      if (
        !best ||
        distance < best.distance ||
        (distance === best.distance && (row < best.row || (row === best.row && col < best.col)))
      ) {
        best = { row, col, distance };
      }
    }
  }

  return best ? { row: best.row, col: best.col } : { row: startRow, col: startCol };
}

/** Every owned machine with its tile, stack height and depth, sorted back to front. */
export function resolveRoomMachines(upgrades: any[], machinePositions: MachinePosition[]) {
  const CHECKPOINT_INTERVAL = 25;
  const MAX_STACK = 6;

  const upgradeCountById = new Map<string, number>(
    upgrades.map((upgrade: { id: string; count?: number }) => [upgrade.id, upgrade.count || 0])
  );
  const savedPositionByUpgradeId = new Map<string, { gridX: number; gridY: number }>(
    machinePositions.map(position => [position.upgradeId, position])
  );
  const occupiedTiles = new Set<string>();
  const resolvedMachines = MACHINE_CONFIGS
    .map(config => {
      const count = upgradeCountById.get(config.upgradeId) || 0;
      if (count <= 0) return null;

      // Use saved layout position if available; otherwise fall back to deterministic random position.
      const savedPosition = savedPositionByUpgradeId.get(config.upgradeId);
      const fallback = generateRandomPosition(config.upgradeId);
      const preferredRow = savedPosition?.gridY ?? fallback.row;
      const preferredCol = savedPosition?.gridX ?? fallback.col;
      const resolvedTile = resolveTilePlacement(preferredRow, preferredCol, occupiedTiles);
      occupiedTiles.add(toTileKey(resolvedTile.row, resolvedTile.col));

      const { x, y } = gridToScreen(resolvedTile.row, resolvedTile.col);
      const stackCount = Math.min(MAX_STACK, 1 + Math.floor(count / CHECKPOINT_INTERVAL));
      return {
        ...config,
        count,
        stackCount,
        screenX: x,
        screenY: y,
        gridRow: resolvedTile.row,
        gridCol: resolvedTile.col,
        // Use a larger depth scale to reduce z-index ties with moving character.
        zIndex: (resolvedTile.row + resolvedTile.col + 1) * 10,
      };
    })
    .filter((machine): machine is NonNullable<typeof machine> => machine !== null);

  return resolvedMachines.sort((a, b) => a.zIndex - b.zIndex);
}

export type RoomMachine = ReturnType<typeof resolveRoomMachines>[number];

/** Size of a tower in the WebGL room: half its footprint in tiles, and the height of one layer in pixels. */
export function getTowerSize(machine: RoomMachine) {
  const isMining = machine.variant.startsWith('mining');
  const tier = getEvolutionTier(machine.count);
  const size = machine.size * MACHINE_VISUAL_ANCHOR[machine.variant].scale;
  // Same footprint and stack height as the drawn machines (their base is 76-80% of the box they are drawn in).
  const footprint = (size * (1 + (tier - 1) * 0.08) * 2 * (isMining ? 0.8 : 0.76)) / TILE_WIDTH;
  return { tier, halfWidth: Math.min(footprint, 0.92) / 2, layerPx: size * (isMining ? 0.76 : 0.7) };
}
