/**
 * Prints what docs/level-design.md asks about: how much choice each level gives, and which memorable equations
 * turn up more than once. It points at levels to look at again. It doesn't decide anything.
 *
 *     npm run review [-- world or level id]
 */
import { isHidden, isSettable, STAR, tileKind, type Tile } from '../src/math/expr.ts';
import { canGoWrong, determined } from '../src/game/determined.ts';
import { answers, solve } from '../src/game/solver.ts';
import { equationOf, newState, settersOf } from '../src/game/rules.ts';
import { mostStars } from '../src/game/stars.ts';
import type { Settings } from '../src/game/equation.ts';
import type { Level } from '../src/game/types.ts';
import { WORLDS } from '../src/worlds/index.ts';

const only = process.argv[2];
const goals = (l: Level) => [...l.doors.filter(d => d.eq), ...l.rooms.flatMap(r => [...(r.lamps ?? []), ...(r.chests ?? [])])];
const inVaults = (l: Level) => l.rooms.flatMap(r => (r.vaults ?? []).flatMap(v => newState(l).slots[v.id]!.flatMap(t => t ?? [])));

/** How many different sets of tiles solve an equation, using anything in the level that isn't made in a forge. */
function ways(l: Level, id: string): number {
  const { eq } = equationOf(l, id), row = newState(l).slots[id]!, open = [...row.keys()].filter(i => !row[i]);
  const tiles = [...l.rooms.flatMap(r => [...(r.tiles ?? []), ...(r.chests ?? []).flatMap(c => c.tiles)]), ...inVaults(l)].filter(t => t !== STAR);
  // A letter the player sets could be any of these: small numbers, and whatever is carved in its setter. That is close enough for counting.
  const values = [...new Set([...Array(17).keys(), ...settersOf(l).flatMap(s => s.eq.split(' ').map(Number).filter(n => n > 16))])];
  const letters = settersOf(l).map(s => s.sets), settings: (Settings | undefined)[] = letters.length ? values.map(v => Object.fromEntries(letters.map(x => [`${x}:?`, `${x}:${v}`]))) : [undefined];
  return new Set(settings.flatMap(set => answers(eq, row, open, tiles, Infinity, set)).map(r => r.map(t => t ?? '').sort().join(' '))).size;
}

for (const w of WORLDS) for (const l of w.floors.flatMap(f => f.levels)) {
  if (only && only !== w.id && only !== l.id) continue;
  const all = goals(l).map(e => [e.id, ways(l, e.id)] as const), steps = Array.from({ length: mostStars(l) }, (_, i) => solve(l, 60_000, i + 1).steps?.length ?? NaN);
  const single = all.filter(([, n]) => n < 2).length, forge = l.rooms.some(r => r.forges);
  const thin = single * 2 >= all.length && steps.at(-1)! <= all.length;
  console.log(`${l.id.padEnd(12)} ${l.title.padEnd(22)} steps ${steps.join(', ').padEnd(12)} ways ${all.map(([id, n]) => `${id} ${n}`).join(', ')}${forge ? ' (not counting the forge)' : ''}${thin ? '   <- few choices and a short plan' : ''}${determined(l) ? '   <- single-answer steps finish it' : canGoWrong(l) ? '' : '   <- its choices make no difference'}`);
}

/** Whether a player is likely to remember an equation: it has more to it than a short sum with a small answer. */
const isMemorable = (eq: string) => {
  const words = eq.split(' ');
  return words.some((t: Tile) => tileKind(t) === 'function' || (isHidden(t) && isSettable(t)) || (t.length > 1 && t.endsWith('(')) || t === '∫' || Number(t) > 20) || words.filter(t => t === '_').length > 4;
};
console.log('\nMemorable equations used more than once:');
for (const w of WORLDS) {
  if (only && only !== w.id) continue;
  const seen = new Map<string, string[]>();
  for (const l of w.floors.flatMap(f => [f.hub, ...f.levels])) for (const { eq } of goals(l)) if (isMemorable(eq)) seen.set(eq, [...(seen.get(eq) ?? []), l.id]);
  for (const [eq, ids] of seen) if (ids.length > 1) console.log(`  ${w.id}: ${eq}   in ${ids.join(', ')}`);
}
