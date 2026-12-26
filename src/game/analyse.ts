/** Measures how good a puzzle is, beyond whether it can be solved. */
import type { Tile } from '../math/expr.ts';
import type { Level } from './types.ts';
import { equationIds } from './rules.ts';
import { solve } from './solver.ts';

export interface Report {
  steps: string[] | null;
  explored: number;
  /** Different last moves that finish the level in the fewest steps. */
  finishes: number;
  /** Doors, chests and vaults the shortest solution never touches. */
  unused: string[];
  /** Loose or chest tiles that can be left out without making the level unsolvable. */
  spare: Tile[];
}

export function analyse(l: Level, { limit = 200_000, deep = true } = {}): Report {
  const r = solve(l, limit), touched = new Set(r.steps?.map(s => /^\w+ (\w+?)[LMR]?[: ]/.exec(s)![1]));
  const spare: Tile[] = [];
  if (deep && r.steps) l.rooms.forEach((room, i) => {
    const without = (change: (x: typeof room) => void) => { const c = structuredClone(l); change(c.rooms[i]!); return !!solve(c, limit).steps; };
    room.tiles?.forEach((t, k) => { if (without(x => x.tiles!.splice(k, 1))) spare.push(t); });
    room.chests?.forEach((b, j) => b.tiles.forEach((t, k) => { if (without(x => x.chests![j]!.tiles.splice(k, 1))) spare.push(t); }));
  });
  return { steps: r.steps, explored: r.explored, finishes: r.finishes.length, unused: equationIds(l).filter(id => !touched.has(id)), spare };
}
