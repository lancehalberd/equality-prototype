/** Reads a row of tiles as one side of an equation and works out its value. */
import { type Value, MathError, add, sub, mul, div, pow, sqrt, neg, factorial, integer, constant } from './value.ts';

/**
 * Tiles are plain strings: whole numbers ("18"), constants ("π", "e"), finished
 * radicals ("√2"), operators (+ − × ÷ ^ !) and the radical operator on its own ("√").
 * A picture is "name:value", such as "dog:4" or "pie3of8:3/8". The player never sees the value.
 */
export type Tile = string;
export type TileKind = 'number' | 'constant' | 'operator' | 'star' | 'picture';

/** A star, carried like a tile but never part of an equation. */
export const STAR = '★';
const OPERATORS = ['+', '−', '×', '÷', '^', '√', '!', '(', ')'];

export function tileKind(t: Tile): TileKind {
  return t === STAR ? 'star' : t.includes(':') ? 'picture' : OPERATORS.includes(t) ? 'operator' : /^\d+$/.test(t) ? 'number' : 'constant';
}

export function tileValue(t: Tile): Value {
  if (t === 'π' || t === 'e') return constant(t);
  if (/^\d+$/.test(t)) return integer(BigInt(t));
  if (/^√\d+$/.test(t)) return sqrt(integer(BigInt(t.slice(1))));
  const [, top, bottom] = /:(\d+)(?:\/(\d+))?$/.exec(t) ?? [];
  if (top) return bottom ? div(integer(BigInt(top)), integer(BigInt(bottom))) : integer(BigInt(top));
  throw new MathError(`Unknown tile ${t}`);
}

/**
 * Order of operations, tightest first: ! then √ then ^ (right to left) then
 * × ÷ then + − (including a leading −). Neighbouring numbers never join: 1 next to 2 is not 12.
 */
export function evaluate(tiles: readonly Tile[]): Value {
  let i = 0;
  const peek = () => tiles[i];
  const isNum = (t: Tile | undefined) => t !== undefined && tileKind(t) !== 'operator';

  function sum(): Value {
    // As in a textbook, a minus sign can only lead at the very start or just inside brackets.
    const negative = peek() === '−';
    if (negative) i++;
    let v = product();
    if (negative) v = neg(v);
    for (let t = peek(); t === '+' || t === '−'; t = peek()) { i++; const r = product(); v = t === '+' ? add(v, r) : sub(v, r); }
    return v;
  }
  function product(): Value {
    let v = power();
    for (let t = peek(); t === '×' || t === '÷'; t = peek()) { i++; const r = power(); v = t === '×' ? mul(v, r) : div(v, r); }
    return v;
  }
  function power(): Value {
    const base = root();
    if (peek() === '^') { i++; return pow(base, power()); }
    return base;
  }
  function root(): Value {
    if (peek() === '√') { i++; return sqrt(root()); }
    let v = atom();
    while (peek() === '!') { i++; v = factorial(v); }
    return v;
  }
  function atom(): Value {
    const t = peek();
    if (t === '(') {
      i++;
      const v = sum();
      if (peek() !== ')') throw new MathError('This doesn’t read as maths');
      i++;
      return v;
    }
    if (!isNum(t)) throw new MathError(t === undefined ? 'It ends too early' : `${t} is out of place`);
    i++;
    return tileValue(t!);
  }

  const v = sum();
  if (i < tiles.length) throw new MathError(isNum(peek()) ? 'Needs an operator between numbers' : `${peek()} is out of place`);
  return v;
}
