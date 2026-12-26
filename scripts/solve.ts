/** Prints a shortest solution and some quality measures. npm run solve [-- world or level id] */
import { WORLDS, hubWithRewards } from '../src/worlds/index.ts';
import { analyse } from '../src/game/analyse.ts';
import { solve } from '../src/game/solver.ts';

const only = process.argv[2];
const show = (steps: string[] | null) => (steps ? `${steps.length} steps` : 'NO SOLUTION');
for (const w of WORLDS) for (const l of [...w.levels, hubWithRewards(w)]) {
  if (only && only !== w.id && only !== l.id) continue;
  const r = analyse(l, { limit: 60_000 });
  console.log(`\n${l.id} ${l.title}: ${show(r.steps)} (${r.explored} states, ${r.finishes} ways to finish)`);
  r.steps?.forEach(s => console.log('   ' + s));
  if (r.unused.length) console.log('   not needed: ' + r.unused.join(' '));
  if (r.spare.length) console.log('   spare tiles: ' + r.spare.join(' '));
  for (const d of l.doors) if (d.twoWay) {
    const plain = solve({ ...l, doors: l.doors.map(x => (x === d ? { ...d, twoWay: false, stays: true } : x)) });
    console.log(`   two-way door ${d.id}: would be ${show(plain.steps)} if it stayed open`);
  }
}
