import { evaluate, type Tile } from '../math/expr.ts';
import { equal, format, MathError, type Value } from '../math/value.ts';

export type Side = 'L' | 'R';
export type Cell = { side: Side; fixed: Tile } | { side: Side; slot: number; initial: Tile | null };
export interface Equation { cells: Cell[]; slotSides: Side[]; initial: (Tile | null)[] }

const cache = new Map<string, Equation>();

export function parseEquation(text: string): Equation {
  const hit = cache.get(text);
  if (hit) return hit;
  const cells: Cell[] = [], slotSides: Side[] = [], initial: (Tile | null)[] = [];
  let side: Side = 'L';
  for (const tok of text.trim().split(/\s+/)) {
    if (tok === '=') { if (side === 'R') throw new Error(`Two = signs in "${text}"`); side = 'R'; continue; }
    const held = /^\[(.+)\]$/.exec(tok)?.[1] ?? null;
    if (tok === '_' || held) {
      cells.push({ side, slot: slotSides.length, initial: held });
      slotSides.push(side); initial.push(held);
    } else cells.push({ side, fixed: tok });
  }
  if (side === 'L') throw new Error(`No = sign in "${text}"`);
  const eq = { cells, slotSides, initial };
  cache.set(text, eq);
  return eq;
}

export interface SideResult { full: boolean; value?: Value; text?: string; error?: string }
export interface Result { L: SideResult; R: SideResult; solved: boolean }

function readSide(eq: Equation, slots: readonly (Tile | null)[], side: Side): SideResult {
  const tiles: Tile[] = [];
  for (const c of eq.cells) {
    if (c.side !== side) continue;
    const t = 'fixed' in c ? c.fixed : slots[c.slot];
    if (!t) return { full: false };
    tiles.push(t);
  }
  try {
    const value = evaluate(tiles);
    return { full: true, value, text: format(value) };
  } catch (e) {
    if (e instanceof MathError) return { full: true, error: e.message };
    throw e;
  }
}

export function check(eq: Equation, slots: readonly (Tile | null)[]): Result {
  const L = readSide(eq, slots, 'L'), R = readSide(eq, slots, 'R');
  return { L, R, solved: !!L.value && !!R.value && equal(L.value, R.value) };
}
