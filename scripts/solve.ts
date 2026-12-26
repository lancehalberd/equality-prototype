/** Prints a shortest solution and some quality measures. npm run solve [-- world or level id] */
import { WORLDS, hubWithRewards } from '../src/worlds/index.ts';
import { analyse } from '../src/game/analyse.ts';
import { solve } from '../src/game/solver.ts';
import { mostStars } from '../src/game/stars.ts';

const only = process.argv[2];
const show = (steps: string[] | null) => (steps ? `${steps.length} steps` : 'NO SOLUTION');
for (const w of WORLDS) for (const l of w.floors.flatMap(f => [...f.levels, hubWithRewards(f)])) {
  if (only && only !== w.id && only !== l.id) continue;
  const r = analyse(l, { limit: 60_000 });
  console.log(`\n${l.id} ${l.title}: ${show(r.steps)} (${r.explored} states, ${r.finishes} ways to finish)`);
  r.steps?.forEach(s => console.log('   ' + s));
  if (r.unused.length) console.log('   not needed: ' + r.unused.join(' '));
  if (r.spare.length) console.log('   spare tiles: ' + r.spare.join(' '));
  for (let n = 2; n <= mostStars(l); n++) {
    const s = solve(l, 60_000, n);
    console.log(`   with ${n} stars: ${show(s.steps)}, ${s.ends} ways to end`);
    if (n === mostStars(l)) s.steps?.forEach(x => console.log('      ' + x));
  }
  for (const d of l.doors) if (d.twoWay) {
    const plain = solve({ ...l, doors: l.doors.map(x => (x === d ? { ...d, twoWay: false, stays: true } : x)) });
    console.log(`   two-way door ${d.id}: would be ${show(plain.steps)} if it stayed open`);
  }
}
