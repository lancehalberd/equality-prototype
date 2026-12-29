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

/** The determined steps that finish a level with every star, or null if it takes a decision. */
export function determined(level: Level): string[] | null {
  const setters = new Map(settersOf(level).map(x => [x.id, x.sets])), most = mostStars(level);
  const gives = new Set([...level.doors.filter(d => d.stays).map(d => d.id), ...level.rooms.flatMap(r => r.chests ?? []).map(c => c.id)]);
  const starChests = level.rooms.flatMap(r => (r.starChests ?? []).map(c => ({ id: c.id, at: r.id })));
  const ids = equationIds(level).filter(id => !equationOf(level, id).forge), seen = new Set<string>();

  function steps(s: State): [string, State][] {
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
      if (!kinds.size || (kinds.size > 1 && !gives.has(id))) continue;
      const full = [...kinds.values()][0]!, inventory = [...s.inventory];
      for (const i of open) if (full[i]) inventory.splice(inventory.indexOf(full[i]), 1);
      const step: [string, State] = [`${id}: ${full.filter((t, i) => t && open.includes(i)).join(' ')}`, { ...s, at, inventory, slots: { ...s.slots, [id]: full }, freeSide: vault ? { ...s.freeSide, [id]: null } : s.freeSide }];
      if (gives.has(id)) return [step];
      out.push(step);
    }
    return out;
  }
  function follow(s: State): string[] | null {
    s = settle(level, s);
    const near = reachableRooms(level, s), key = JSON.stringify([bag(s.inventory), Object.keys(s.opened).sort(), Object.values(s.slots).map(bag)]);
    if (level.rooms.some(r => r.goal && near.has(r.id)) && starsNow(level, s) >= most) return [];
    if (seen.has(key)) return null;
    seen.add(key);
    for (const [what, t] of steps(s)) { const rest = follow(t); if (rest) return [what, ...rest]; }
    return null;
  }
  return follow(newState(level));
}
