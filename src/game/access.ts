/**
 * Where the player is and what they can touch from there. The player stands in
 * one room and walks through open doors. This is the only file that knows how
 * the player gets around.
 */
import type { Level } from './types.ts';
import { type State, isOpen } from './rules.ts';

/** Shortest walk through open doors, including both ends, or null if there is none. */
export function route(level: Level, s: State, to: string): string[] | null {
  const from = new Map<string, string | null>([[s.at, null]]), queue = [s.at];
  for (const at of queue) {
    for (const d of level.doors) {
      const next = d.a === at ? d.b : d.b === at ? d.a : null;
      if (next && !from.has(next) && isOpen(level, s, d.id)) { from.set(next, at); queue.push(next); }
    }
  }
  if (!from.has(to)) return null;
  const path: string[] = [];
  for (let r: string | null = to; r; r = from.get(r) ?? null) path.unshift(r);
  return path;
}

export const reachableRooms = (level: Level, s: State): Set<string> =>
  new Set(level.rooms.filter(r => route(level, s, r.id)).map(r => r.id));

/** Rooms from which an equation can be changed. */
export function standingRooms(level: Level, id: string): string[] {
  const d = level.doors.find(x => x.id === id);
  if (d) return d.twoWay ? [d.a, d.b] : [d.a];
  return level.rooms.filter(r => [...(r.vaults ?? []), ...(r.chests ?? []), ...(r.lamps ?? []), ...(r.forges ?? []), ...(r.setters ?? [])].some(v => v.id === id)).map(r => r.id);
}

/** The room the player would walk to in order to use an equation: this one if possible, else the nearest. */
export function whereToStand(level: Level, s: State, id: string): string | null {
  const paths = standingRooms(level, id).flatMap(r => { const p = route(level, s, r); return p ? [p] : []; });
  paths.sort((a, b) => a.length - b.length);
  return paths[0]?.at(-1) ?? null;
}
