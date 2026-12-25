import { LEVELS, hubWithRewards } from '../src/game/levels.ts';
import { solve } from '../src/game/solver.ts';

for (const l of [...LEVELS, hubWithRewards()]) {
  const r = solve(l);
  console.log(`\n${l.id} ${l.title}: ${r.steps ? `${r.steps.length} steps` : 'NO SOLUTION'} (${r.explored} states)`);
  r.steps?.forEach(s => console.log('   ' + s));
  if (r.finishes.length > 1) console.log('   other last steps: ' + r.finishes.join(' | '));
}
