import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS } from '../src/worlds/index.ts';
import { evaluate } from '../src/math/expr.ts';
import { equal, MathError } from '../src/math/value.ts';
import { parseEquation, settable, solveFor } from '../src/game/equation.ts';
import { place, newState, result, settersOf, settings, take, walk, equationOf, type Outcome, type State } from '../src/game/rules.ts';
import { solve } from '../src/game/solver.ts';
import type { Level } from '../src/game/types.ts';

const ok = (o: Outcome): State => { assert.ok(o.ok, o.ok ? '' : o.why); return o.state; };
const setX = (text: string, ...tiles: string[]) => solveFor(parseEquation(text), tiles, 'x');
const LEVELS = WORLDS.flatMap(w => w.floors.flatMap(f => [f.hub, ...f.levels]));

test('a letter gets a value when exactly one number makes its equation true', () => {
  for (const [eq, tiles, is] of [['x:? = _', ['5'], 'x:5'], ['_ × x:? = 12', ['3'], 'x:4'], ['_ × x:? = 12', ['5'], 'x:12/5'], ['_ − x:? = _', ['1', '4'], 'x:−3'], ['12 ÷ x:? = _', ['3'], 'x:4'], ['x:? ^ _ = 64', ['3'], 'x:4'],
    ['x:? ^ _ = −8', ['3'], 'x:−2'], ['√ x:? = _', ['3'], 'x:9'], ['det( 3 x:? _ _ ) = 5', ['2', '3'], 'x:2'], ['x:? + x:? = _ + x:?', ['7'], 'x:7'], ['x:? = _', ['π'], 'x:π']] as const) assert.equal(setX(eq, ...tiles), is, `${eq} with ${tiles}`);
});
test('a letter has no value when nothing fits, more than one number does, or every number does', () => {
  for (const [eq, ...tiles] of [['x:? = _'], ['_ × x:? = 12', '0'], ['_ × x:? = 0', '0'], ['x:? ^ _ = 9', '2'], ['x:? ^ _ = 64', '6'], ['√ x:? = _', '−3'], ['12 ÷ x:? = _', '0'], ['x:? = _', 'x'], ['x:? + _ = 5', 'x'], ['x:? = _', 'x:?']] as const)
    assert.equal(solveFor(parseEquation(eq), tiles.length ? tiles : [null], 'x'), null, `${eq} with ${tiles}`);
});
const l: Level = {
  id: 'try', title: '', intro: '', hint: '', start: 'a', doors: [{ id: 'd', a: 'a', b: 'b', eq: 'x:? + _ = 7' }],
  rooms: [
    { id: 'a', x: 0, y: 0, w: 400, h: 400, tiles: ['2', '3', '4', '5', 'x:?'], setters: [{ id: 's', eq: 'x:? = _', sets: 'x' }, { id: 't', eq: 'y:? = x:? × _', sets: 'y' }], lamps: [{ id: 'l', eq: 'y:? = 8' }], chests: [{ id: 'c', eq: 'x:? × _ = 12', tiles: ['9'] }], vaults: [{ id: 'v', eq: '[6] = _' }] },
    { id: 'b', x: 500, y: 0, w: 100, h: 100, goal: true },
  ],
};
test('changing a letter changes it everywhere at once, but what a chest gave stays', () => {
  let s = newState(l);
  assert.deepEqual(settings(l, s), { 'x:?': null, 'y:?': null });
  s = ok(place(l, s, '3', 'd', 0));
  assert.ok(!result(l, s, 'd').solved);
  s = ok(place(l, s, '4', 's', 0));
  assert.ok(result(l, s, 'd').solved && walk(l, s, 'b').ok);
  s = ok(place(l, s, '2', 't', 0));
  assert.ok(result(l, s, 'l').solved);
  s = ok(place(l, ok(take(l, s, 'd', 0)), '3', 'c', 0));
  assert.ok(s.inventory.includes('9') && s.inventory.includes('3'));
  s = ok(take(l, s, 's', 0));
  assert.ok(!result(l, s, 'l').solved && !walk(l, s, 'b').ok && 'c' in s.opened);
});
test('a letter that can change doesn’t go in a vault, and letters can’t be set in a circle', () => {
  assert.equal(place(l, newState(l), 'x:?', 'v', 1).ok, false);
  const round: Level = { ...l, rooms: [{ ...l.rooms[0]!, setters: [{ id: 's', eq: 'x:? = y:?', sets: 'x' }, { id: 't', eq: 'y:? = x:?', sets: 'y' }] }, l.rooms[1]!] };
  assert.deepEqual(settings(round, newState(round)), { 'x:?': null, 'y:?': null });
});
test('the solver plays levels by setting letters', () => assert.equal(solve(l).steps?.length, 2));
test('every letter to set has one setter in its level, and is in no vault or forge', () => {
  for (const x of LEVELS) {
    const sets = settersOf(x).map(s => s.sets), used = x.rooms.flatMap(r => [...(r.tiles ?? []), ...(r.chests ?? []).flatMap(c => c.tiles)]);
    const eqs = [...x.doors.filter(d => d.eq), ...x.rooms.flatMap(r => [...(r.chests ?? []), ...(r.lamps ?? []), ...(r.setters ?? [])])].flatMap(e => settable(parseEquation(e.eq), used));
    assert.equal(new Set(sets).size, sets.length, x.id);
    assert.ok(eqs.every(t => sets.includes(t[0]!)), x.id);
    for (const r of x.rooms) for (const v of [...(r.vaults ?? []), ...(r.forges ?? [])]) assert.ok(!v.eq.includes(':?'), x.id);
    for (const s of settersOf(x)) assert.ok(settable(equationOf(x, s.id).eq, []).includes(`${s.sets}:?`), x.id);
  }
});
test('figures are worth their area, or their longest side', () => {
  for (const [a, b] of [['rect( 3 4 )', '12'], ['tri( 3 5 )', '15 ÷ 2'], ['disc( 3 )', '9 × π'], ['hyp( 3 4 )', '5'], ['hyp( 1 1 )', '√ 2'], ['rect( 3 5 ) − tri( 2 4 )', '11']] as const) assert.ok(equal(evaluate(a.split(' ')), evaluate(b.split(' '))), a);
  for (const a of ['rect( 0 4 )', 'disc( −2 )', 'hyp( x 2 )', 'tri( 3 )']) assert.throws(() => evaluate(a.split(' ')), MathError, a);
});
