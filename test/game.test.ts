import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, hubWithRewards } from '../src/game/levels.ts';
import { solve } from '../src/game/solver.ts';
import { reachableRooms } from '../src/game/access.ts';
import { equationIds, newState, pickUp, place, shift, take, walk, type Outcome, type State } from '../src/game/rules.ts';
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
const grab = (l: Level, s: State, room: string) => {
  s = ok(walk(l, s, room));
  l.rooms.find(r => r.id === room)!.tiles?.forEach((_, i) => { s = ok(pickUp(l, s, room, i)); });
  return s;
};
const fill = (l: Level, s: State, id: string, row: (string | null)[]) => row.reduce((t, x, i) => (x ? ok(place(l, t, x, id, i)) : t), s);
const has = (s: State) => [...s.inventory].sort().join(' ');

test('a door that stays open returns its tiles, and so does a chest, with its contents', () => {
  const l = level('behind');
  let s = fill(l, grab(l, newState(l), 'a'), 'd1', ['2', '×', '6']);
  assert.equal(has(s), '2 6 ×');
  s = fill(l, grab(l, s, 'b'), 'c1', ['2', '+', '6']);
  assert.equal(has(s), '+ 2 3 6 ×');
  assert.equal(place(l, s, '2', 'c1', 0).ok, false);
  assert.ok(walk(l, s, 'a').ok);
});
test('a two-way door can be shut behind the player and opened from inside', () => {
  const l = level('carry');
  let s = fill(l, grab(l, newState(l), 'a'), 'd1', ['6']);
  s = ok(take(l, ok(walk(l, s, 'b')), 'd1', 0));
  assert.deepEqual([...reachableRooms(l, s)], ['b']);
  assert.ok(walk(l, ok(place(l, s, '6', 'd1', 2)), 'a').ok);
});
test('spaces can be left blank', () => {
  const l = level('carry'), s = fill(l, grab(l, newState(l), 'a'), 'd1', [null, '6']);
  assert.ok(walk(l, s, 'b').ok);
});
test('each two-way door changes the puzzle, not just the number of steps to walk through it', () => {
  for (const l of all) for (const d of l.doors.filter(x => x.twoWay)) {
    const plain = solve({ ...l, doors: l.doors.map(x => (x === d ? { ...d, twoWay: false, stays: true } : x)) });
    // Shutting and reopening the door costs up to 3 steps by itself.
    assert.ok(solve(l).steps!.length > plain.steps!.length + 3, l.id);
  }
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
  const l = level('euler');
  let s = fill(l, grab(l, newState(l), 'a'), 'd1', ['0', '2']);
  assert.equal(walk(l, s, 'b').ok, false);
  s = ok(shift(l, s, 'd1', 0, 1));
  assert.deepEqual(s.slots.d1, ['2', '0']);
  assert.ok(walk(l, s, 'b').ok);
  const v = level('vault'), t = fill(v, grab(v, newState(v), 'a'), 'v1', [null, '5', '7']);
  assert.equal(shift(v, t, 'v1', 0, 1).ok, false);
});

/** Every tile move must have a single move that undoes it. Things opened for good are not undone, but only help. */
function placements(l: Level, s: State): { next: State; back: (n: State) => Outcome }[] {
  const out: { next: State; back: (n: State) => Outcome }[] = [];
  for (const id of equationIds(l)) s.slots[id]!.forEach((held, i) => {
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
      if (Object.keys(next.opened).length === Object.keys(s.opened).length) assert.equal(shape(ok(back(next))), shape(s), l.id);
      else assert.ok(next.inventory.length > s.inventory.length);
      s = next;
    }
  }
});
