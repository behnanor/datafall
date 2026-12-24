// Pre-rendered 3D pictures of the interface (made by script/art/render.mjs).
const icons = import.meta.glob<string>('../assets/art/icons/*.webp', { eager: true, import: 'default', query: '?url' });
const machines = import.meta.glob<string>('../assets/art/machines/*.webp', { eager: true, import: 'default', query: '?url' });
const ships = import.meta.glob<string>('../assets/art/ships/*.webp', { eager: true, import: 'default', query: '?url' });

const icon = (name: string) => icons[`../assets/art/icons/${name}.webp`];

export type UiIcon =
  | 'data' | 'nodes' | 'crypto' | 'prestige' | 'ascend' | 'skill_tree' | 'relic_forge' | 'black_market' | 'paragon' | 'cosmetics'
  | 'achievements' | 'stats' | 'leaderboard' | 'paths' | 'settings';

export const getUiIcon = (name: UiIcon): string => icon(name);

/** Icon of a game resource. The game calls Nodes "credits". */
export const getResourceIcon = (resource: string): string | undefined => icon(resource === 'credits' ? 'nodes' : resource);

/** The machine as it looks in the room, or a drawn icon for upgrades that are not machines. */
export const getUpgradeArt = (upgradeId: string): string | undefined =>
  machines[`../assets/art/machines/${upgradeId}.webp`] ?? icon(upgradeId);

export const getShipArt = (name: 'relic' | 'market' | 'paragon'): string => ships[`../assets/art/ships/${name}.webp`];
