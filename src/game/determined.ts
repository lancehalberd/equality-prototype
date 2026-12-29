/**
 * Checks that a level needs a decision somewhere. A step is determined when an equation has only one set of tiles
 * that solves it, out of the ones the player is holding. A level that can be finished with every star by taking
 * only steps like that has nothing to decide, however hard each step is.
 *
 * Chests and gold doors give their tiles back, so it makes no difference which answer opens them, and it never hurts
 * to open them first. They count as determined however many answers they have. So does buying a star chest, because
 * there are always enough stars for all of them. Taking tiles back out of an equation, and forging, are decisions.
 */
import { STAR, isSettable, type Tile } from '../math/expr.ts';
import { reachableRooms, standingRooms } from './access.ts';
import { check, solveFor } from './equation.ts';
import { equationIds, equationOf, newState, openStarChest, settersOf, settings, settle, type State } from './rules.ts';
import { answers, fillings } from './solver.ts';
import { mostStars, starsNow } from './stars.ts';
import type { Level } from './types.ts';

const bag = (row: readonly (Tile | null)[]) => row.filter(t => t !== null).sort().join(' ');

/** Follows a level by filling its equations, never taking a tile back or forging. */
function follower(level: Level) {
  const setters = new Map(settersOf(level).map(x => [x.id, x.sets])), most = mostStars(level);
  const gives = new Set([...level.doors.filter(d => d.stays).map(d => d.id), ...level.rooms.flatMap(r => r.chests ?? []).map(c => c.id)]);
  const starChests = level.rooms.flatMap(r => (r.starChests ?? []).map(c => ({ id: c.id, at: r.id })));
  const ids = equationIds(level).filter(id => !equationOf(level, id).forge), seen = new Set<string>();

  /** What could be filled next. Without `choices`, only what is determined. */
  function steps(s: State, choices = false): [string, State][] {
    const out: [string, State][] = [], near = reachableRooms(level, s);
    for (const { id, at } of starChests) if (near.has(at)) { const o = openStarChest(level, { ...s, at }, id); if (o.ok) return [[`buy ${id}`, o.state]]; }
    for (const id of ids) {
      const at = standingRooms(level, id).find(r => near.has(r)), row = s.slots[id]!, { eq, vault } = equationOf(level, id);
      if (id in s.opened || at === undefined) continue;
      const open = [...row.keys()].filter(i => !row[i] && (!vault || eq.slotSides[i] === s.freeSide[id])), letter = setters.get(id), set = settings(level, s);
      if (!open.length || open.length < (vault ? eq.slotSides.filter(x => x === s.freeSide[id]).length : row.length) || (!letter && check(eq, row, set).solved)) continue;
      const held = s.inventory.filter(t => t !== STAR && !(vault && isSettable(t)));
      const rows = letter ? fillings(eq, row, open, held, Infinity, r => solveFor(eq, r, letter, set)) : answers(eq, row, open, held, Infinity, set);
      const kinds = new Map(rows.map(r => [bag(r), r]));
      if (!kinds.size || (kinds.size > 1 && !gives.has(id) && !choices)) continue;
      for (const full of gives.has(id) ? [[...kinds.values()][0]!] : kinds.values()) {
        const inventory = [...s.inventory];
        for (const i of open) if (full[i]) inventory.splice(inventory.indexOf(full[i]), 1);
        const step: [string, State] = [`${id}: ${full.filter((t, i) => t && open.includes(i)).join(' ')}`, { ...s, at, inventory, slots: { ...s.slots, [id]: full }, freeSide: vault ? { ...s.freeSide, [id]: null } : s.freeSide }];
        if (gives.has(id)) return [step];
        out.push(step);
      }
    }
    return out;
  }
  const key = (s: State) => JSON.stringify([bag(s.inventory), Object.keys(s.opened).sort(), Object.values(s.slots).map(bag)]);
  const done = (s: State) => { const near = reachableRooms(level, s); return level.rooms.some(r => r.goal && near.has(r.id)) && starsNow(level, s) >= most; };
  return { steps, key, done, first: () => settle(level, newState(level)) };
}

/** The determined steps that finish a level with every star, or null if it takes a decision. */
export function determined(level: Level): string[] | null {
  const { steps, key, done, first } = follower(level), seen = new Set<string>();
  function follow(s: State): string[] | null {
    if (done(s)) return [];
    if (seen.has(key(s))) return null;
    seen.add(key(s));
    for (const [what, t] of steps(s)) { const rest = follow(settle(level, t)); if (rest) return [what, ...rest]; }
    return null;
  }
  return follow(first());
}

/**
 * Whether a choice can go wrong once the determined steps are done: some way to fill an equation leaves no way to get
 * every star without taking tiles back. If none does, the choices make no difference. Levels that need a forge or
 * tiles taken back always count as able to go wrong.
 */
export function canGoWrong(level: Level): boolean {
  const { steps, key, done, first } = follower(level), known = new Map<string, boolean>();
  function finishes(s: State): boolean {
    if (done(s)) return true;
    const k = key(s);
    if (!known.has(k)) { known.set(k, false); known.set(k, steps(s, true).some(([, t]) => finishes(settle(level, t)))); }
    return known.get(k)!;
  }
  let s = first();
  if (!finishes(s)) return true;
  for (let next = steps(s); next.length && !done(s); next = steps(s)) { const t = settle(level, next[0]![1]); if (!finishes(t)) return true; s = t; }
  const seen = new Set<string>();
  const wrong = (at: State): boolean => {
    if (done(at) || seen.has(key(at))) return false;
    seen.add(key(at));
    return steps(at, true).some(([, t]) => { const u = settle(level, t); return !finishes(u) || wrong(u); });
  };
  return wrong(s);
}
