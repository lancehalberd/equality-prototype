import type { Floor, Level, World } from '../game/types.ts';
import { CALCULUS } from './calculus.ts';
import { DEMO } from './demo.ts';
import { PRIMARY } from './primary.ts';
import { STARS } from './stars.ts';
import { SECONDARY } from './secondary.ts';
import { TOWER } from './tower.ts';

/** In the order they are offered. Level and hub ids must be unique across all worlds: saved games use them. */
export const WORLDS: World[] = [TOWER, SECONDARY, CALCULUS, PRIMARY, STARS, DEMO];

const byId = new Map(WORLDS.flatMap(world => world.floors.flatMap(floor => [floor.hub, ...floor.levels].map(level => [level.id, { level, floor, world }] as const))));
export const exists = (id: string) => byId.has(id);
export const levelById = (id: string): Level => byId.get(id)!.level;
export const worldOf = (id: string): World => byId.get(id)!.world;
export const floorOf = (id: string): Floor => byId.get(id)!.floor;
export const levelsOf = (w: World): Level[] => w.floors.flatMap(f => f.levels);
export const isHub = (l: Level) => floorOf(l.id).hub.id === l.id;
/** Floors count from 1. */
export const floorName = (f: Floor) => (f.trial ? 'the trials' : `floor ${worldOf(f.hub.id).floors.indexOf(f) + 1}`);
/** The floor above or below the one a level or hub is on, if there is one. */
export const nextFloor = (id: string, by: 1 | -1): Floor | undefined => { const { floors } = worldOf(id); return floors[floors.indexOf(floorOf(id)) + by]; };

/**
 * The hub as the solver sees it: everything a room's levels can win is lying in that room. Star
 * chests count as open, because a hub always has enough stars for every chest in reach.
 */
export const hubWithRewards = ({ hub }: Floor): Level => ({
  ...hub,
  rooms: hub.rooms.map(({ starChests = [], ...r }) => ({ ...r, tiles: [...(r.tiles ?? []), ...(r.portals ?? []).flatMap(p => levelById(p).reward ?? []), ...starChests.flatMap(c => c.tiles)] })),
});
