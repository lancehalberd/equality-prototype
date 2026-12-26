/**
 * Finds a shortest solution to a level, for checking level designs.
 * One step is a whole action: fill an equation, or empty a door or one side of a vault.
 * Walking is free, so positions joined by open doors count as the same place.
 */
import { STAR, tileKind, type Tile } from '../math/expr.ts';
import type { Level } from './types.ts';
import { check, type Equation, type Side } from './equation.ts';
import { starsNow } from './stars.ts';
import { reachableRooms, standingRooms } from './access.ts';
import { equationOf, equationIds, newState, pickUp, settle, type State } from './rules.ts';

export interface Solution { steps: string[] | null; explored: number; finishes: string[]; /** Different final positions that take the fewest steps. */ ends: number }

const bag = (inv: Tile[]) => [...inv].sort().join(' ');

/**
 * Every way to fill some spaces of an equation so that it is solved, listing each set of
 * tiles once: how they are arranged makes no difference to what the player can do next.
 * Walks the row left to right and drops anything that stops reading as maths.
 */
export function answers(eq: Equation, row: readonly (Tile | null)[], open: readonly number[], inv: readonly Tile[], most = Infinity): (Tile | null)[][] {
  const out: (Tile | null)[][] = [], known = new Set<string>(), cur = [...row], left = new Map<Tile, number>();
  for (const t of inv) left.set(t, (left.get(t) ?? 0) + 1);
  const cells = eq.cells, free = new Set(open);
  /** `starts`: at the start of a side or bracket, the only places a minus sign can lead. */
  const rec = (n: number, wantsNumber: boolean, depth: number, starts = false) => {
    if (out.length >= most) return;
    if (n > 0 && (n === cells.length || cells[n]!.side !== cells[n - 1]!.side)) {
      if (wantsNumber || depth) return;
      if (n === cells.length) {
        if (!open.some(i => cur[i])) return;
        const bags = eq.sides.map(w => open.flatMap(i => (eq.slotSides[i] === w ? cur[i] ?? [] : [])).sort().join(' ')).join('|');
        if (!known.has(bags) && check(eq, cur).solved) { known.add(bags); out.push([...cur]); }
        return;
      }
      wantsNumber = starts = true;
    }
    const c = cells[n]!;
    const use = (t: Tile) => {
      if (wantsNumber) {
        if (t === '(') rec(n + 1, true, depth + 1, true);
        else if (t === '√' || (t === '−' && starts)) rec(n + 1, true, depth);
        else if (tileKind(t) !== 'operator') rec(n + 1, false, depth);
      } else if (t === ')') { if (depth) rec(n + 1, false, depth - 1); }
      else if (t === '!') rec(n + 1, false, depth);
      else if (tileKind(t) === 'operator' && t !== '(' && t !== '√') rec(n + 1, true, depth);
    };
    if ('fixed' in c) return use(c.fixed);
    if (!free.has(c.slot)) { const t = cur[c.slot]; if (t) use(t); else rec(n + 1, wantsNumber, depth, starts); return; }
    for (const [t, k] of left) if (k) { left.set(t, k - 1); cur[c.slot] = t; use(t); left.set(t, k); }
    cur[c.slot] = null;
    rec(n + 1, wantsNumber, depth, starts);
  };
  rec(0, true, 0, true);
  return out;
}

/** With `stars`, the level only counts as finished when leaving with at least that many. */
export function solve(level: Level, limit = 200_000, stars = 0): Solution {
  const ids = equationIds(level), eqs = new Map(ids.map(id => [id, equationOf(level, id)]));
  const once = new Set([...level.doors.filter(d => d.stays).map(d => d.id), ...level.rooms.flatMap(x => x.chests ?? []).map(c => c.id)]);
  const keyOf = (s: State) => {
    let k = `${s.at}|${bag(s.inventory)}|${s.picked.length}|${Object.keys(s.opened).sort()}`;
    for (const [id, { eq }] of eqs) for (const w of eq.sides) k += '|' + bag(s.slots[id]!.filter((t, i): t is Tile => !!t && eq.slotSides[i] === w));
    return `${k}|${Object.values(s.freeSide).join()}`;
  };
  const finishes = new Set<string>(), ends = new Set<string>();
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
    // Chests and gold doors return the tiles, so any one answer is as good as another.
    const out = answers(eqs.get(id)!.eq, row, open, inv, once.has(id) ? 1 : Infinity);
    fills.set(k, out);
    return out;
  }
  function next(s: State): [string, State][] {
    const out: [string, State][] = [];
    const near = reachableRooms(level, s);
    for (const id of ids) if (!(id in s.opened)) for (const at of standingRooms(level, id)) {
      if (!near.has(at)) continue;
      const { eq, vault } = eqs.get(id)!, row = s.slots[id]!;
      const balanced = check(eq, row).solved;
      const sides: (Side | null)[] = vault ? (balanced ? ['L', 'R'] : [s.freeSide[id]!]) : [null];
      for (const side of sides) {
        const mine = eq.slotSides.flatMap((x, i) => (side === null || x === side ? [i] : []));
        const held = mine.flatMap(i => row[i] ?? []);
        if (held.length) {
          const empty = row.map((t, i) => (mine.includes(i) ? null : t));
          out.push([`empty ${id}${side ?? ''} (${held.join(' ')}) from ${at}`, { ...s, at, inventory: [...s.inventory, ...held], slots: { ...s.slots, [id]: empty }, freeSide: vault ? { ...s.freeSide, [id]: side } : s.freeSide }]);
        } else for (const full of ways(id, row, mine, s.inventory.filter(t => t !== STAR))) {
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
      if (level.rooms.some(r => r.goal && reachableRooms(level, t).has(r.id)) && (!stars || starsNow(level, t) >= stars)) {
        const path = [what];
        for (let p = from.get(keyOf(s)), q = keyOf(s); p; q = p[0], p = from.get(q)) path.unshift(p[1]);
        steps ??= path;
        finishes.add(what); ends.add(k);
      }
      if (!from.has(k)) { from.set(k, [keyOf(s), what]); after.push(t); }
    }
    layer = after;
  }
  return { steps, explored: from.size, finishes: [...finishes], ends: ends.size };
}
