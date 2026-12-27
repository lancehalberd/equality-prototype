/**
 * The puzzle finder: fills a level template with random tiles, solves each result, and
 * prints the ones with the longest solutions and the fewest shortcuts.
 *
 *     npm run find -- <template> [seconds] [seed]
 *
 * Templates are in scripts/templates.ts.
 */
import { evaluate, STAR, tileKind, type Tile } from '../src/math/expr.ts';
import { asRational, MathError } from '../src/math/value.ts';
import { parseEquation } from '../src/game/equation.ts';
import { analyse } from '../src/game/analyse.ts';
import { solve } from '../src/game/solver.ts';
import { mostStars } from '../src/game/stars.ts';
import type { Level } from '../src/game/types.ts';
import { TEMPLATES, type Template } from './templates.ts';

const [name = '', seconds = '20', seedText = '1'] = process.argv.slice(2);
const template = TEMPLATES[name];
if (!template) { console.log('Templates: ' + Object.keys(TEMPLATES).join(', ')); process.exit(1); }

let seed = Number(seedText) * 7919 + 13;
const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
const pick = <T>(xs: readonly T[]): T => xs[rnd(xs.length)]!;

/** A random filling of one side that reads as maths, and its value, or null after too many tries. */
function sample(cells: (Tile | null)[], pool: Tile[]): { value: number; whole: boolean } | null {
  for (let tries = 0; tries < 60; tries++) {
    const left = pool.filter(t => t !== STAR), row: Tile[] = [];
    let wants = true, depth = 0, bad = false;
    for (const c of cells) {
      const fits = (t: Tile) => (wants ? t === '(' || t === '√' || tileKind(t) !== 'operator' : t === ')' ? depth > 0 : t !== '(' && t !== '√' && tileKind(t) === 'operator');
      const from = c ? [c] : left.filter(fits);
      if (!from.length || (c && !fits(c))) { bad = true; break; }
      const t = pick(from);
      if (!c) left.splice(left.indexOf(t), 1);
      row.push(t);
      if (t === '(') depth++; else if (t === ')') depth--; else wants = tileKind(t) === 'operator';
    }
    if (bad || wants || depth) continue;
    try {
      const v = evaluate(row), r = asRational(v);
      if (r && v.num !== 0 && v.num >= (template!.least ?? 0) && v.num <= template!.most) return { value: v.num, whole: r.d === 1n };
    } catch (e) { if (!(e instanceof MathError)) throw e; }
  }
  return null;
}
const sideOf = (text: string) => text.trim().split(/\s+/).map(w => (w === '_' ? null : w));

function build(t: Template): Level | null {
  const small = () => String(1 + rnd(t.numbers)), op = () => pick(t.operators);
  const tiles = (xs: Tile[] = []) => xs.map(x => (x === '#' ? small() : x === '~' ? `−${small()}` : x === '%' ? pick(['4', '9', '16', '25', '36']) : x === '?' ? op() : x));
  const l: Level = structuredClone({ ...t.level, intro: '', hint: '', title: '', id: name });
  const pool: Tile[] = [];
  for (const r of l.rooms) {
    r.tiles = tiles(r.tiles); pool.push(...r.tiles);
    for (const c of r.chests ?? []) { c.tiles = tiles(c.tiles); pool.push(...c.tiles); }
  }
  // Vaults: make the held side worth something the other side can reach.
  for (const r of l.rooms) for (const v of r.vaults ?? []) {
    const [held = '', open = ''] = v.eq.split('='), goal = sample(sideOf(open), pool);
    if (!goal?.whole) return null;
    let found: string[] | null = null;
    for (let i = 0; i < 400 && !found; i++) {
      const row = held.trim().split(/\s+/).map(w => w.replace('#', () => String(1 + rnd(t.held))).replace('?', op));
      try { if (evaluate(row.map(w => w.replace(/[[\]]/g, ''))).num === goal.value) found = row; } catch { /* try another */ }
    }
    if (!found) return null;
    v.eq = `${found.join(' ')} =${open}`;
    pool.push(...found.filter(w => w.startsWith('[')).map(w => w.slice(1, -1)));
  }
  // Something a forge could make counts as one of the tiles.
  for (const r of l.rooms) for (const f of r.forges ?? []) { const g = sample(sideOf(f.eq.split('=')[0]!), pool); if (!g?.whole) return null; pool.push(String(g.value)); }
  // Doors and chests: aim for a value that some of the tiles can make.
  for (const e of [...l.doors, ...l.rooms.flatMap(r => [...(r.chests ?? []), ...(r.lamps ?? [])])]) {
    if (!e.eq.includes('@')) continue;
    const pinch = e.eq.includes('<'), side = e.eq.split(/[=<]/)[pinch ? 1 : 0]!;
    let goal = null;
    for (let i = 0; i < 30 && !goal; i++) { const g = sample(sideOf(side), pool); if (g && g.whole !== pinch) goal = g; }
    if (!goal) return null;
    e.eq = pinch ? `${Math.floor(goal.value)} <${side}< ${Math.ceil(goal.value)}` : `${side.trim()} = ${goal.value}`.replace('-', '−');
    parseEquation(e.eq);
  }
  return l;
}

const describe = (l: Level) => [
  ...l.rooms.map(r => `  ${r.id}: ${[...(r.tiles ?? []), ...(r.vaults ?? []).map(v => `{${v.id} ${v.eq}}`), ...(r.lamps ?? []).map(v => `*${v.id} ${v.eq}*`), ...(r.forges ?? []).map(v => `^${v.id}^`), ...(r.chests ?? []).map(c => `<${c.id} ${c.eq} holds ${c.tiles.join(' ')}>`)].join('  ')}`),
  ...l.doors.map(d => `  ${d.id} ${d.a}-${d.b}${d.twoWay ? ' two-way' : ''}${d.stays ? ' stays' : ''}: ${d.eq}`),
];
/** Levels with extra stars: getting out should be easy, and leaving with every star should take a different plan. */
function judgeStars(l: Level) {
  // One tile on its own should never be the answer: that gives the star away.
  const held = l.rooms.flatMap(r => [...(r.tiles ?? []), ...(r.chests ?? []).flatMap(c => c.tiles), ...(r.vaults ?? []).flatMap(v => v.eq.match(/\[−?\d+\]/g) ?? []).map(x => x.slice(1, -1))]);
  if ([...l.doors, ...l.rooms.flatMap(r => [...(r.lamps ?? []), ...(r.chests ?? [])])].some(e => held.includes(e.eq.split(' = ')[1] ?? ''))) return;
  const most = mostStars(l), limit = template!.limit ?? 3000, all = solve(l, limit, most);
  if (!all.steps || all.steps.length > (template!.longest ?? Infinity)) return;
  solvable++;
  // Everything that isn't a star should be needed for them.
  const used = all.steps.join(' ');
  if (l.rooms.some(r => [...(r.vaults ?? []), ...(r.forges ?? []), ...(r.chests ?? [])].some(e => !new RegExp(`\\b${e.id}[LR]?\\b`).test(used)))) return;
  if (all.steps.length < (best[7]?.score ?? 0) - 3) return;
  const steps = Array.from({ length: most }, (_, i) => solve(l, limit, i + 1).steps!.length), one = solve(l, limit, 1);
  // Good ways out that turn out to be wrong for the stars.
  const wrong = one.finishes.filter(f => !all.steps!.includes(f)).length;
  const score = steps.at(-1)! + (steps.at(-1)! - steps[0]!) * 0.5 + Math.min(3, wrong) * 0.7 - Math.min(6, all.ends - 1) * 0.6;
  const text = [`score ${score.toFixed(1)}: steps for each number of stars ${steps.join(', ')}; ${all.ends} ways to end with all, ${wrong} tempting ways out`, ...describe(l), `  ${all.steps.join('; ')}`].join('\n');
  if (seen.has(text)) return;
  seen.add(text); best.push({ score, text });
  best.sort((x, y) => y.score - x.score); best.length = Math.min(best.length, 8);
}

const until = Date.now() + Number(seconds) * 1000, best: { score: number; text: string }[] = [], seen = new Set<string>();
let tried = 0, solvable = 0;
while (Date.now() < until) {
  const l = build(template);
  if (!l) continue;
  tried++;
  if (mostStars(l) > 1) { judgeStars(l); continue; }
  const quick = analyse(l, { limit: template.limit ?? 3000, deep: false });
  if (!quick.steps) continue;
  solvable++;
  // A two-way door has to change the puzzle, not just add the steps of shutting and opening it.
  if (l.doors.some(d => d.twoWay && (solve({ ...l, doors: l.doors.map(x => (x === d ? { ...d, twoWay: false, stays: true } : x)) }, 3000).steps?.length ?? 0) + 3 >= quick.steps!.length)) continue;
  if (quick.unused.length > (template.idle ?? 0) || quick.steps.length < (best[7]?.score ?? 0) - 2) continue;
  const a = analyse(l, { limit: template.limit ?? 3000 }), score = a.steps!.length - a.spare.length * 0.7 + Math.log10(a.explored) - (a.finishes - 1) * 0.3;
  const text = [
    `score ${score.toFixed(1)}: ${a.steps!.length} steps, ${a.explored} states, ${a.finishes} ways to finish, spare: ${a.spare.join(' ') || 'none'}`,
    ...describe(l),
    `  ${a.steps!.join('; ')}`,
  ].join('\n');
  if (seen.has(text)) continue;
  seen.add(text); best.push({ score, text });
  best.sort((x, y) => y.score - x.score); best.length = Math.min(best.length, 8);
}
console.log(`${tried} tried, ${solvable} solvable\n\n${best.slice(0, 4).map(b => b.text).join('\n\n')}`);
