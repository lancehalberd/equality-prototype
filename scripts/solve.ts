import { LEVELS, hubWithRewards } from '../src/game/levels.ts';
import { solve } from '../src/game/solver.ts';

const show = (steps: string[] | null) => (steps ? `${steps.length} steps` : 'NO SOLUTION');
for (const l of [...LEVELS, hubWithRewards()]) {
  const r = solve(l);
  console.log(`\n${l.id} ${l.title}: ${show(r.steps)} (${r.explored} states)`);
  r.steps?.forEach(s => console.log('   ' + s));
  if (r.finishes.length > 1) console.log('   other last steps: ' + r.finishes.join(' | '));
  for (const d of l.doors) if (d.twoWay) {
    const plain = solve({ ...l, doors: l.doors.map(x => (x === d ? { ...d, twoWay: false, stays: true } : x)) });
    console.log(`   two-way door ${d.id}: would be ${show(plain.steps)} if it stayed open`);
  }
}
