import { evaluate, FRAMES, MISSING, type Tile } from '../math/expr.ts';
import { equal, format, less, MathError, type Value } from '../math/value.ts';

/** Left, right, and the middle of a pinch such as "3 < _ _ _ < 4". */
export type Side = 'L' | 'M' | 'R';
export type Relation = '=' | '<' | '>';
/** `entry`: a limit of an integral or an entry of a determinant. It takes one number, and can't be left blank. */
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
    entries = w === '∫' ? 2 : w === 'det(' ? 4 : Math.max(0, entries - 1);
  }
  const eq = { cells, slotSides, initial, sides, relations };
  parsed.set(text, eq);
  return eq;
}

/** Whether one side has an integral or a determinant, which are two spaces tall. */
export const isTall = (eq: Equation, side: Side) => eq.cells.some(c => c.side === side && c.entry);
/** Whether an equation has a frame, such as d/dx, to work on what's inside it. */
export const isFramed = (eq: Equation, side: Side) => eq.cells.some(c => c.side === side && 'fixed' in c && FRAMES.includes(c.fixed));

/** `full` means no blank spaces are left on that side. A side can have a value without being full. */
export interface SideResult { full: boolean; value?: Value; text?: string; error?: string }
export interface Result { of: Partial<Record<Side, SideResult>>; solved: boolean; /** The first sign that isn't true. */ wrong?: number }

/** Blank spaces are skipped, so a shorter answer than the spaces allow is fine. */
function readSide(eq: Equation, slots: readonly (Tile | null)[], side: Side): SideResult {
  const tiles: Tile[] = [];
  let full = true;
  for (const c of eq.cells) {
    if (c.side !== side) continue;
    const t = 'fixed' in c ? c.fixed : slots[c.slot];
    if (t) tiles.push(t); else { full = false; if (c.entry) tiles.push(MISSING); }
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

export function check(eq: Equation, slots: readonly (Tile | null)[]): Result {
  let known = results.get(eq);
  if (!known) results.set(eq, known = new Map());
  const key = slots.join(' ');
  const hit = known.get(key);
  if (hit) return hit;
  const of = Object.fromEntries(eq.sides.map(w => [w, readSide(eq, slots, w)])) as Record<Side, SideResult>;
  const wrong = eq.relations.findIndex((sign, i) => {
    const a = of[eq.sides[i]!].value, b = of[eq.sides[i + 1]!].value;
    return !a || !b || !(sign === '=' ? equal(a, b) : sign === '<' ? less(a, b) : less(b, a));
  });
  const r: Result = wrong < 0 ? { of, solved: true } : { of, solved: false, wrong };
  if (known.size > 20_000) known.clear();
  known.set(key, r);
  return r;
}
