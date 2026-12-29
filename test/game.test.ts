import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS, hubWithRewards } from '../src/worlds/index.ts';
import { check, parseEquation } from '../src/game/equation.ts';
import { canGoWrong, determined } from '../src/game/determined.ts';
import { solve } from '../src/game/solver.ts';
import { reachableRooms } from '../src/game/access.ts';
import { equationIds, newState, openStarChest, place, settersOf, shift, take, walk, type Outcome, type State } from '../src/game/rules.ts';
import { arrivals } from '../src/game/arrivals.ts';
import { hasRiddles, hasVariables, mostStars, starsNow } from '../src/game/stars.ts';
import { levelById } from '../src/worlds/index.ts';
import { slotSize, spotsIn, upright } from '../src/game/layout.ts';
import { evaluate, tileFor, tileValue } from '../src/math/expr.ts';
import { equal } from '../src/math/value.ts';
import type { Floor, Level } from '../src/game/types.ts';
import { FIXTURES } from './fixtures.ts';

const FLOORS = WORLDS.flatMap(w => w.floors), LEVELS = FLOORS.flatMap(f => f.levels), all = [...LEVELS, ...FLOORS.map(hubWithRewards)];
const ok = (o: Outcome): State => { assert.ok(o.ok, o.ok ? '' : o.why); return o.state; };
const level = (id: string) => [...LEVELS, ...FIXTURES].find(l => l.id === id)!;

for (const l of all) test(`${l.id} can be solved`, () => assert.ok(solve(l).steps));

test('taking a tile from a door closes it, and one-sided doors only work from their side', () => {
  const l = level('borrowed');
  let s = newState(l);
  s = ok(place(l, ok(place(l, s, '7', 'd1', 0)), '×', 'd1', 1));
  assert.equal(take(l, ok(walk(l, s, 'b')), 'd1', 0).ok, false);
  assert.equal(walk(l, ok(take(l, s, 'd1', 0)), 'b').ok, false);
});
const enter = (l: Level, s: State, room: string) => ok(walk(l, s, room));
const fill = (l: Level, s: State, id: string, row: (string | null)[]) => row.reduce((t, x, i) => (x ? ok(place(l, t, x, id, i)) : t), s);
const has = (s: State) => [...s.inventory].sort().join(' ');

test('a door that stays open returns its tiles, and so does a chest, with its contents', () => {
  const l = level('behind');
  let s = fill(l, newState(l), 'd1', ['2', '×', '6']);
  assert.equal(has(s), '+ 2 6 ×'); // with the + from the room behind it
  s = fill(l, enter(l, s, 'b'), 'c1', ['2', '+', '6']);
  assert.equal(has(s), '+ 2 3 6 ×');
  assert.equal(place(l, s, '2', 'c1', 0).ok, false);
  assert.ok(walk(l, s, 'a').ok);
});
test('a two-way door can be shut behind the player and opened from inside', () => {
  const l = level('carry');
  let s = fill(l, newState(l), 'd1', ['6']);
  s = ok(take(l, ok(walk(l, s, 'b')), 'd1', 0));
  assert.deepEqual([...reachableRooms(l, s)], ['b']);
  assert.ok(walk(l, ok(place(l, s, '6', 'd1', 2)), 'a').ok);
});
test('spaces can be left blank', () => {
  const l = level('carry'), s = fill(l, newState(l), 'd1', [null, '6']);
  assert.ok(walk(l, s, 'b').ok);
});
test('each two-way door changes the puzzle, not just the number of steps to walk through it', () => {
  for (const l of all) for (const d of l.doors.filter(x => x.twoWay)) {
    const all = l.rooms.some(r => r.lamps) ? mostStars(l) : 0;
    const plain = solve({ ...l, doors: l.doors.map(x => (x === d ? { ...d, twoWay: false, stays: true } : x)) }, 200_000, all);
    // Shutting and reopening the door costs up to 3 steps by itself.
    assert.ok(solve(l, 200_000, all).steps!.length > plain.steps!.length + 3, l.id);
  }
});
test('only one side of a vault can be taken apart', () => {
  const l = level('vault');
  let s = newState(l);
  assert.equal(take(l, s, 'v1', 0).ok, false);
  s = ok(place(l, ok(place(l, s, '5', 'v1', 1)), '7', 'v1', 2));
  assert.ok(take(l, s, 'v1', 1).ok);
  s = ok(take(l, s, 'v1', 0));
  assert.equal(take(l, s, 'v1', 1).ok, false);
  s = ok(place(l, s, '12', 'v1', 0));
  assert.ok(take(l, s, 'v1', 1).ok);
});

test('two tiles in one equation can trade places, but not across a vault', () => {
  const l = level('euler');
  let s = fill(l, newState(l), 'd1', ['0', '2']);
  assert.equal(walk(l, s, 'b').ok, false);
  s = ok(shift(l, s, 'd1', 0, 1));
  assert.deepEqual(s.slots.d1, ['2', '0']);
  assert.ok(walk(l, s, 'b').ok);
  const v = level('vault'), t = fill(v, newState(v), 'v1', [null, '5', '7']);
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
    for (let k = 0; k < 700; k++) {
      const rooms = [...reachableRooms(l, s)], was = s.at;
      s = ok(walk(l, s, rooms[rnd(rooms.length)]!));
      assert.ok(walk(l, s, was).ok);
      const m = placements(l, s);
      if (!m.length) continue;
      const { next, back } = m[rnd(m.length)]!;
      if (Object.keys(next.opened).length === Object.keys(s.opened).length && next.picked.length === s.picked.length) assert.equal(shape(ok(back(next))), shape(s), l.id);
      else assert.ok(next.inventory.length >= s.inventory.length);
      s = next;
    }
  }
});

test('ids are unique across worlds', () => {
  const ids = FLOORS.flatMap(f => [f.hub, ...f.levels].map(l => l.id));
  assert.equal(new Set(ids).size, ids.length);
});
test('a pinch needs both sides', () => {
  const eq = parseEquation('3 < _ _ _ < 4'), ok = (...t: string[]) => check(eq, t).solved;
  assert.deepEqual([ok('7', '÷', '2'), ok('9', '÷', '3'), ok('8', '÷', '2'), ok('9', '÷', '2'), ok('2', '÷', '7')], [true, false, false, false, false]);
});

test('riddles only ever give stars, and the way out of their levels is an easy one', () => {
  const riddles = LEVELS.filter(hasRiddles);
  assert.ok(riddles.length >= 4);
  for (const l of riddles) {
    for (const c of l.rooms.flatMap(r => r.chests ?? [])) if (c.riddle) assert.deepEqual(c.tiles, ['★'], l.id);
    const out = l.doors.find(d => l.rooms.some(r => r.goal && (r.id === d.a || r.id === d.b)))!;
    // Its tiles can only be needed elsewhere if there are lamps to light.
    assert.ok((out.stays || l.rooms.some(r => r.lamps)) && out.eq.includes(':') && (out.a === l.start || out.b === l.start), l.id);
    // Easier than any chest: every picture on it has its value carved beside it, with nothing to work out.
    const given = l.rooms.find(r => r.id === l.start)!.clues!.map(c => c.split(' = ')[0]!);
    for (const t of out.eq.split(' ')) if (t.includes(':')) assert.ok(given.includes(t), `${l.id}: ${t}`);
  }
  // No plain arithmetic either: every equation shows a picture, or can't be solved without a picture tile.
  for (const l of riddles) {
    const plain = l.rooms.flatMap(r => r.tiles ?? []).filter(t => !t.includes(':'));
    for (const { id, eq } of [...l.doors, ...l.rooms.flatMap(r => [...(r.chests ?? []), ...(r.lamps ?? [])])]) {
      if (eq.includes(':')) continue;
      const parsed = parseEquation(eq);
      const solvable = (row: (string | null)[], left: string[]): boolean => row.length === parsed.slotSides.length ? check(parsed, row).solved
        : solvable([...row, null], left) || left.some((t, i) => solvable([...row, t], left.filter((_, j) => j !== i)));
      assert.ok(!solvable([], plain), `${l.id} ${id}`);
    }
  }
  // Pictures stay out of every other level, so nobody has to solve one.
  for (const l of all) if (!hasRiddles(l)) assert.ok(!JSON.stringify([l.rooms, l.doors.map(d => d.eq)]).match(/[a-z\d]{2}:/), l.id);
});
test('everything carved on a wall is true', () => {
  for (const l of all) for (const r of l.rooms) for (const text of r.clues ?? []) assert.ok(check(parseEquation(text), []).solved, `${l.id}: ${text}`);
});
const TOWER = WORLDS.find(w => w.id === 'tower')!;
/** Floors that keep to the rules for towers. Trials don't have to: they are for trying things out. */
const TOWER_FLOORS = WORLDS.flatMap(w => w.floors.map((f, i) => ({ f, name: `${w.id} floor ${i + 1}`, gentle: w.id === 'tower' && !i }))).filter(x => !x.f.trial);
const STARRY = FLOORS;
test('every star can be taken out of a level at once, and each extra one is extra work', () => {
  for (const l of STARRY.flatMap(f => f.levels)) {
    const steps = Array.from({ length: mostStars(l) }, (_, i) => solve(l, 200_000, i + 1).steps?.length ?? NaN);
    assert.ok(steps.length >= 2 && steps.every((n, i) => i === 0 || n > steps[i - 1]!), `${l.id}: ${steps}`);
    // Getting back out of an inner room, giving a letter a value, or paying into a vault and emptying it, can take one step more.
    assert.ok(steps[0]! <= (l.rooms.length > 2 || settersOf(l).length || l.rooms.some(r => r.vaults) ? 3 : 2), `${l.id} should be easy to finish with one star`);
  }
});
/** What each level is about: tiles, or a mechanic. A level that isn't here has its subject carved on its doors, or has no single one. */
const THEMES: Record<string, string[]> = {
  't1-chest': ['chests'], 't2-lamp': ['×'], 't2-brackets': ['(', ')'], 't2-borrow': ['vaults'], 't2-refill': ['vaults'], 't2-vaults': ['vaults'],
  't3-between': ['÷'], 't3-squeeze': ['÷'], 't3-shut': ['÷', '−'], 't3-forge': ['forges'], 't3-spend': ['forges'], 't3-fires': ['forges'],
  'a1-power': ['^'], 'a1-odd': ['^'], 'a1-root': ['√'], 'a1-cellar': ['√', '√2'], 'a1-zero': ['0'], 'a1-carry': ['^'],
  'at-one': ['x:4'], 'c3-own': ['e'], 'c3-ln': ['e'],
};
test('leaving a level takes the thing the level is about', () => {
  for (const [id, theme] of Object.entries(THEMES)) {
    const l = levelById(id)!;
    const keep = (tiles?: string[]) => tiles?.filter(t => !theme.includes(t));
    const without: Level = { ...l, rooms: l.rooms.map(r => ({
      ...r, tiles: keep(r.tiles),
      chests: theme.includes('chests') ? undefined : r.chests?.map(c => ({ ...c, tiles: keep(c.tiles)! })),
      // A vault holding the subject counts as part of it.
      vaults: theme.includes('vaults') ? undefined : r.vaults?.filter(v => !theme.some(t => v.eq.includes(`[${t}]`))),
      forges: theme.includes('forges') ? undefined : r.forges,
    })) };
    const found = solve(without, 200_000, 1);
    assert.ok(found.explored < 200_000, `${id}: search stopped early`);
    assert.equal(found.steps, null, `${id} can be left without ${theme.join(' ')}: ${found.steps?.join('; ')}`);
  }
});
test('a door is gold when nothing else could want its tiles', () => {
  // Chests hand tiles back. Only lamps, vaults and other plain doors compete for them.
  for (const l of STARRY.flatMap(f => f.levels)) {
    const plain = l.doors.filter(d => !d.stays).length, holders = l.rooms.flatMap(r => [...(r.lamps ?? []), ...(r.vaults ?? []), ...(r.forges ?? [])]).length;
    assert.ok(!plain || plain + holders > 1, l.id);
  }
});
for (const { hub } of STARRY) test(`${hub.id}: at every point there are at least a quarter more stars in reach than the chests cost`, () => {
  const n = hub.rooms.length;
  for (let set = 1; set < 1 << n; set++) {
    const rooms = hub.rooms.filter((_, i) => set >> i & 1), ids = new Set(rooms.map(r => r.id));
    const near = new Set(ids.has(hub.start) ? [hub.start] : []);
    for (const _ of rooms) for (const d of hub.doors) if (ids.has(d.a) && ids.has(d.b) && (near.has(d.a) || near.has(d.b))) near.add(d.a).add(d.b);
    if (near.size !== ids.size) continue;
    const stars = rooms.flatMap(r => r.portals ?? []).filter(p => !hasRiddles(levelById(p))).reduce((a, p) => a + mostStars(levelById(p)), 0); // riddles are optional
    const cost = rooms.flatMap(r => r.starChests ?? []).reduce((a, c) => a + c.stars, 0);
    assert.ok(stars >= cost * 1.25, `${[...ids]}: ${stars} stars, cost ${cost}`);
  }
});
/** A floor's hub with the stars its levels give lying in their rooms, apart from the ones left out. */
const hubWithStars = ({ hub }: Floor, without: string[]): Level => ({
  ...hub,
  rooms: hub.rooms.map(r => ({ ...r, tiles: [...(r.tiles ?? []), ...(r.portals ?? []).filter(p => !without.includes(p)).flatMap(p => Array<string>(mostStars(levelById(p))).fill('★'))] })),
});
for (const { f, name, gentle } of TOWER_FLOORS) test(`${name} can be finished without its riddle and any ${gentle ? 'one level' : 'two levels'}, but not without stars`, () => {
  const riddles = f.levels.filter(hasRiddles).map(l => l.id), rest = f.levels.map(l => l.id).filter(id => !riddles.includes(id));
  assert.equal(riddles.length, 1);
  for (const a of rest) for (const b of gentle ? [a] : rest.slice(rest.indexOf(a))) assert.ok(solve(hubWithStars(f, [...riddles, a, b])).steps, `stuck without ${a} and ${b}`);
  assert.equal(solve(hubWithStars(f, f.levels.map(l => l.id))).steps, null);
});
test('each riddle in a tower has a bonus room to itself, behind the longest equation or a door for stars', () => {
  for (const { f } of TOWER_FLOORS) {
    const room = f.hub.rooms.find(r => r.bonus)!, door = f.hub.doors.find(d => d.b === room.id)!, riddles = f.levels.filter(hasRiddles).map(l => l.id);
    assert.deepEqual(room.portals, riddles);
    assert.ok(door.a === f.hub.start && door.stays);
    const all = hubWithStars(f, riddles), into = { ...all, rooms: all.rooms.map(r => ({ ...r, goal: r === all.rooms.find(x => x.id === room.id) })) };
    const steps = solve(into).steps, won = f.levels.filter(l => !hasRiddles(l)).reduce((n, l) => n + mostStars(l), 0);
    assert.ok(steps, f.hub.id);
    if (door.stars) assert.ok(door.stars > won / 2 && door.stars < won);
    else assert.ok(parseEquation(door.eq).slotSides.length > Math.max(...f.hub.doors.filter(d => d !== door).map(d => parseEquation(d.eq).slotSides.length)));
  }
});
test('a door for stars counts the ones already spent, and uses none up', () => {
  const l = TOWER.floors[1]!.hub, stars = (n: number) => newState(l, Array<string>(n).fill('★')), spent = ok(openStarChest(l, stars(7), 'k1'));
  assert.ok(!('h3' in spent.opened) && walk(l, stars(8), 'riddle').ok);
  const s = ok(walk(l, { ...spent, inventory: [...spent.inventory, '★'] }, l.start)), t = ok(place(l, ok(walk(l, s, l.start)), '2', 'h1', 0));
  assert.ok(walk(l, t, 'riddle').ok);
  assert.equal(has(t).split('★').length - 1, 6);
});
test('levels above the first floor are more than a lesson: three stars, or as many steps', () => {
  for (const { f, name } of TOWER_FLOORS) if (!/^tower|1$/.test(name)) for (const l of f.levels) assert.ok(mostStars(l) > 2 || solve(l, 200_000, mostStars(l)).steps!.length > 2, l.id);
});
test('riddles in towers have several ways out, but only one that leaves both lamps lit, using every tile', () => {
  for (const l of TOWER_FLOORS.flatMap(x => x.f.levels).filter(hasRiddles)) {
    const ends = [1, 2, 3].map(n => solve(l, 200_000, n).ends), s = solve(l, 200_000, 3).steps!;
    assert.ok(ends[0]! >= 3 && ends[2] === 1, `${l.id}: ${ends}`);
    // A gold door gives its tiles back.
    const gold = l.doors.filter(d => d.stays).map(d => d.id);
    assert.equal(s.filter(x => !gold.some(id => x.startsWith(`fill ${id}:`))).flatMap(x => /: (.*) from/.exec(x)![1]!.split(' ')).filter(t => t !== '_').length, l.rooms[0]!.tiles!.length, l.id);
  }
});
test('the tower adds operators floor by floor, with at most one star chest in a level', () => {
  TOWER.floors.forEach((f, i) => {
    const text = JSON.stringify([f.hub, ...f.levels].map(l => [l.doors.map(d => d.eq), l.rooms.map(r => [r.tiles, r.vaults, r.chests, r.lamps, r.clues, r.starChests])]));
    if (i < 1) assert.ok(!/[×()]/.test(text));
    if (i < 2) assert.ok(!/[÷<>]/.test(text) && !f.levels.some(l => l.rooms.some(r => r.forges)));
    for (const l of f.levels) assert.ok(l.rooms.flatMap(r => r.chests ?? []).filter(c => c.tiles.includes('★')).length <= 1, l.id);
  });
});
test('a letter hides its value, can be negative, and is won by showing what it is worth', () => {
  assert.equal(evaluate(['x:−3', '^', '2']).num, 9);
  assert.equal(evaluate(['5', '−', 'x:−3']).num, 8);
  const l = level('at-two');
  assert.ok(!hasRiddles(l));
  let s = fill(l, newState(l), 'c1', ['2', '−', '3']);
  assert.ok(!('c1' in s.opened));
  s = ok(place(l, s, '5', 'c1', 2));
  assert.ok('c1' in s.opened && s.inventory.includes('x:−3'));
  assert.equal(place(level('s-forge'), newState(level('s-forge'), ['x:4']), 'x:4', 'f1', 0).ok, false);
});
test('a letter is worth the same all over its level', () => {
  for (const l of all) {
    const worth = new Map<string, string>();
    for (const [, letter, value] of JSON.stringify([l.rooms, l.doors]).matchAll(/(?<![a-z\d])([a-z]):([−\d]+)/g)) {
      assert.equal(worth.get(letter!) ?? value, value, l.id);
      worth.set(letter!, value!);
    }
  }
});
test('a lamp counts only while its equation is true, and stars never go in equations', () => {
  const l = level('t2-lamp');
  let s = fill(l, newState(l), 'l1', ['2', '+', '6']);
  assert.equal(starsNow(l, s), 2);
  assert.equal(starsNow(l, ok(take(l, s, 'l1', 0))), 1);
  assert.equal(place(l, { ...s, inventory: ['★'] }, '★', 'd1', 0).ok, false);
});
test('a forge makes one tile, and holds what made it until an equal one comes back', () => {
  const l = level('s-forge');
  let s = fill(l, newState(l), 'f1', ['4', '×']);
  assert.equal(s.slots.f1![3], null);
  s = ok(place(l, s, '6', 'f1', 2));
  assert.equal(s.slots.f1![3], '24');
  assert.equal(place(l, s, '2', 'f1', 3).ok, false);
  assert.equal(ok(take(l, s, 'f1', 0)).slots.f1![3], null);
  s = ok(take(l, s, 'f1', 3));
  assert.equal(has(s), '+ 2 24');
  for (const o of [take(l, s, 'f1', 0), shift(l, s, 'f1', 0, 2), place(l, s, '2', 'f1', 0), place(l, s, '2', 'f1', 3)]) assert.equal(o.ok, false);
  s = ok(place(l, s, '24', 'f1', 3));
  assert.ok(take(l, s, 'f1', 0).ok);
  // It takes more than a number, and pictures would give themselves away.
  assert.equal(fill(l, newState(l), 'f1', ['4']).slots.f1![3], null);
  assert.equal(place(l, newState(l, ['dog:4']), 'dog:4', 'f1', 0).ok, false);
});
test('a forge can make any value, exactly', () => {
  for (const [text, tile] of [['3 − 5', '−2'], ['1 ÷ 3', '1/3'], ['√ 8', '√8'], ['√ 9', '3'], ['π × 1', 'π'], ['−2 ^ 2', '4'], ['4 − 4', '0'], ['5/3 × 3', '5']] as const) assert.equal(tileFor(evaluate(text.split(' '))), tile);
  for (const text of ['π × 2', '√ 2 + 1', '2 ^ π', '2 ^ 1/3', '1 ÷ π', '3 − e', '9 ^ 9 ^ 2', '−5/3 ^ 3', '√ 1/2']) {
    const v = evaluate(text.split(' ')), t = tileFor(v);
    assert.ok(!/\s/.test(t) && equal(tileValue(t), v) && tileFor(tileValue(t)) === t, `${text}: ${t}`);
  }
});
test('no level needs a forge to make anything but a whole number or a simple function', () => {
  for (const l of all.filter(x => x.rooms.some(r => r.forges))) for (let n = 1; n <= mostStars(l); n++)
    assert.equal(solve(l, 200_000, n, true).steps?.length, solve(l, 200_000, n).steps!.length, l.id);
});
test('nothing in a room overlaps or reaches outside it', () => {
  for (const l of [...all, ...all.map(upright)]) for (const r of l.rooms) {
    const spots = [...spotsIn(r, slotSize(l.rooms))];
    for (const [id, a] of spots) {
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= r.w && a.y + a.h <= r.h, `${l.id}: ${id} reaches out of ${r.id}`);
      for (const [other, b] of spots) if (id !== other) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${l.id}: ${id} ${other}`);
    }
  }
});
test('a star chest uses up its stars and gives its tiles once', () => {
  const l = TOWER.floors[0]!.hub, s = { ...newState(l, ['★', '★', '★']), inventory: ['★', '★', '★'] };
  const t = ok(openStarChest(l, s, 'k1'));
  assert.equal(has(t), '3 ★');
  assert.equal(openStarChest(l, t, 'k1').ok, false);
  assert.equal(openStarChest(l, t, 'k2').ok, false);
  assert.deepEqual(arrivals(l, s, t), [{ tile: '3', from: { chest: 'k1', index: 0 }, earned: true }]);
});
test('on an upright screen, levels are one column with the finish on top', () => {
  for (const l of LEVELS.map(upright)) {
    assert.equal(new Set(l.rooms.map(r => r.x)).size, 1, l.id);
    assert.equal(l.rooms.find(r => r.goal)!.y, 0, l.id);
    assert.ok(l.rooms.every(r => r.w <= 540), `${l.id} is ${l.rooms[0]!.w} wide`);
  }
});
test('rooms in every level are clear of each other', () => {
  for (const l of [...all, ...all.map(upright)]) for (const a of l.rooms) for (const b of l.rooms) if (a !== b)
    assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${l.id}: ${a.id} ${b.id}`);
});

test('arrivals account for every tile gained, and say where it came from', () => {
  // A long random walk through each level: tiles gained must match the inventory after every move.
  let seed = 7;
  const pick = <T>(list: T[]): T => list[(seed = (seed * 48271) % 2147483647) % list.length]!;
  let earned = 0;
  for (const level of LEVELS) {
    let s = newState(level);
    for (let i = 0; i < 12000; i++) {
      const room = pick(level.rooms), eq = pick(equationIds(level)), row = s.slots[eq]!, slot = pick([...row.keys()]);
      if (slot === undefined) continue; // a door with letters in place of every number has no spaces
      const o = pick([
        () => walk(level, s, room.id), () => take(level, s, eq, slot),
        () => (s.inventory.length ? place(level, s, pick(s.inventory), eq, slot) : walk(level, s, room.id)),
      ])();
      if (!o.ok) continue;
      const got = arrivals(level, s, o.state), count = (list: string[], t: string) => list.filter(x => x === t).length;
      for (const t of new Set([...s.inventory, ...o.state.inventory])) {
        const gain = count(o.state.inventory, t) - count(s.inventory, t), flying = got.filter(a => a.tile === t).length;
        // A tile just placed can be handed straight back, so one more may arrive than the total rose by.
        assert.ok(flying === Math.max(0, gain) || (got.some(a => a.earned) && flying === gain + 1), `${level.id}: ${t}`);
      }
      earned += got.filter(a => a.earned).length;
      s = o.state;
    }
  }
  assert.ok(earned > 20, `only ${earned} tiles were earned`);
});

test('levels with a variable have no decimals, and the others keep them', () => {
  const ids = WORLDS.flatMap(w => w.floors.flatMap(f => [f.hub, ...f.levels])).filter(hasVariables).map(l => l.id);
  assert.deepEqual(ids, ['a3-hub', 'at-one', 'at-two', 'a3-set', 'a3-back', 'a3-chain', 'a3-swap', 'a3-finale', 'c1-hub', 'c1-slopes', 'c1-constant', 'c1-range', 'c1-within',
    'c2-hub', 'c2-waves', 'c2-half', 'c2-trip', 'c2-build', 'c2-area', 'c2-turn', 'c2-finale', 'c3-hub', 'c3-own', 'c3-ln', 'c3-tune', 'c3-flat', 'c3-mix', 'c3-finale']);
});

test('every floor and level of a tower needs a decision that can go wrong', () => {
  // Riddles don't have to: the work there is reading the pictures.
  for (const { f } of TOWER_FLOORS) for (const l of [hubWithRewards(f), ...f.levels.filter(x => !hasRiddles(x))]) {
    assert.equal(determined(l), null, `${l.id} can be finished with every star by single-answer steps alone`);
    assert.ok(canGoWrong(l), `${l.id} has choices, but none of them matter`);
  }
  // One that doesn't pass.
  assert.deepEqual(determined(level('s-between')), ['l1: 9 ÷ 4', 'd1: 8 − 6', 'l2: 7 ÷ 8']);
  assert.equal(canGoWrong(level('s-between')), false);
});
