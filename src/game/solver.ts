/**
 * Finds a shortest solution to a level, for checking level designs.
 * One step is a whole action: fill an equation, or empty a door or one side of a vault.
 * Walking is free, so positions joined by open doors count as the same place.
 */
import type { Tile } from '../math/expr.ts';
import type { Level } from './types.ts';
import { check, type Side } from './equation.ts';
import { reachableRooms, standingRooms } from './access.ts';
import { equationOf, equationIds, newState, pickUp, settle, type State } from './rules.ts';

export interface Solution { steps: string[] | null; explored: number; finishes: string[] }

const bag = (inv: Tile[]) => [...inv].sort().join(' ');
const keyOf = (s: State) => `${s.at}|${bag(s.inventory)}|${s.picked.length}|${JSON.stringify(s.slots)}|${JSON.stringify(s.freeSide)}|${Object.keys(s.opened).sort()}`;

export function solve(level: Level, limit = 200_000): Solution {
  const ids = equationIds(level);
  const finishes = new Set<string>();
  const fills = new Map<string, (Tile | null)[][]>();

  // Tiles never hurt to hold, so always pick everything up.
  function gather(s: State): State {
    s = settle(level, s);
    const near = [...reachableRooms(level, s)];
    for (const r of level.rooms) if (near.includes(r.id)) {
      r.tiles?.forEach((_, i) => { const o = pickUp(level, { ...s, at: r.id }, r.id, i); if (o.ok) s = o.state; });
    }
    return { ...s, at: near[0]! };
  }
  function ways(id: string, row: (Tile | null)[], open: number[], inv: Tile[]): (Tile | null)[][] {
    const k = `${id}|${row.join(',')}|${open}|${bag(inv)}`;
    const hit = fills.get(k);
    if (hit) return hit;
    const { eq } = equationOf(level, id), out: (Tile | null)[][] = [], cur = [...row], known = new Set<string>();
    const rec = (n: number, left: Tile[]) => {
      if (n === open.length) {
        if (!open.some(i => cur[i]) || !check(eq, cur).solved) return;
        // Spaces can be left over, so the same answer can sit in several positions. Keep one.
        const text = eq.cells.map(c => ('fixed' in c ? c.fixed : cur[c.slot] ?? '')).filter(Boolean).join(' ');
        if (!known.has(text)) { known.add(text); out.push([...cur]); }
        return;
      }
      for (const t of new Set(left)) { cur[open[n]!] = t; rec(n + 1, left.toSpliced(left.indexOf(t), 1)); }
      cur[open[n]!] = null;
      rec(n + 1, left);
    };
    rec(0, inv);
    fills.set(k, out);
    return out;
  }
  function next(s: State): [string, State][] {
    const out: [string, State][] = [];
    const near = reachableRooms(level, s);
    for (const id of ids) if (!(id in s.opened)) for (const at of standingRooms(level, id)) {
      if (!near.has(at)) continue;
      const { eq, vault } = equationOf(level, id), row = s.slots[id]!;
      const balanced = check(eq, row).solved;
      const sides: (Side | null)[] = vault ? (balanced ? ['L', 'R'] : [s.freeSide[id]!]) : [null];
      for (const side of sides) {
        const mine = eq.slotSides.flatMap((x, i) => (side === null || x === side ? [i] : []));
        const held = mine.flatMap(i => row[i] ?? []);
        if (held.length) {
          const empty = row.map((t, i) => (mine.includes(i) ? null : t));
          out.push([`empty ${id}${side ?? ''} (${held.join(' ')}) from ${at}`, { ...s, at, inventory: [...s.inventory, ...held], slots: { ...s.slots, [id]: empty }, freeSide: vault ? { ...s.freeSide, [id]: side } : s.freeSide }]);
        } else for (const full of ways(id, row, mine, s.inventory)) {
          const inv = [...s.inventory];
          for (const i of mine) if (full[i]) inv.splice(inv.indexOf(full[i]), 1);
          out.push([`fill ${id}: ${mine.map(i => full[i] ?? '_').join(' ')} from ${at}`, { ...s, at, inventory: inv, slots: { ...s.slots, [id]: full }, freeSide: vault ? { ...s.freeSide, [id]: null } : s.freeSide }]);
        }
      }
    }
    return out;
  }

  const first = gather(newState(level));
  const from = new Map<string, [string, string] | null>([[keyOf(first), null]]);
  let layer = [first], steps: string[] | null = null;
  while (layer.length && !steps && from.size < limit) {
    const after: State[] = [];
    for (const s of layer) for (const [what, raw] of next(s)) {
      const t = gather(raw), k = keyOf(t);
      if (level.rooms.some(r => r.goal && reachableRooms(level, t).has(r.id))) {
        const path = [what];
        for (let p = from.get(keyOf(s)), q = keyOf(s); p; q = p[0], p = from.get(q)) path.unshift(p[1]);
        steps ??= path;
        finishes.add(what);
      }
      if (!from.has(k)) { from.set(k, [keyOf(s), what]); after.push(t); }
    }
    layer = after;
  }
  return { steps, explored: from.size, finishes: [...finishes] };
}
