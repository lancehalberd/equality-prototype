import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, tileFor, tileKind, tileValue, written } from '../src/math/expr.ts';
import { equal, less, MathError } from '../src/math/value.ts';
import { check, parseEquation } from '../src/game/equation.ts';

const value = (text: string) => evaluate(text.split(' '));
const same = (a: string, b: string) => assert.ok(equal(value(a), value(b)), `${a} should be ${b}`);

test('derivatives', () => {
  same('d/dx( x ^ 3 )', '3 × x ^ 2');
  same('d/dx( x × x + 7 )', '2 × x');
  same('d/dx( 5 )', '0');
  same('d/dx( sinx × cosx )', 'cosx ^ 2 − sinx ^ 2');
  same('d/dx( d/dx( sinx ) )', '− sinx');
  same('d/dx( e ^ ( 2 × x ) )', '2 × e ^ ( 2 × x )');
  same('d/dx( lnx )', '1 ÷ x');
  same('d/dx( √ x )', '1 ÷ ( 2 × √ x )');
});
test('integrals are exact, and turn negative when the limits trade places', () => {
  for (const [a, b] of [['∫ 0 3 x ^ 2 dx', '9'], ['∫ 3 0 x ^ 2 dx', '−9'], ['∫ 0 π sinx dx', '2'], ['∫ 0 2 5 dx', '10'], ['∫ 1 e 1 ÷ x dx', '1'], ['∫ 0 1 x × e ^ x dx', '1'],
    ['∫ 0 π x × sinx dx', 'π'], ['∫ 0 π sinx ^ 2 dx', 'π ÷ 2'], ['∫ 1 3 d/dx( x ^ 3 ) dx', '26'], ['∫ 1 e lnx dx', '1']] as const) same(a, b);
});
/** The exact integrals, checked against adding up thin strips. */
test('integrals agree with a numeric sum', () => {
  const at = (f: string, x: number) => Function('x', 'sin', 'cos', 'exp', 'log', `return ${f}`)(x, Math.sin, Math.cos, Math.exp, Math.log) as number;
  for (const [ours, theirs] of [['x ^ 3 − 2 × x', 'x**3-2*x'], ['x ^ 2 × cosx', 'x*x*cos(x)'], ['sinx × cosx', 'sin(x)*cos(x)'], ['cosx ^ 2', 'cos(x)**2'], ['x ^ 2 × e ^ x', 'x*x*exp(x)'], ['lnx + 1 ÷ x', 'log(x)+1/x']] as const) {
    let sum = 0;
    for (let i = 0; i < 20000; i++) sum += at(theirs, 1 + (i + 0.5) / 10000) / 10000;
    assert.ok(Math.abs(value(`∫ 1 3 ${ours} dx`).num - sum) < 1e-6, ours);
  }
});
test('determinants, with numbers and with x', () => {
  same('det( 1 2 3 4 )', '−2');
  same('det( 3 4 1 2 )', '2');
  same('det( 4 x x x )', '4 × x − x ^ 2');
});
test('functions are equal only when they are equal for every x, and are never less than anything', () => {
  same('sinx ^ 2 + cosx ^ 2', '1');
  assert.ok(!equal(value('x'), value('1')) && !equal(value('x ^ 2'), value('2 × x')) && !equal(value('sinx'), value('cosx')));
  assert.ok(!less(value('x'), value('9')) && !less(value('0'), value('x')));
});
test('what can’t be worked out is refused', () => {
  for (const text of ['∫ −1 1 1 ÷ x dx', '∫ 0 x x dx', '1 ÷ ( 1 + x )', '2 ^ x', 'x ^ x', '√ ( x ^ 2 )', '∫ 0 1 dx', 'd/dx( )', 'det( 1 2 3 + )', '∫ 0 1 2 3 dx']) assert.throws(() => value(text), MathError, text);
});
test('functions are written the usual way, and survive as tiles', () => {
  for (const [text, says] of [['d/dx( x ^ 3 )', '3x²'], ['− sinx', '−sin x'], ['2 × x + 1', '2x + 1'], ['4 × x − x ^ 2', '4x − x²'], ['sinx + sinx', '2 sin x'], ['d/dx( sinx )', 'cos x'], ['e ^ x', 'eˣ']] as const) {
    const t = tileFor(value(text));
    assert.equal(written(t), says);
    assert.ok(tileKind(t) === 'function' && equal(tileValue(t), value(text)) && tileFor(tileValue(t)) === t, t);
  }
});
test('limits and entries can’t be left blank, but other spaces can', () => {
  const area = parseEquation('∫ _ _ _ _ _ dx = 6'), det = parseEquation('det( _ _ _ _ ) = 2');
  assert.ok(check(area, ['0', '3', '2', null, null]).solved);
  assert.ok(!check(area, [null, '0', '3', null, '2']).solved);
  assert.ok(!check(det, ['1', '2', null, null]).solved && check(det, ['2', '1', '4', '3']).solved);
});

test('sine and cosine take an angle, exactly where it is a well-known one', () => {
  for (const [a, b] of [['sin( π ÷ 6 )', '1 ÷ 2'], ['sin( π ÷ 3 )', '√ 3 ÷ 2'], ['cos( π ÷ 4 )', '√ 2 ÷ 2'], ['cos( π )', '−1'], ['cos( 3 × π ÷ 2 )', '0'], ['sin( − π ÷ 6 )', '−1 ÷ 2'],
    ['cos( 2 × π ÷ 3 )', '−1 ÷ 2'], ['sin( cos( π ÷ 2 ) )', '0'], ['sin( x )', 'sinx'], ['d/dx( cos( x ) )', '− sinx'], ['sin( π ÷ 6 ) ^ 2 + cos( π ÷ 6 ) ^ 2', '1']] as const) same(a, b);
  assert.notEqual(value('sin( 3 )').num, 0);
  for (const text of ['sin( )', 'cos( 2 × x )', 'sin( π', 'sin( cosx )', '2 sin( π )']) assert.throws(() => value(text), MathError, text);
});
