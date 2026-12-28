/** Reads a row of tiles as one side of an equation and works out its value. */
import { type Value, MathError, derivative, integral, isFunction, format, add, sub, mul, div, pow, sqrt, neg, factorial, integer, constant, rational, trig, asRational, encode, decode, equal } from './value.ts';
import { frac } from './frac.ts';

/**
 * Tiles are plain strings: whole numbers ("18"), constants ("π", "e"), finished
 * radicals ("√2"), operators (+ − × ÷ ^ !) and the radical operator on its own ("√").
 * A forge can also make negative numbers and fractions ("−2", "5/3"), and anything else as "#" and
 * its exact value, such as "#2*3^1/2" for 2√3. Each is one tile: "−2" squared is 4.
 * Functions of x are tiles too: "x", "sinx", "cosx" and "lnx", or "#3*x^2" for 3x².
 * A picture is "name:value", such as "dog:4" or "pie3of8:3/8". The player never sees the value.
 * A letter is written the same way, such as "x:4" or "y:−3". Its value is for the player to work out.
 * "x:?" is a letter the player sets. What it's worth depends on the state of play: see `settings` in rules.ts.
 */
export type Tile = string;
export type TileKind = 'number' | 'constant' | 'operator' | 'star' | 'picture' | 'letter' | 'function';

/** A star, carried like a tile but never part of an equation. */
export const STAR = '★';
const OPERATORS = ['+', '−', '×', '÷', '^', '√', '!', '(', ')'];

/** Functions of x that come as one tile, and the base each is made of in value.ts. */
const FUNCTIONS: Record<string, 'x' | 'sin' | 'cos' | 'ln'> = { x: 'x', sinx: 'sin', cosx: 'cos', lnx: 'ln' };
/**
 * Carved frames. "d/dx( … )" is a derivative. "∫ a b … dx" is an integral from a to b. "det( a b c d )" is
 * a determinant, row by row. The limits and entries are one tile each: see `entry` in equation.ts.
 * "sin( … )" and "cos( … )" take an angle in radians, or x on its own.
 * Figures work the same way: "rect( w h )", "tri( w h )" and "disc( r )" are the area of a rectangle, a right
 * triangle and a circle, and "hyp( a b )" is the length of a right triangle's longest side.
 */
export const ENTRIES: Record<string, number> = { '∫': 2, 'det(': 4, 'rect(': 2, 'tri(': 2, 'hyp(': 2, 'disc(': 1 };
/** Frames that hold a whole expression and end at the matching ")". */
export const WRAPS = ['d/dx(', 'sin(', 'cos('];
export const FRAMES = [...Object.keys(ENTRIES), ...WRAPS, 'dx'];
/** Whether a tile is a letter that the player sets. */
export const isSettable = (t: Tile) => /^[a-z]:\?$/.test(t);
/** Stands for a limit or an entry that hasn't been filled in. */
export const MISSING = '?';

export function tileKind(t: Tile): TileKind {
  if (t in FUNCTIONS || (t[0] === '#' && /\*(x|sin|cos|ln|exp)\^/.test(t))) return 'function';
  if (FRAMES.includes(t)) return 'operator';
  return t === STAR ? 'star' : /^[a-z]:/.test(t) ? 'letter' : t.includes(':') ? 'picture' : OPERATORS.includes(t) ? 'operator' : /^−?\d+(\/\d+)?$/.test(t) ? 'number' : 'constant';
}

/** Pictures and letters: tiles that stand for a number without saying which. */
export const isHidden = (t: Tile) => tileKind(t) === 'picture' || tileKind(t) === 'letter';

export function tileValue(t: Tile): Value {
  if (t === 'π' || t === 'e') return constant(t);
  if (/^\d+$/.test(t)) return integer(BigInt(t));
  if (FUNCTIONS[t]) return constant(FUNCTIONS[t]);
  if (t[0] === '#') return decode(t.slice(1));
  const [, minus, over, under] = /^(−?)(\d+)(?:\/(\d+))?$/.exec(t) ?? [];
  if (over) return rational(frac(BigInt(over) * (minus ? -1n : 1n), BigInt(under ?? 1)));
  if (/^√\d+$/.test(t)) return sqrt(integer(BigInt(t.slice(1))));
  if (isSettable(t)) throw new MathError(`${t[0]} isn’t set`);
  const hidden = /:(.+)$/.exec(t)?.[1];
  if (hidden) return tileValue(hidden);
  throw new MathError(`Unknown tile ${t}`);
}

/** The tile for a value, written the usual way where there is one so that it matches tiles found elsewhere. */
export function tileFor(v: Value): Tile {
  const r = asRational(v);
  if (r) return `${r.n < 0n ? `−${-r.n}` : r.n}${r.d === 1n ? '' : `/${r.d}`}`;
  for (const t of ['π', 'e', ...Object.keys(FUNCTIONS)]) if (equal(v, tileValue(t))) return t;
  if (isFunction(v)) return `#${encode(v)}`;
  const square = v.num < 1e6 ? Math.round(v.num * v.num) : 0;
  return v.terms && v.num > 0 && equal(v, sqrt(integer(square))) ? `√${square}` : `#${encode(v)}`;
}

/** What a function tile says, such as "sin x" or "3x²". */
export const written = (t: Tile) => format(tileValue(t));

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
  function close(t: Tile) { if (peek() !== t) throw new MathError('This doesn’t read as maths'); i++; }
  function entry(): Value {
    const t = peek();
    if (t === MISSING || !isNum(t)) throw new MathError('Every space around the frame needs a number');
    i++;
    return tileValue(t!);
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
    if (t && WRAPS.includes(t)) { i++; const v = sum(); close(')'); return t === 'd/dx(' ? derivative(v) : trig(t === 'sin(' ? 'sin' : 'cos', v); }
    if (t === '∫') { i++; const from = entry(), to = entry(), v = sum(); close('dx'); return integral(from, to, v); }
    if (t === 'det(') { i++; const [a, b, c, d] = [entry(), entry(), entry(), entry()]; close(')'); return sub(mul(a, d), mul(b, c)); }
    if (t && t in ENTRIES) {
      i++;
      const sides = Array.from({ length: ENTRIES[t]! }, entry), [a, b = a] = sides as [Value, Value?];
      close(')');
      if (sides.some(v => isFunction(v) || v.num <= 0)) throw new MathError('A length has to be more than 0');
      if (t === 'disc(') return mul(constant('π'), mul(a, a));
      return t === 'hyp(' ? sqrt(add(mul(a, a), mul(b, b))) : t === 'tri(' ? div(mul(a, b), integer(2)) : mul(a, b);
    }
    if (!isNum(t)) throw new MathError(t === undefined ? 'It ends too early' : `${t} is out of place`);
    i++;
    return tileValue(t!);
  }

  const v = sum();
  if (i < tiles.length) throw new MathError(isNum(peek()) ? 'Needs an operator between numbers' : `${peek()} is out of place`);
  return v;
}
