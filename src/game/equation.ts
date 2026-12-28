import { ENTRIES, evaluate, FRAMES, isSettable, MISSING, WRAPS, tileFor, tileKind, type Tile } from '../math/expr.ts';
import { equal, format, less, MathError, rootOf, sub, type Value } from '../math/value.ts';

/** Left, right, and the middle of a pinch such as "3 < _ _ _ < 4". */
export type Side = 'L' | 'M' | 'R';
export type Relation = '=' | '<' | '>';
/** `entry`: a limit of an integral, an entry of a determinant or a length on a figure. It takes one number, and can't be left blank. */
export type Cell = { side: Side; entry?: boolean } & ({ fixed: Tile } | { slot: number; initial: Tile | null });
export interface Equation {
  cells: Cell[]; slotSides: Side[]; initial: (Tile | null)[];
  /** The sides from left to right, and the sign between each and the next. */
  sides: Side[]; relations: Relation[];
}

const parsed = new Map<string, Equation>();

export function parseEquation(text: string): Equation {
  const hit = parsed.get(text);
  if (hit) return hit;
  const words = text.trim().split(/\s+/), isSign = (w: string): w is Relation => w === '=' || w === '<' || w === '>';
  const relations = words.filter(isSign);
  if (relations.length < 1 || relations.length > 2) throw new Error(`Needs one or two signs: "${text}"`);
  const sides: Side[] = relations.length === 1 ? ['L', 'R'] : ['L', 'M', 'R'];
  const cells: Cell[] = [], slotSides: Side[] = [], initial: (Tile | null)[] = [];
  let at = 0, entries = 0;
  for (const w of words) {
    if (isSign(w)) { at++; continue; }
    const side = sides[at]!, entry = entries > 0, held = /^\[(.+)\]$/.exec(w)?.[1] ?? null;
    if (w === '_' || held) {
      cells.push({ side, slot: slotSides.length, initial: held, entry });
      slotSides.push(side); initial.push(held);
    } else cells.push({ side, fixed: w, entry });
    entries = ENTRIES[w] ?? Math.max(0, entries - 1);
  }
  const eq = { cells, slotSides, initial, sides, relations };
  parsed.set(text, eq);
  return eq;
}

/** Whether one side has an integral, a determinant or a figure two spaces tall. */
export const isTall = (eq: Equation, side: Side) => eq.cells.some(c => c.side === side && 'fixed' in c && (ENTRIES[c.fixed] ?? 0) > 1);
/** Whether an equation has a frame, such as d/dx, to work on what's inside it. */
export const isFramed = (eq: Equation, side: Side) => eq.cells.some(c => c.side === side && 'fixed' in c && FRAMES.includes(c.fixed));

/** What each letter that the player sets is worth right now, as "x:?" to a tile such as "x:4", or null while it isn't one value. */
export type Settings = Readonly<Record<Tile, Tile | null>>;
const NONE: Settings = {};

/** `full` means no blank spaces are left on that side. A side can have a value without being full. */
export interface SideResult { full: boolean; value?: Value; text?: string; error?: string }
export interface Result { of: Partial<Record<Side, SideResult>>; solved: boolean; /** The first sign that isn't true. */ wrong?: number }

/** Blank spaces are skipped, so a shorter answer than the spaces allow is fine. */
function readSide(eq: Equation, slots: readonly (Tile | null)[], side: Side, set: Settings): SideResult {
  const tiles: Tile[] = [];
  let full = true;
  for (const c of eq.cells) {
    if (c.side !== side) continue;
    const t = 'fixed' in c ? c.fixed : slots[c.slot];
    if (t) tiles.push(set[t] ?? t); else { full = false; if (c.entry) tiles.push(MISSING); }
  }
  try {
    const value = evaluate(tiles);
    return { full, value, text: format(value) };
  } catch (e) {
    if (e instanceof MathError) return { full, error: e.message };
    throw e;
  }
}

const results = new WeakMap<Equation, Map<string, Result>>();

export function check(eq: Equation, slots: readonly (Tile | null)[], set = NONE): Result {
  let known = results.get(eq);
  if (!known) results.set(eq, known = new Map());
  const key = set === NONE ? slots.join(' ') : `${slots.join(' ')}|${Object.values(set).join(' ')}`;
  const hit = known.get(key);
  if (hit) return hit;
  const of = Object.fromEntries(eq.sides.map(w => [w, readSide(eq, slots, w, set)])) as Record<Side, SideResult>;
  const wrong = eq.relations.findIndex((sign, i) => {
    const a = of[eq.sides[i]!].value, b = of[eq.sides[i + 1]!].value;
    return !a || !b || !(sign === '=' ? equal(a, b) : sign === '<' ? less(a, b) : less(b, a));
  });
  const r: Result = wrong < 0 ? { of, solved: true } : { of, solved: false, wrong };
  if (known.size > 20_000) known.clear();
  known.set(key, r);
  return r;
}

/** What a setter makes its letter worth, as a tile such as "x:4", or null when that isn't exactly one value. `set` has the other letters. */
export function solveFor(eq: Equation, slots: readonly (Tile | null)[], letter: string, set: Settings = NONE): Tile | null {
  // The letter becomes the x of value.ts, which can be moved around like any other number. So no other function can be there.
  const others = [...eq.cells.flatMap(c => ('fixed' in c ? c.fixed : [])), ...slots.flatMap(t => t ?? [])];
  if (others.some(t => tileKind(t) === 'function' || t === '∫' || WRAPS.includes(t))) return null;
  const own = `${letter}:?`, sides = eq.sides.map(w => readSide(eq, slots, w, { ...set, [own]: 'x' }));
  if (eq.relations.join() !== '=' || sides.some(x => !x.value)) return null;
  try {
    const v = rootOf(sub(sides[0]!.value!, sides[1]!.value!));
    return v && `${letter}:${tileFor(v)}`;
  } catch (e) {
    if (e instanceof MathError) return null;
    throw e;
  }
}
/** The letters in an equation or a list of tiles that the player sets. */
export const settable = (eq: Equation, slots: readonly (Tile | null)[]) => [...eq.cells.flatMap(c => ('fixed' in c ? c.fixed : [])), ...slots.flatMap(t => t ?? [])].filter(isSettable);
