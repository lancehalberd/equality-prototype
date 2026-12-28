/**
 * Exact values for the numbers the game uses.
 *
 * A value is a sum of terms. Each term is a rational coefficient times powers
 * of "bases": primes, π and e, with rational exponents. Prime exponents are kept in [0, 1), so
 * √8 and 2 × √2 both become 2·2^(1/2) and compare as equal without any rounding.
 *
 * Functions of x work the same way: x, sin x, cos x, ln x and e^x ("exp") are bases too. Their `num` is
 * the value at one arbitrary point, which is only good for telling two functions apart. A function that
 * doesn't fit this form (such as 1 ÷ (1 + x)) is refused.
 *
 * The few results that do not fit this form (such as 2^π, or 1 ÷ (1 + √2)) have
 * `terms: null` and are compared numerically instead.
 */
import { type Frac, frac, ZERO, ONE, HALF, fAdd, fMul, fDiv, fNeg, fEq, isInt, toNum, fStr } from './frac.ts';

type Powers = ReadonlyArray<readonly [base: string, exp: Frac]>;
interface Term { readonly c: Frac; readonly p: Powers }
export interface Value { readonly terms: ReadonlyMap<string, Term> | null; readonly num: number }

/** Thrown when an expression has no value the game accepts. The message is shown to the player. */
export class MathError extends Error {}

/** The arbitrary point where functions are compared. */
const AT = 0.8374610529;
const FUNCTIONS: Record<string, number> = { x: AT, sin: Math.sin(AT), cos: Math.cos(AT), ln: Math.log(AT), exp: Math.exp(AT) };
const isLetter = (b: string) => b === 'π' || b === 'e' || b in FUNCTIONS;
/** Whether a value depends on x. */
export const isFunction = (v: Value) => !!v.terms && [...v.terms.values()].some(t => t.p.some(([b]) => b in FUNCTIONS));
const baseNum = (b: string) => (b === 'π' ? Math.PI : b === 'e' ? Math.E : FUNCTIONS[b] ?? Number(b));
const termNum = (t: Term) => t.p.reduce((x, [b, e]) => x * baseNum(b) ** toNum(e), toNum(t.c));
const keyOf = (p: Powers) => p.map(([b, e]) => `${b}^${fStr(e)}`).join('*');

function approx(num: number): Value {
  if (!Number.isFinite(num)) throw new MathError('That number is too large');
  return { terms: null, num };
}

/** For results that don't fit the exact form. With an x in them there is nothing to fall back on. */
function rough(num: number, ...from: Value[]): Value {
  if (from.some(isFunction)) throw new MathError('That’s too tangled to work out here');
  return approx(num);
}

function fromTerms(list: Term[]): Value {
  const m = new Map<string, Term>();
  for (const t of list) {
    const k = keyOf(t.p), old = m.get(k), c = old ? fAdd(old.c, t.c) : t.c;
    if (c.n === 0n) m.delete(k); else m.set(k, { c, p: t.p });
  }
  const num = [...m.values()].reduce((s, t) => s + termNum(t), 0);
  if (!Number.isFinite(num)) throw new MathError('That number is too large');
  return { terms: m, num };
}

export const rational = (f: Frac): Value => fromTerms([{ c: f, p: [] }]);
export const integer = (n: number | bigint): Value => rational(frac(n));
export const constant = (name: 'π' | 'e' | 'x' | 'sin' | 'cos' | 'ln'): Value => fromTerms([{ c: ONE, p: [[name, ONE]] }]);

/** The value as a plain rational, or null when it is not one. */
export function asRational(v: Value): Frac | null {
  if (!v.terms) return null;
  if (v.terms.size === 0) return ZERO;
  return v.terms.size === 1 ? v.terms.get('')?.c ?? null : null;
}

function normal(c: Frac, raw: Map<string, Frac>): Term {
  const p: [string, Frac][] = [];
  for (const [b, e] of raw) {
    let rest = e;
    if (!isLetter(b)) {
      const whole = e.n >= 0n ? e.n / e.d : -((-e.n + e.d - 1n) / e.d);
      const f = frac(BigInt(b) ** (whole < 0n ? -whole : whole));
      c = whole < 0n ? fDiv(c, f) : fMul(c, f);
      rest = fAdd(e, frac(-whole));
    }
    if (rest.n !== 0n) p.push([b, rest]);
  }
  p.sort((x, y) => (x[0] < y[0] ? -1 : 1));
  return { c, p };
}

function mulTerm(a: Term, b: Term): Term {
  const m = new Map<string, Frac>(a.p);
  for (const [k, e] of b.p) m.set(k, fAdd(m.get(k) ?? ZERO, e));
  return normal(fMul(a.c, b.c), m);
}
const invTerm = (t: Term) => normal(fDiv(ONE, t.c), new Map(t.p.map(([b, e]) => [b, fNeg(e)])));
const only = (v: Value): Term | null => (v.terms?.size === 1 ? [...v.terms.values()][0]! : null);

export const neg = (a: Value): Value =>
  a.terms ? fromTerms([...a.terms.values()].map(t => ({ c: fNeg(t.c), p: t.p }))) : approx(-a.num);
export const add = (a: Value, b: Value): Value =>
  a.terms && b.terms ? fromTerms([...a.terms.values(), ...b.terms.values()]) : rough(a.num + b.num, a, b);
export const sub = (a: Value, b: Value) => add(a, neg(b));

export function mul(a: Value, b: Value): Value {
  if (!a.terms || !b.terms) return rough(a.num * b.num, a, b);
  const out: Term[] = [];
  for (const x of a.terms.values()) for (const y of b.terms.values()) out.push(mulTerm(x, y));
  return fromTerms(out);
}

export function div(a: Value, b: Value): Value {
  if (isZero(b)) throw new MathError('You can’t divide by zero');
  const t = only(b);
  return a.terms && t ? mul(a, fromTerms([invTerm(t)])) : rough(a.num / b.num, a, b);
}

export const isZero = (v: Value) => (v.terms ? v.terms.size === 0 : Math.abs(v.num) < 1e-12);

export function pow(a: Value, b: Value): Value {
  const e = asRational(b);
  if (isFunction(b)) return exponential(a, b);
  if (isZero(a)) {
    if (b.num > 0) return integer(0);
    throw new MathError(isZero(b) ? '0 ^ 0 has no value here' : 'You can’t divide by zero');
  }
  if (Math.abs(b.num) * Math.abs(Math.log2(Math.abs(a.num))) > 900) throw new MathError('That number is too large');
  if (e && isInt(e) && a.terms) {
    const k = e.n < 0n ? -e.n : e.n;
    const t = only(a);
    if (t) {
      const f = frac(t.c.n ** k, t.c.d ** k);
      const r = normal(f, new Map(t.p.map(([x, y]) => [x, fMul(y, frac(k))])));
      return fromTerms([e.n < 0n ? invTerm(r) : r]);
    }
    if (k <= 12n) {
      let r = integer(1);
      for (let i = 0n; i < k; i++) r = mul(r, a);
      return e.n < 0n ? div(integer(1), r) : r;
    }
  }
  if (isFunction(a) ? only(a)?.c.n! < 0n : a.num < 0 && !(e && isInt(e))) throw new MathError('That has no real value');
  const t = only(a);
  // √(x²) is x only where x isn't negative.
  if (e && t?.p.some(([x, y]) => x in FUNCTIONS && x !== 'exp' && y.n % 2n === 0n && fMul(y, e).n % 2n !== 0n)) throw new MathError('That’s too tangled to work out here');
  if (e && t) {
    const m = new Map<string, Frac>(t.p.map(([x, y]) => [x, fMul(y, e)]));
    const parts = [factor(t.c.n), factor(t.c.d)];
    if (parts[0] && parts[1]) {
      parts.forEach((fs, i) => {
        for (const [q, k] of fs!) m.set(q, fAdd(m.get(q) ?? ZERO, fMul(frac(i ? -k : k), e)));
      });
      return fromTerms([normal(ONE, m)]);
    }
  }
  return rough(a.num ** b.num, a);
}
/** e to the power of something with x in it, such as e^x or e^(2x + 1). Nothing else is raised to an x. */
function exponential(a: Value, b: Value): Value {
  const t = only(a);
  if (!t || !fEq(t.c, ONE) || t.p.length !== 1 || t.p[0]![0] !== 'e') throw new MathError('Only e can be raised to an x here');
  let r = integer(1);
  for (const { c, p } of b.terms!.values()) {
    if (p.length > 1 || (p[0] && !(p[0][0] === 'x' && fEq(p[0][1], ONE)))) throw new MathError('That’s too tangled to work out here');
    r = mul(r, fromTerms([{ c: ONE, p: [[p[0] ? 'exp' : 'e', fMul(c, t.p[0]![1])]] }]));
  }
  return r;
}
export const sqrt = (a: Value) => (isZero(a) ? a : pow(a, rational(HALF)));

export function factorial(a: Value): Value {
  const f = asRational(a);
  if (!f || !isInt(f) || f.n < 0n) throw new MathError('! needs a whole number');
  if (f.n > 20n) throw new MathError('That number is too large');
  let r = 1n;
  for (let i = 2n; i <= f.n; i++) r *= i;
  return integer(r);
}

function factor(n: bigint): [string, number][] | null {
  if (n > 1_000_000_000_000n) return null;
  let x = Number(n);
  const out: [string, number][] = [];
  for (let q = 2; q * q <= x; q++) {
    let k = 0;
    while (x % q === 0) { x /= q; k++; }
    if (k) out.push([`${q}`, k]);
  }
  if (x > 1) out.push([`${x}`, 1]);
  return out;
}

export function equal(a: Value, b: Value): boolean {
  // Functions can be equal without looking it: sin² x + cos² x is 1.
  if (isFunction(a) || isFunction(b)) return !!a.terms && !!b.terms && Math.abs(a.num - b.num) <= 1e-12 * Math.max(1, Math.abs(a.num));
  if (a.terms && b.terms) {
    if (a.terms.size !== b.terms.size) return false;
    for (const [k, t] of a.terms) { const o = b.terms.get(k); if (!o || !fEq(o.c, t.c)) return false; }
    return true;
  }
  return Math.abs(a.num - b.num) <= 1e-11 * Math.max(1, Math.abs(a.num));
}

/** Whether a is smaller than b. Exact for fractions; otherwise equality is exact and the order is numeric. */
export function less(a: Value, b: Value): boolean {
  if (equal(a, b) || isFunction(a) || isFunction(b)) return false;
  const x = asRational(a), y = asRational(b);
  return x && y ? x.n * y.d < y.n * x.d : a.num < b.num;
}

const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

/** The value as a decimal: whole numbers as they are, anything else to six digits. */
export function formatDecimal(v: Value): string {
  if (isFunction(v)) return format(v);
  const short = Number(v.num.toPrecision(6)), r = asRational(v);
  const exact = r ? r.d === 1n || (short * Number(r.d) === Number(r.n)) : false;
  return `${exact ? '' : '≈ '}${r?.d === 1n ? r.n : short}`.replace('-', '−');
}

/** Short text for the player, such as "6√2" or "9π". Falls back to a decimal. */
export function format(v: Value): string {
  if (isFunction(v)) return formatFunction(v);
  const decimal = formatDecimal(v);
  if (!v.terms) return decimal;
  if (v.terms.size === 0) return '0';
  let out = '';
  for (const t of v.terms.values()) {
    let root = 1n, tail = '';
    for (const [b, e] of t.p) {
      if (b !== 'π' && b !== 'e') {
        if (!fEq(e, HALF)) return decimal;
        root *= BigInt(b);
      } else {
        if (!isInt(e)) return decimal;
        tail += b + (e.n === 1n ? '' : [...`${e.n}`].map(c => SUP[c]).join(''));
      }
    }
    const sym = (root > 1n ? `√${root}` : '') + tail;
    const abs = t.c.n < 0n ? fNeg(t.c) : t.c;
    const top = sym && abs.n === 1n ? sym : `${abs.n}${sym}`;
    const s = abs.d === 1n ? top : `${top}/${abs.d}`;
    out += out ? (t.c.n < 0n ? ' − ' : ' + ') + s : (t.c.n < 0n ? '−' : '') + s;
  }
  return out.length > 22 ? decimal : out;
}

/** Such as "3x² + 1" or "−2 sin x". */
function formatFunction(v: Value): string {
  const up = (e: Frac) => (fEq(e, ONE) ? '' : [...fStr(e)].map(c => SUP[c] ?? 'ᐟ').join(''));
  const degree = (t: Term) => t.p.reduce((n, [b, e]) => n + (b === 'x' ? toNum(e) : b in FUNCTIONS ? 0.5 : 0), 0);
  // Highest power first, unless that would put a minus sign in front for no reason.
  const terms = [...v.terms!.values()].sort((a, b) => degree(b) - degree(a)), first = terms.findIndex(t => t.c.n > 0n);
  if (first > 0) terms.unshift(...terms.splice(first, 1));
  return terms.map((t, i) => {
    const functions = t.p.filter(([b]) => b in FUNCTIONS), c = t.c.n < 0n ? fNeg(t.c) : t.c;
    const front = fromTerms([{ c, p: t.p.filter(([b]) => !(b in FUNCTIONS)) }]), plain = fEq(c, ONE) && functions.length === t.p.length;
    const words = functions.map(([b, e]) => (b === 'x' ? `x${up(e)}` : b === 'exp' ? `e${fEq(e, ONE) ? 'ˣ' : `${up(e)}ˣ`}` : `${b}${up(e)} x`)).sort((a, b) => a.length - b.length).join(' ');
    const text = !functions.length ? format(front) : plain ? words : `${format(front)}${/^[xe]/.test(words) ? '' : ' '}${words}`;
    return (i ? (t.c.n < 0n ? ' − ' : ' + ') : t.c.n < 0n ? '−' : '') + text;
  }).join('');
}

/** The value as text that `decode` reads back exactly. For storing, not for showing. */
export const encode = (v: Value): string =>
  v.terms ? [...v.terms.values()].map(t => [fStr(t.c), ...t.p.map(([b, e]) => `${b}^${fStr(e)}`)].join('*')).join(';') : `~${v.num}`;
export function decode(text: string): Value {
  if (text[0] === '~') return approx(Number(text.slice(1)));
  const read = (s: string) => { const [n, d = '1'] = s.split('/') as [string, string?]; return frac(BigInt(n), BigInt(d)); };
  return fromTerms(text.split(';').map(term => {
    const [c, ...powers] = term.split('*') as [string, ...string[]];
    return { c: read(c), p: powers.map(x => { const [b, e] = x.split('^') as [string, string]; return [b, read(e)] as const; }) };
  }));
}

/**
 * The one value of x that makes a function 0, or null when there is none, there are several, or it's in
 * a form that can't be solved here. It can solve anything with x to a single power, such as 3x − 12 or 12 ÷ x − 4.
 */
export function rootOf(f: Value): Value | null {
  if (!f.terms) return null;
  let power: Frac | null = null, by = integer(0), rest = integer(0);
  for (const t of f.terms.values()) {
    const has = t.p.filter(([b]) => b in FUNCTIONS), front = fromTerms([{ c: t.c, p: t.p.filter(([b]) => !(b in FUNCTIONS)) }]);
    if (!has.length) { rest = add(rest, front); continue; }
    const [b, e] = has[0]!;
    if (has.length > 1 || b !== 'x' || (power && !fEq(power, e))) return null;
    power = e; by = add(by, front);
  }
  if (!power || isZero(by)) return null;
  const k = div(neg(rest), by);
  if (fEq(power, ONE)) return k;
  if (fEq(power, frac(-1))) return isZero(k) ? null : div(integer(1), k);
  if (fEq(power, HALF)) return k.num < 0 ? null : mul(k, k);
  // An odd power has exactly one root, whatever the sign.
  if (!isInt(power) || power.n < 0n || power.n % 2n === 0n) return null;
  const root = pow(k.num < 0 ? neg(k) : k, rational(fDiv(ONE, power)));
  return k.num < 0 ? neg(root) : root;
}

/* ---------- calculus ---------- */

const powersOf = (t: Term) => new Map(t.p);
/** c × the bases to these powers. */
const term = (c: Frac, m: Map<string, Frac>): Value => fromTerms([normal(c, m)]);
const times = (v: Value, base: string, by: Frac) => mul(v, term(ONE, new Map([[base, by]])));
const MINUS = frac(-1);

/** The derivative by x. */
export function derivative(v: Value): Value {
  let sum = integer(0);
  for (const t of v.terms?.values() ?? []) for (const [b, e] of t.p) {
    if (!(b in FUNCTIONS)) continue;
    // One power less of this base, times the derivative of the base itself.
    const rest = powersOf(t);
    if (b !== 'exp') rest.set(b, fAdd(e, MINUS));
    const d = term(fMul(t.c, b === 'cos' ? fNeg(e) : e), rest);
    sum = add(sum, b === 'sin' ? times(d, 'cos', ONE) : b === 'cos' ? times(d, 'sin', ONE) : b === 'ln' ? times(d, 'x', MINUS) : d);
  }
  return sum;
}

/** Something whose derivative is x^n × f, for f one of sin, cos, or e^(kx), by parts. */
function byParts(n: bigint, f: 'sin' | 'cos' | 'exp', k: Frac): Value {
  const whole = f === 'sin' ? neg(constant('cos')) : f === 'cos' ? constant('sin') : term(fDiv(ONE, k), new Map([['exp', k]]));
  if (n === 0n) return whole;
  const less = f === 'exp' ? mul(rational(fDiv(frac(n), k)), byParts(n - 1n, 'exp', k))
    : f === 'sin' ? neg(mul(integer(n), byParts(n - 1n, 'cos', k))) : mul(integer(n), byParts(n - 1n, 'sin', k));
  return sub(times(whole, 'x', frac(n)), less);
}
function antiderivative(v: Value): Value {
  if (!v.terms) return rough(NaN, constant('x'));
  let sum = integer(0);
  for (const t of v.terms.values()) {
    const has = t.p.filter(([b]) => b in FUNCTIONS), outside = term(t.c, new Map(t.p.filter(([b]) => !(b in FUNCTIONS))));
    const n = has.find(([b]) => b === 'x')?.[1] ?? ZERO, others = has.filter(([b]) => b !== 'x'), [f, k] = others[0] ?? ['', ONE];
    let a: Value | null = null;
    if (!others.length) a = fEq(n, MINUS) ? constant('ln') : mul(rational(fDiv(ONE, fAdd(n, ONE))), term(ONE, new Map([['x', fAdd(n, ONE)]])));
    else if (others.length === 1 && isInt(n) && n.n >= 0n) {
      if (f === 'exp' || ((f === 'sin' || f === 'cos') && fEq(k, ONE))) a = byParts(n.n, f as 'sin' | 'cos' | 'exp', k);
      else if (f === 'ln' && fEq(k, ONE) && n.n === 0n) a = sub(times(constant('ln'), 'x', ONE), constant('x'));
      // sin² and cos²
      else if ((f === 'sin' || f === 'cos') && fEq(k, frac(2)) && n.n === 0n) a = mul(rational(HALF), (f === 'sin' ? sub : add)(constant('x'), mul(constant('sin'), constant('cos'))));
    } else if (others.length === 2 && n.n === 0n && others.every(([b, e]) => (b === 'sin' || b === 'cos') && fEq(e, ONE))) a = mul(rational(HALF), pow(constant('sin'), integer(2)));
    if (!a) throw new MathError('That area is too hard to work out here');
    sum = add(sum, mul(outside, a));
  }
  return sum;
}

/** sin of a value: exact for the angles with well-known answers. */
function sine(p: Value): Value {
  if (isZero(p)) return integer(0);
  const turn = asRational(div(p, constant('π')));
  if (turn && 12n % turn.d === 0n) {
    // In twelfths of π, brought between 0 and 24.
    const k = Number(((turn.n * (12n / turn.d)) % 24n + 24n) % 24n), half = k % 12, up = half > 6 ? 12 - half : half;
    const known: Record<number, Value> = { 0: integer(0), 2: rational(HALF), 3: div(sqrt(integer(2)), integer(2)), 4: div(sqrt(integer(3)), integer(2)), 6: integer(1) };
    const s = known[up];
    if (s) return k >= 12 ? neg(s) : s;
  }
  return approx(Math.sin(p.num));
}
const cosine = (p: Value) => sine(add(p, div(constant('π'), integer(2))));
/** sin or cos of an angle in radians. A function of x can only go inside if it's x itself. */
export function trig(f: 'sin' | 'cos', p: Value): Value {
  if (!isFunction(p)) return f === 'sin' ? sine(p) : cosine(p);
  if (equal(p, constant('x'))) return constant(f);
  throw new MathError(`${f} of that is too hard to work out here`);
}
function logarithm(p: Value): Value {
  if (p.num <= 0) throw new MathError('That has no real value');
  const t = only(p);
  if (t && fEq(t.c, ONE) && t.p.every(([b]) => b === 'e')) return rational(t.p[0]?.[1] ?? ZERO);
  return approx(Math.log(p.num));
}
/** A function's value where x is p. */
function valueAt(f: Value, p: Value): Value {
  let sum = integer(0);
  for (const t of f.terms!.values()) {
    let r = term(t.c, new Map(t.p.filter(([b]) => !(b in FUNCTIONS))));
    for (const [b, e] of t.p) if (b in FUNCTIONS) {
      const base = b === 'x' ? p : b === 'sin' ? sine(p) : b === 'cos' ? cosine(p) : b === 'ln' ? logarithm(p) : pow(constant('e'), p);
      r = mul(r, pow(base, rational(e)));
    }
    sum = add(sum, r);
  }
  return sum;
}
/** The integral of f by x from a to b. Going backwards turns its sign around. */
export function integral(a: Value, b: Value, f: Value): Value {
  if (isFunction(a) || isFunction(b)) throw new MathError('It has to start and stop at numbers');
  const breaks = [...(f.terms?.values() ?? [])].some(t => t.p.some(([x, e]) => x === 'ln' || (x === 'x' && e.n < 0n)));
  if (breaks && (isZero(a) || isZero(b) || a.num * b.num < 0)) throw new MathError('That has no value at 0');
  if (!f.terms) return mul(f, sub(b, a));
  const F = antiderivative(f);
  return sub(valueAt(F, b), valueAt(F, a));
}
