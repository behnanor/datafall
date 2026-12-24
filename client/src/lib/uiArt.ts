// Pre-rendered 3D pictures of the interface (made by script/art/render.mjs).
const icons = import.meta.glob<string>('../assets/art/icons/*.webp', { eager: true, import: 'default', query: '?url' });
const machines = import.meta.glob<string>('../assets/art/machines/*.webp', { eager: true, import: 'default', query: '?url' });
const ships = import.meta.glob<string>('../assets/art/ships/*.webp', { eager: true, import: 'default', query: '?url' });
const props = import.meta.glob<string>('../assets/art/props/*.webp', { eager: true, import: 'default', query: '?url' });
const bosses = import.meta.glob<string>('../assets/art/bosses/*.webp', { eager: true, import: 'default', query: '?url' });
const floaters = import.meta.glob<string>('../assets/art/floaters/*.webp', { eager: true, import: 'default', query: '?url' });
const pets = import.meta.glob<string>('../assets/art/pets/*.webp', { eager: true, import: 'default', query: '?url' });

const icon = (name: string) => icons[`../assets/art/icons/${name}.webp`];

export type UiIcon =
  | 'data' | 'nodes' | 'crypto' | 'prestige' | 'ascend' | 'skill_tree' | 'relic_forge' | 'black_market' | 'paragon' | 'cosmetics'
  | 'achievements' | 'stats' | 'leaderboard' | 'paths' | 'settings'
  | 'cursor' | 'aria' | 'relic_node_body' | 'relic_node_head' | 'relic_node_accessory';

export const getUiIcon = (name: UiIcon): string => icon(name === 'cursor' ? 'manual_override' : name);

/** Icon of a game resource. The game calls Nodes "credits". */
export const getResourceIcon = (resource: string): string | undefined => icon(resource === 'credits' ? 'nodes' : resource);

/** The machine as it looks in the room, or a drawn icon for upgrades that are not machines. */
export const getUpgradeArt = (upgradeId: string): string | undefined =>
  machines[`../assets/art/machines/${upgradeId}.webp`] ?? icon(upgradeId);

export const getShipArt = (name: 'relic' | 'market' | 'paragon'): string => ships[`../assets/art/ships/${name}.webp`];

/** Grey pictures for TintedProp. */
export const getPropArt = (name: 'crate' | 'casing') => ({ body: props[`../assets/art/props/${name}-body.webp`], lights: props[`../assets/art/props/${name}-light.webp`] });

/** Boss picture: a kind of its own (core, signal, echo) or the guardian with this shape and colour. */
export const getBossArt = (id: 'core' | 'signal' | 'echo' | { shape: string; color: string }): string =>
  bosses[`../assets/art/bosses/${typeof id === 'string' ? id : `${id.shape}-${id.color.slice(1)}`}.webp`];

export const getFloaterArt = (type: 'data' | 'credits' | 'crit' | 'autoclick' | 'combo'): string => floaters[`../assets/art/floaters/${type}.webp`];

/** Companion next to the character. Old saves can still hold the earlier prestige_ names. */
export const getPetArt = (petId: string): string | undefined => pets[`../assets/art/pets/${petId.replace('prestige_', 'ascension_')}.webp`];
