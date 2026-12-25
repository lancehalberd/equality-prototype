/** Exact rational numbers on BigInt. Always reduced, denominator always positive. */
export interface Frac { readonly n: bigint; readonly d: bigint }

const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a; b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};

export function frac(n: bigint | number, d: bigint | number = 1n): Frac {
  let nn = BigInt(n), dd = BigInt(d);
  if (dd === 0n) throw new Error('zero denominator');
  if (dd < 0n) { nn = -nn; dd = -dd; }
  const g = gcd(nn, dd) || 1n;
  return { n: nn / g, d: dd / g };
}
export const ZERO = frac(0), ONE = frac(1), HALF = frac(1, 2);
export const fAdd = (a: Frac, b: Frac) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const fMul = (a: Frac, b: Frac) => frac(a.n * b.n, a.d * b.d);
export const fDiv = (a: Frac, b: Frac) => frac(a.n * b.d, a.d * b.n);
export const fNeg = (a: Frac): Frac => ({ n: -a.n, d: a.d });
export const fEq = (a: Frac, b: Frac) => a.n === b.n && a.d === b.d;
export const isInt = (a: Frac) => a.d === 1n;
export const toNum = (a: Frac) => Number(a.n) / Number(a.d);
export const fStr = (a: Frac) => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);
