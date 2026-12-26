import type { Level, World } from '../game/types.ts';
import { DEMO } from './demo.ts';
import { PRIMARY } from './primary.ts';
import { STARS } from './stars.ts';

/** In the order they are offered. Level and hub ids must be unique across all worlds: saved games use them. */
export const WORLDS: World[] = [PRIMARY, STARS, DEMO];

const byId = new Map(WORLDS.flatMap(w => [w.hub, ...w.levels].map(l => [l.id, { level: l, world: w }] as const)));
export const exists = (id: string) => byId.has(id);
export const levelById = (id: string): Level => byId.get(id)!.level;
export const worldOf = (id: string): World => byId.get(id)!.world;
export const isHub = (l: Level) => worldOf(l.id).hub.id === l.id;

/**
 * The hub as the solver sees it: everything a room's levels can win is lying in that room. Star
 * chests count as open, because a hub always has enough stars for every chest in reach.
 */
export const hubWithRewards = (w: World): Level => ({
  ...w.hub,
  rooms: w.hub.rooms.map(r => ({ ...r, tiles: [...(r.tiles ?? []), ...(r.portals ?? []).flatMap(p => levelById(p).reward ?? []), ...(r.starChests ?? []).flatMap(c => c.tiles)] })),
});
