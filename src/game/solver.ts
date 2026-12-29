/**
 * Finds a shortest solution to a level, for checking level designs.
 * One step is a whole action: fill an equation, or empty a door or one side of a vault.
 * Walking is free, so positions joined by open doors count as the same place.
 */
import { ENTRIES, WRAPS, isHidden, isSettable, STAR, tileFor, tileKind, type Tile } from '../math/expr.ts';
import { asRational } from '../math/value.ts';
import type { Level } from './types.ts';
import { check, parseEquation, settable, solveFor, type Equation, type Settings, type Side } from './equation.ts';
import { starsNow } from './stars.ts';
import { reachableRooms, standingRooms } from './access.ts';
import { equationOf, equationIds, made, newState, openStarChest, owed, settersOf, settings, settle, settles, type State } from './rules.ts';

export interface Solution { steps: string[] | null; explored: number; finishes: string[]; /** Different final positions that take the fewest steps. */ ends: number }

const bag = (inv: Tile[]) => [...inv].sort().join(' ');

/**
 * Every way to fill some spaces of an equation so that it is solved, listing each set of
 * tiles once: how they are arranged makes no difference to what the player can do next.
 * Walks the row left to right and drops anything that stops reading as maths.
 */
export const answers = (eq: Equation, row: readonly (Tile | null)[], open: readonly number[], inv: readonly Tile[], most = Infinity, set?: Settings) =>
  fillings(eq, row, open, inv, most, r => (check(eq, r, set).solved ? '' : null));
/** Every way to fill some spaces that reads as maths. `sort` turns a row down with null, or says what sets it apart. */
export function fillings(eq: Pick<Equation, 'cells' | 'sides' | 'slotSides'>, row: readonly (Tile | null)[], open: readonly number[], inv: readonly Tile[], most: number, sort: (row: (Tile | null)[]) => string | null): (Tile | null)[][] {
  const out: (Tile | null)[][] = [], known = new Set<string>(), cur = [...row], left = new Map<Tile, number>();
  for (const t of inv) left.set(t, (left.get(t) ?? 0) + 1);
  const cells = eq.cells, free = new Set(open);
  /** Whether the entries that end here are an integral's limits. */
  const isIntegral = (n: number) => { while (cells[n]?.entry) n--; const c = cells[n]; return !!c && 'fixed' in c && c.fixed === '∫'; };
  /** `starts`: at the start of a side or bracket, the only places a minus sign can lead. */
  const rec = (n: number, wantsNumber: boolean, depth: number, starts = false) => {
    if (out.length >= most) return;
    if (n > 0 && (n === cells.length || cells[n]!.side !== cells[n - 1]!.side)) {
      if (wantsNumber || depth) return;
      if (n === cells.length) {
        if (!open.some(i => cur[i])) return;
        const bags = eq.sides.map(w => open.flatMap(i => (eq.slotSides[i] === w ? cur[i] ?? [] : [])).sort().join(' ')).join('|');
        const kind = sort(cur);
        if (kind !== null && !known.has(`${bags}|${kind}`)) { known.add(`${bags}|${kind}`); out.push([...cur]); }
        return;
      }
      wantsNumber = starts = true;
    }
    const c = cells[n]!;
    const use = (t: Tile) => {
      if (c.entry) {
        // The last limit of an integral starts what's inside it. The last entry of a determinant ends it.
        if (tileKind(t) !== 'operator') { const more = !!cells[n + 1]?.entry, inside = !more && isIntegral(n); rec(n + 1, more || inside, depth, inside); }
        return;
      }
      if (t in ENTRIES || WRAPS.includes(t)) { if (wantsNumber) rec(n + 1, true, depth + 1, true); return; }
      if (t === 'dx') t = ')';
      if (wantsNumber) {
        if (t === '(') rec(n + 1, true, depth + 1, true);
        else if (t === '√' || (t === '−' && starts)) rec(n + 1, true, depth);
        else if (tileKind(t) !== 'operator') rec(n + 1, false, depth);
      } else if (t === ')') { if (depth) rec(n + 1, false, depth - 1); }
      else if (t === '!') rec(n + 1, false, depth);
      else if (tileKind(t) === 'operator' && t !== '(' && t !== '√') rec(n + 1, true, depth);
    };
    if ('fixed' in c) return use(c.fixed);
    if (c.entry && !free.has(c.slot) && !cur[c.slot]) return;
    if (!free.has(c.slot)) { const t = cur[c.slot]; if (t) use(t); else rec(n + 1, wantsNumber, depth, starts); return; }
    for (const [t, k] of left) if (k) { left.set(t, k - 1); cur[c.slot] = t; use(t); left.set(t, k); }
    cur[c.slot] = null;
    if (c.entry) return;
    rec(n + 1, wantsNumber, depth, starts);
  };
  rec(0, true, 0, true);
  return out;
}

/**
 * With `stars`, the level only counts as finished when leaving with at least that many.
 * With `plain`, forges make nothing but whole numbers from 0 up, and whole multiples of x, sin x, cos x and ln x.
 */
export function solve(level: Level, limit = 200_000, stars = 0, plain = false): Solution {
  const ids = equationIds(level), eqs = new Map(ids.map(id => [id, equationOf(level, id)]));
  const once = new Set([...level.doors.filter(d => d.stays).map(d => d.id), ...level.rooms.flatMap(x => x.chests ?? []).map(c => c.id)]);
  const forges = ids.filter(id => eqs.get(id)!.forge);
  const keyOf = (s: State) => {
    let k = `${s.at}|${bag(s.inventory)}|${s.picked.length}|${Object.keys(s.opened).sort()}`;
    for (const [id, { eq }] of eqs) for (const w of eq.sides) k += '|' + bag(s.slots[id]!.filter((t, i): t is Tile => !!t && eq.slotSides[i] === w));
    for (const id of forges) { const due = owed(level, s, id); k += `|${due ? tileFor(due) : ''}`; }
    return `${k}|${Object.values(s.freeSide).join()}`;
  };
  const finishes = new Set<string>(), ends = new Set<string>();
  const fills = new Map<string, (Tile | null)[][]>();

  function gather(s: State): State {
    s = settle(level, s);
    return { ...s, at: [...reachableRooms(level, s)][0]! };
  }
  function ways(id: string, row: (Tile | null)[], open: number[], inv: Tile[]): (Tile | null)[][] {
    const k = `${id}|${row.join(',')}|${open}|${bag(inv)}`;
    const hit = fills.get(k);
    if (hit) return hit;
    const { eq } = eqs.get(id)!;
    // Chests and gold doors return the tiles, so any one answer is as good as another.
    const out = answers(eq, row, open, inv, once.has(id) ? 1 : Infinity);
    // An equation can be filled before its letters are set to suit it, so every value they could have counts.
    if (settable(eq, [...row, ...inv]).length) {
      const known = new Set(out.map(r => sidesOf(eq, r)));
      for (const set of could()) for (const r of answers(eq, row, open, inv, once.has(id) ? 1 : Infinity, set)) if (!known.has(sidesOf(eq, r))) { known.add(sidesOf(eq, r)); out.push(r); }
    }
    fills.set(k, out);
    return out;
  }
  const sidesOf = (eq: Equation, row: (Tile | null)[]) => eq.sides.map(w => bag(row.filter((t, i): t is Tile => !!t && eq.slotSides[i] === w))).join('|');
  const setters = new Map(settersOf(level).map(x => [x.id, x.sets]));
  /** Every way to fill a setter that gives its letter a value, with `set` for the other letters. */
  function turns(id: string, row: (Tile | null)[], open: number[], inv: Tile[], set: Settings): (Tile | null)[][] {
    const { eq } = eqs.get(id)!, letter = setters.get(id)!, k = `${id}|${row.join(',')}|${open}|${bag(inv)}|${Object.values(set).join()}`;
    let out = fills.get(k);
    if (!out) fills.set(k, out = fillings(eq, row, open, inv, Infinity, r => solveFor(eq, r, letter, set)));
    return out;
  }
  let reach: Settings[] | null = null;
  /** Every combination of values that the letters could be given with all the tiles there are. */
  function could(): Settings[] {
    if (reach) return reach;
    const s = newState(level), tiles = level.rooms.flatMap(r => [...(r.tiles ?? []), ...(r.chests ?? []).flatMap(c => c.tiles), ...(r.vaults ?? []).flatMap(v => parseEquation(v.eq).initial.flatMap(t => t ?? []))]).filter(t => t !== STAR);
    let list: Settings[] = [{}];
    const left = settersOf(level);
    while (left.length) {
      const i = left.findIndex(x => !settable(parseEquation(x.eq), []).some(t => t[0] !== x.sets && left.some(y => y.sets === t[0])));
      if (i < 0) throw new Error(`${level.id}: the setters go round in a circle`);
      const [x] = left.splice(i, 1), { eq } = eqs.get(x!.id)!, row = s.slots[x!.id]!, open = [...row.keys()].filter(n => !row[n]);
      list = list.flatMap<Settings>(set => [...new Set((open.length ? turns(x!.id, row, open, tiles, set) : [row]).map(r => solveFor(eq, r, x!.sets, set)))].flatMap<Settings>(v => (v ? [{ ...set, [`${x!.sets}:?`]: v }] : [])));
    }
    return reach = list;
  }
  /** Forging counts as one step: fill the left and take what it makes. So does giving it back and emptying the left. */
  function forging(id: string, s: State, at: string): [string, State][] {
    const { eq } = eqs.get(id)!, row = s.slots[id]!, due = owed(level, s, id);
    if (due) {
      const i = s.inventory.findIndex(t => settles(t, due));
      if (i < 0) return [];
      return [[`return ${s.inventory[i]} to ${id}`, { ...s, at, inventory: [...s.inventory.toSpliced(i, 1), ...row.filter(t => t !== null)], slots: { ...s.slots, [id]: row.map(() => null) } }]];
    }
    const inv = s.inventory.filter(t => t !== STAR && !isHidden(t)), k = `${id}|${bag(inv)}`;
    const left = { ...eq, cells: eq.cells.filter(c => c.side === 'L'), sides: ['L' as Side] };
    let rows = fills.get(k);
    if (!rows) fills.set(k, rows = fillings(left, row, row.flatMap((_, i) => (eq.slotSides[i] === 'L' ? [i] : [])), inv, Infinity, r => {
      const v = made(eq, r), f = v && asRational(v);
      return !v || (plain && !(f && f.d === 1n && f.n >= 0n) && !(tileKind(tileFor(v)) === 'function' && /^([^#]|#-?\d+\*[a-z]+\^1$)/.test(tileFor(v)))) ? null : tileFor(v);
    }));
    return rows.map(full => {
      const tile = tileFor(made(eq, full)!), rest = [...s.inventory];
      for (const t of full) if (t) rest.splice(rest.indexOf(t), 1);
      return [`forge ${id}: ${full.filter(Boolean).join(' ')} = ${tile}`, { ...s, at, inventory: [...rest, tile], slots: { ...s.slots, [id]: full } }];
    });
  }
  const starChests = level.rooms.flatMap(r => (r.starChests ?? []).map(c => ({ id: c.id, at: r.id })));
  function next(s: State): [string, State][] {
    const out: [string, State][] = [];
    const near = reachableRooms(level, s);
    for (const { id, at } of starChests) if (near.has(at)) { const o = openStarChest(level, { ...s, at }, id); if (o.ok) out.push([`buy ${id} from ${at}`, o.state]); }
    for (const id of forges) for (const at of standingRooms(level, id)) if (near.has(at)) out.push(...forging(id, s, at));
    for (const id of ids) if (!(id in s.opened) && !forges.includes(id)) for (const at of standingRooms(level, id)) {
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
        } else for (const full of setters.has(id) ? turns(id, row, mine, s.inventory.filter(t => t !== STAR), settings(level, s)) : ways(id, row, mine, s.inventory.filter(t => t !== STAR && !(vault && isSettable(t))))) {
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
