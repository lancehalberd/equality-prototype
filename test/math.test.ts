import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from '../src/math/expr.ts';
import { equal, format, formatDecimal, MathError } from '../src/math/value.ts';

const v = (s: string) => evaluate(s.split(' '));
const same = (a: string, b: string) => assert.ok(equal(v(a), v(b)), `${a} = ${b}`);
const differ = (a: string, b: string) => assert.ok(!equal(v(a), v(b)), `${a} ≠ ${b}`);

test('order of operations', () => {
  same('2 + 3 × 4', '14'); same('2 ^ 3 ^ 2', '512'); same('( 2 + 3 ) × 4', '20');
  same('− 3 ^ 2', '− 9'); same('√ 9 ^ 2', '9'); same('2 × ( − 3 )', '− 6'); same('− 2 + 5', '3'); same('3 !', '6'); same('8 − 3 − 2', '3');
});
test('radicals are exact', () => {
  same('√ 8', '2 × √2'); same('√2 × √2', '2'); same('√ 18 × √2', '6'); same('2 ^ ( 1 ÷ 2 )', '√2');
  same('√ ( 3 + 2 × √2 )', '1 + √2'); same('6 ÷ √2', '3 × √2'); same('√ ( 1 ÷ 2 )', '√2 ÷ 2'); same('√ √ 16', '2');
});
test('π and e are exact', () => {
  same('π × 3 ^ 2', '9 × π'); same('e ^ 2 × e ^ 3', 'e ^ 5'); same('√ ( e ^ 6 )', 'e ^ 3'); same('e ^ 0', '1'); same('π ÷ π', '1');
  differ('355 ÷ 113', 'π'); differ('22 ÷ 7', 'π'); differ('e ^ π', 'π ^ e');
});
test('thirds do not drift', () => same('1 ÷ 3 + 1 ÷ 3 + 1 ÷ 3', '1'));
test('nonsense is refused', () => {
  for (const s of ['1 2', '− − 2', '3 − − 2', '2 × − 3', '+ 3', '3 +', '1 ÷ 0', '0 ^ 0', '√ ( 0 − 4 )', '√', '( 2', '2 π', '9 ^ 9 ^ 9', '99 !']) assert.throws(() => v(s), MathError, s);
});
test('short text', () => {
  assert.equal(format(v('√ 72')), '6√2'); assert.equal(format(v('9 × π + e')), '9π + e'); assert.equal(format(v('1 ÷ 2')), '1/2'); assert.equal(format(v('e ^ 5')), 'e⁵');
});
test('decimals', () => {
  const d = (s: string) => formatDecimal(v(s));
  assert.deepEqual([d('12'), d('1 ÷ 2'), d('1 ÷ 3'), d('√ 8'), d('√ 8 × √2'), d('π × 3 ^ 2 − e'), d('2 − 5'), d('4 ^ 12')], ['12', '0.5', '≈ 0.333333', '≈ 2.82843', '4', '≈ 25.5561', '−3', '16777216']);
});
