import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, hubWithRewards } from '../src/game/levels.ts';
import { solve } from '../src/game/solver.ts';
import { reachableRooms } from '../src/game/access.ts';
import { exchange, newState, pickUp, place, take, walk, vaultsOf, type Outcome, type State } from '../src/game/rules.ts';
import type { Level } from '../src/game/types.ts';

const all = [...LEVELS, hubWithRewards()];
const ok = (o: Outcome): State => { assert.ok(o.ok, o.ok ? '' : o.why); return o.state; };
const level = (id: string) => LEVELS.find(l => l.id === id)!;

for (const l of all) test(`${l.id} can be solved`, () => assert.ok(solve(l).steps));

test('taking a tile from a door closes it, and one-sided doors only work from their side', () => {
  const l = level('borrowed');
  let s = newState(l);
  for (const i of [0, 1, 2]) s = ok(pickUp(l, s, 'a', i));
  s = ok(place(l, ok(place(l, s, '7', 'd1', 0)), '×', 'd1', 1));
  assert.equal(take(l, ok(walk(l, s, 'b')), 'd1', 0).ok, false);
  assert.equal(walk(l, ok(take(l, s, 'd1', 0)), 'b').ok, false);
});
test('a door that stays open keeps the way clear after its tiles are taken', () => {
  const l = level('behind');
  let s = newState(l);
  for (const i of [0, 1, 2]) s = ok(pickUp(l, s, 'a', i));
  for (const [i, t] of ['2', '×', '6'].entries()) s = ok(place(l, s, t, 'd1', i));
  for (const i of [0, 1, 2]) s = ok(take(l, s, 'd1', i));
  assert.equal(s.inventory.length, 3);
  assert.ok(walk(l, ok(walk(l, s, 'b')), 'a').ok);
});
test('only one side of a vault can be taken apart', () => {
  const l = level('vault');
  let s = newState(l);
  assert.equal(take(l, s, 'v1', 0).ok, false);
  for (const i of [0, 1]) s = ok(pickUp(l, s, 'a', i));
  s = ok(place(l, ok(place(l, s, '5', 'v1', 1)), '7', 'v1', 2));
  assert.ok(take(l, s, 'v1', 1).ok);
  s = ok(take(l, s, 'v1', 0));
  assert.equal(take(l, s, 'v1', 1).ok, false);
  s = ok(place(l, s, '12', 'v1', 0));
  assert.ok(take(l, s, 'v1', 1).ok);
});

test('two tiles in one equation can trade places, but not across a vault', () => {
  const l = level('power');
  let s = newState(l);
  for (const i of [0, 1, 2]) s = ok(pickUp(l, s, 'a', i));
  for (const [i, t] of ['2', '^', '3'].entries()) s = ok(place(l, s, t, 'd2', i));
  assert.equal(walk(l, s, 'c').ok, false);
  s = ok(exchange(l, s, 'd2', 0, 2));
  assert.deepEqual([s.slots.d2, s.inventory], [['3', '^', '2'], []]);
  assert.ok(walk(l, s, 'c').ok);
  const v = level('vault');
  let t = newState(v);
  for (const i of [0, 1]) t = ok(pickUp(v, t, 'a', i));
  t = ok(place(v, ok(place(v, t, '5', 'v1', 1)), '7', 'v1', 2));
  assert.equal(exchange(v, t, 'v1', 0, 1).ok, false);
});

/** Every tile move must have a single move that undoes it. Doors opened for good are not undone, but only help. */
function placements(l: Level, s: State): { next: State; back: (n: State) => Outcome }[] {
  const out: { next: State; back: (n: State) => Outcome }[] = [];
  for (const id of [...l.doors.map(d => d.id), ...vaultsOf(l).map(v => v.id)]) s.slots[id]!.forEach((held, i) => {
    if (held) { const o = take(l, s, id, i); if (o.ok) out.push({ next: o.state, back: n => place(l, n, held, id, i) }); }
    else for (const t of new Set(s.inventory)) { const o = place(l, s, t, id, i); if (o.ok) out.push({ next: o.state, back: n => take(l, n, id, i) }); }
  });
  return out;
}
const shape = (s: State) => JSON.stringify([s.at, [...s.inventory].sort(), s.slots, s.freeSide]);
test('every move can be reversed', () => {
  let seed = 7;
  const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  for (const l of all) {
    let s = newState(l);
    for (let k = 0; k < 1500; k++) {
      const rooms = [...reachableRooms(l, s)], was = s.at;
      s = ok(walk(l, s, rooms[rnd(rooms.length)]!));
      assert.ok(walk(l, s, was).ok);
      l.rooms.find(r => r.id === s.at)!.tiles?.forEach((_, i) => { const o = pickUp(l, s, s.at, i); if (o.ok) s = o.state; });
      const m = placements(l, s);
      if (!m.length) continue;
      const { next, back } = m[rnd(m.length)]!;
      assert.equal(shape(ok(back(next))), shape(s), l.id);
      s = next;
    }
  }
});
