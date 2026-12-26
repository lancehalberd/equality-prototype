/**
 * Exact values for the numbers the game uses.
 *
 * A value is a sum of terms. Each term is a rational coefficient times powers
 * of "bases": primes, π and e, with rational exponents. Prime exponents are kept in [0, 1), so
 * √8 and 2 × √2 both become 2·2^(1/2) and compare as equal without any rounding.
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

const baseNum = (b: string) => (b === 'π' ? Math.PI : b === 'e' ? Math.E : Number(b));
const termNum = (t: Term) => t.p.reduce((x, [b, e]) => x * baseNum(b) ** toNum(e), toNum(t.c));
const keyOf = (p: Powers) => p.map(([b, e]) => `${b}^${fStr(e)}`).join('*');

function approx(num: number): Value {
  if (!Number.isFinite(num)) throw new MathError('That number is too large');
  return { terms: null, num };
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
export const constant = (name: 'π' | 'e'): Value => fromTerms([{ c: ONE, p: [[name, ONE]] }]);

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
    if (b !== 'π' && b !== 'e') {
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
  a.terms && b.terms ? fromTerms([...a.terms.values(), ...b.terms.values()]) : approx(a.num + b.num);
export const sub = (a: Value, b: Value) => add(a, neg(b));

export function mul(a: Value, b: Value): Value {
  if (!a.terms || !b.terms) return approx(a.num * b.num);
  const out: Term[] = [];
  for (const x of a.terms.values()) for (const y of b.terms.values()) out.push(mulTerm(x, y));
  return fromTerms(out);
}

export function div(a: Value, b: Value): Value {
  if (isZero(b)) throw new MathError('You can’t divide by zero');
  const t = only(b);
  return a.terms && t ? mul(a, fromTerms([invTerm(t)])) : approx(a.num / b.num);
}

export const isZero = (v: Value) => (v.terms ? v.terms.size === 0 : Math.abs(v.num) < 1e-12);

export function pow(a: Value, b: Value): Value {
  const e = asRational(b);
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
  if (a.num < 0) throw new MathError('That has no real value');
  const t = only(a);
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
  return approx(a.num ** b.num);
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
  if (a.terms && b.terms) {
    if (a.terms.size !== b.terms.size) return false;
    for (const [k, t] of a.terms) { const o = b.terms.get(k); if (!o || !fEq(o.c, t.c)) return false; }
    return true;
  }
  return Math.abs(a.num - b.num) <= 1e-11 * Math.max(1, Math.abs(a.num));
}

/** Whether a is smaller than b. Exact for fractions; otherwise equality is exact and the order is numeric. */
export function less(a: Value, b: Value): boolean {
  if (equal(a, b)) return false;
  const x = asRational(a), y = asRational(b);
  return x && y ? x.n * y.d < y.n * x.d : a.num < b.num;
}

const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

/** The value as a decimal: whole numbers as they are, anything else to six digits. */
export function formatDecimal(v: Value): string {
  const short = Number(v.num.toPrecision(6)), r = asRational(v);
  const exact = r ? r.d === 1n || (short * Number(r.d) === Number(r.n)) : false;
  return `${exact ? '' : '≈ '}${r?.d === 1n ? r.n : short}`.replace('-', '−');
}

/** Short text for the player, such as "6√2" or "9π". Falls back to a decimal. */
export function format(v: Value): string {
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
