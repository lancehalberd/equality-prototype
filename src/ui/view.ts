/** Turns a level and its state into HTML. Reads the rules, never changes them. */
import { ENTRIES, isHidden, isSettable, STAR, tileFor, tileKind, tileValue, written, type Tile } from '../math/expr.ts';
import type { Chest, Door, Level, Room, StarChest } from '../game/types.ts';
import { pictureHtml, pictureName } from './pictures.ts';
import { givesStars, hasRiddles, mostStars, starsNow } from '../game/stars.ts';
import { format, formatDecimal } from '../math/value.ts';
import { doorSize, floorSpot, slotSize, spotsIn, stacks } from '../game/layout.ts';
import { type Cell, check, isTall, type Equation, type Result, type Side, type SideResult } from '../game/equation.ts';
import { equationOf, isOpen, isOutput, lockedReason, owed, result, settings, settles, starsWon, type State } from '../game/rules.ts';
import { reachableRooms, whereToStand } from '../game/access.ts';
import { floorName, floorOf, isHub, levelById, nextFloor, worldOf } from '../worlds/index.ts';
import { trophyHtml } from './trophies.ts';

export type Selection = { tile: Tile } | { eq: string; slot: number } | null;

const esc = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const STAR_PATH = 'M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500 1.300-7.100L1.800 9.200l7.100-.9z';
/** A row of stars, the first `got` of them filled in. */
export const starRow = (got: number, of: number) =>
  `<span class="stars">${Array.from({ length: of }, (_, i) => `<svg class="${i < got ? 'got' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`).join('')}</span>`;
/** What a forged tile says, kept short. The exact value is in the tile itself and in its label. */
function short(t: Tile): string {
  if (tileKind(t) === 'function') return written(t);
  const text = t[0] === '#' ? format(tileValue(t)).replaceAll(' ', '') : t;
  if (tileKind(t) === 'letter') return t[0]!;
  if (text.length <= 6) return text;
  return `${t[0] === '#' ? '≈' : ''}${tileValue(t).num.toPrecision(3).replace('e+', 'e').replaceAll('-', '−')}`;
}
/** A fraction is stacked, so that it reads as one number and not as a division. */
function fraction(t: Tile): string {
  const [, minus, n, d] = /^(−?)(\d+)\/(\d+)$/.exec(t)!, size = Math.max(n!.length, d!.length);
  return `${minus}<span class="frac ${size > 2 ? 'fine' : ''}"><b>${n}</b><b>${d}</b></span>`;
}
const isFraction = (t: Tile) => tileKind(t) === 'number' && t.includes('/');
/** A tile's text size depends on how much there is to fit on it. */
const fit = (t: Tile) => { const k = tileKind(t); return k === 'picture' || k === 'star' || isFraction(t) ? '' : `len${Math.min(6, short(t).length)}`; };
export const face = (t: Tile) => (tileKind(t) === 'picture' ? pictureHtml(t) : tileKind(t) === 'letter' ? `<i>${t[0]}</i>` : t === '<' || t === '>' ? esc(t) : t === '×' ? '<span class="by"><span>×</span></span>' : isFraction(t) ? fraction(t) : t === 'e' ? '<i>e</i>' : t === STAR ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}"/></svg>` : short(t));
const NAMES: Record<string, string> = { '★': 'star', '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by', '^': 'to the power of', '√': 'square root', '(': 'open bracket', ')': 'close bracket', '!': 'factorial', 'π': 'pi' };
const spoken = (t: Tile) => written(t).replaceAll('²', ' squared').replaceAll('³', ' cubed').replaceAll('−', 'minus ');
export const say = (t: Tile) => tileKind(t) === 'picture' ? pictureName(t) : tileKind(t) === 'letter' ? `the letter ${t[0]}` : tileKind(t) === 'function' ? spoken(t) : NAMES[t] ?? (/^√\d/.test(t) ? `root ${t.slice(1)}` : t[0] === '#' ? format(tileValue(t)) : t.replace('−', 'minus ').replace('/', ' over '));

export const tileHtml = (t: Tile, data: string, label: string, cls = '', extra = '') =>
  `<button type="button" class="tile ${tileKind(t)} ${fit(t)} ${cls}" ${data} data-tile="${t}" aria-label="${label}">${face(t)}${extra}</button>`;

const SWAP = '<svg class="swap" viewBox="0 0 20 20"><path d="M4 7h11l-3-3M16 13H5l3 3" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/** A see-through copy of a held tile, shown in the space that a click would put it in. */
export const previewHtml = (t: Tile, swap: boolean) =>
  `<span class="tile ${tileKind(t)} ${fit(t)} preview" aria-hidden="true">${face(t)}</span>${swap ? SWAP : ''}`;

const PADLOCK = '<svg class="pad" viewBox="0 0 20 24" aria-hidden="true"><path d="M5 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="#fff" stroke-width="3"/><rect x="1" y="10" width="18" height="13" rx="3" fill="#ffc933"/><path d="M10 14v5" stroke="#1a2a78" stroke-width="3" stroke-linecap="round"/></svg>';
const STAIRS = '<svg viewBox="0 0 64 62" aria-hidden="true"><path d="M4 60V32a28 28 0 0 1 56 0v28z" fill="#fffdf6"/><path d="M11 60V33a21 21 0 0 1 42 0v27z" fill="#7fd0ea"/><circle cx="38" cy="28" r="9" fill="#ffc933"/><path d="M11 47q12-11 23-3t19-3v19H11z" fill="#0b6b56"/><path d="M26 60q3-10 9-14l4 1q-4 6-1 13z" fill="#ffe9b8"/></svg>';
const steps = (way: string) => `<svg viewBox="0 0 64 62" aria-hidden="true"><path d="M4 60V32a28 28 0 0 1 56 0v28z" fill="#fffdf6"/><path d="M11 60V33a21 21 0 0 1 42 0v27z" fill="#1a2a78"/><path d="${way}" fill="#ffc933"/></svg>`;
const STEPS = steps('M11 60v-7h11v-8h10v-8h10v-8h11v31z'), STEPS_DOWN = steps('M53 60v-7H42v-8H32v-8H22v-8H11v31z');
export const PLAYER = '<svg viewBox="0 0 46 62" aria-hidden="true"><ellipse cx="23" cy="56" rx="17" ry="5" fill="#0b154866"/><path d="M8 54q0-26 15-26t15 26q-15 5-30 0z" fill="#0b6b56"/><path d="M23 28q15 0 15 26-6 2-11 2.400 4-16-4-28.400z" fill="#084f40"/><path d="M16 41h14M16 47h14" stroke="#ffc933" stroke-width="3.500" stroke-linecap="round"/><circle cx="23" cy="20" r="12" fill="#ffd9b8"/><path d="M10 19Q9 5 23 5t13 14q-6-6-13-5.500T10 19z" fill="#43163f"/><circle cx="19" cy="21" r="1.800" fill="#1a2a78"/><circle cx="28" cy="21" r="1.800" fill="#1a2a78"/><path d="M20 26q3.500 2.500 7 0" fill="none" stroke="#1a2a78" stroke-width="1.600" stroke-linecap="round"/></svg>';

function arch(id: string, done: boolean, got: number): string {
  const l = levelById(id), n = floorOf(id).levels.indexOf(l) + 1;
  if (givesStars(l)) {
    const of = mostStars(l), w = 17, all = got >= of;
    return `<button type="button" class="arch" data-portal="${id}" aria-label="${hasRiddles(l) ? 'Bonus riddle' : `Level ${n}`}, ${esc(l.title)}. ${got} of ${of} stars">
<svg viewBox="0 0 92 96"><path d="M4 94V46a42 42 0 0 1 84 0v48z" fill="${all ? '#5fd0ae' : '#fffdf6'}"/><path d="M13 94V47a33 33 0 0 1 66 0v47z" fill="#1a2a78"/><path d="M13 94l14-14h38l14 14z" fill="#4a62c9"/>
<text x="46" y="45" text-anchor="middle" font-family="Literata,serif" font-weight="700" font-size="24" fill="#fff">${hasRiddles(l) ? '?' : n}</text>
${Array.from({ length: of }, (_, i) => `<path transform="translate(${46 - of * w / 2 + i * w} 54) scale(.7)" d="${STAR_PATH}" fill="${i < got ? '#ffc933' : 'none'}" stroke="${i < got ? '#ffc933' : '#9db0f5'}" stroke-width="2"/>`).join('')}</svg>
<span class="t">${esc(l.title)}${all ? '\u00a0✓' : ''}</span></button>`;
  }
  const r = l.reward!;
  const shown = done || !l.surprise;
  const kind = tileKind(r), fill = !shown ? '#7f92e6' : kind === 'operator' ? '#ffc933' : kind === 'constant' ? '#cf2440' : '#fffdf6';
  const ink = shown && kind === 'constant' ? '#fff' : '#1a2a78';
  return `<button type="button" class="arch" data-portal="${id}" aria-label="Level ${n}, ${esc(l.title)}. ${done ? 'Finished. Won' : 'Wins'} ${shown ? say(r) : 'a surprise tile'}">
<svg viewBox="0 0 92 96"><path d="M4 94V46a42 42 0 0 1 84 0v48z" fill="${done ? '#5fd0ae' : '#fffdf6'}"/><path d="M13 94V47a33 33 0 0 1 66 0v47z" fill="#1a2a78"/><path d="M13 94l14-14h38l14 14z" fill="#4a62c9"/>
<text x="46" y="38" text-anchor="middle" font-family="Literata,serif" font-weight="700" font-size="20" fill="#fff">${n}</text>
<rect x="27" y="45" width="38" height="36" rx="6" fill="${fill}"${done ? ' opacity=".45"' : ''}/><text x="46" y="71" text-anchor="middle" font-family="Literata,serif" font-weight="700" font-size="22" fill="${ink}">${shown ? r : '?'}</text></svg>
<span class="t">${esc(l.title)}${done ? '\u00a0✓' : ''}</span></button>`;
}

interface Ctx { level: Level; s: State; sel: Selection; done: string[]; stars: Record<string, number>; decimals: boolean }

/** Figures with their lengths left to fill in. What the player is asked for is the part in gold: the area, or the longest side. */
const FIGURES: Record<string, { say: string; draw: string }> = {
  'rect(': { say: 'area of a rectangle, from its height and width', draw: '<svg viewBox="0 0 54 42" aria-hidden="true"><rect class="gold" x="3" y="3" width="48" height="36"/></svg>' },
  'tri(': { say: 'area of a right triangle, from its height and base', draw: '<svg viewBox="0 0 54 42" aria-hidden="true"><path class="gold" d="M51 3V39H3z"/><path class="thin" d="M43 39v-8h8"/></svg>' },
  'hyp(': { say: 'longest side of a right triangle, from the other two', draw: '<svg viewBox="0 0 54 42" aria-hidden="true"><path class="edge" d="M51 3V39H3"/><path class="thin" d="M43 39v-8h8"/><path class="long" d="M3 39L51 3"/></svg>' },
  'disc(': { say: 'area of a circle, from its radius', draw: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="gold" cx="24" cy="24" r="21"/><path class="radius" d="M24 24H45"/><circle cx="24" cy="24" r="3.500" fill="#1a2a78"/></svg>' },
};

/** Puts the cells of a side together, with limits beside their ∫ and the entries of a determinant in a square. */
function framed(list: Cell[], html: string[]): string {
  let out = '', open = 0;
  for (let i = 0; i < list.length; i++) {
    const x = list[i]!, sign = 'fixed' in x ? x.fixed : '';
    // The upper limit is written after the lower one, and drawn above it.
    if (sign === '∫') { out += `<span class="integral" role="img" aria-label="integral, from the lower number to the upper one"></span><span class="limits">${html[i + 2]}${html[i + 1]}</span>`; i += 2; }
    else if (sign === 'det(') { out += `<span class="det" role="group" aria-label="determinant">${html.slice(i + 1, i + 5).join('')}</span>`; i += 5; }
    else if (sign in FIGURES) { const n = ENTRIES[sign]!, { say, draw } = FIGURES[sign]!; out += `<span class="fig ${n > 1 ? '' : 'line'}" role="group" aria-label="${say}">${draw}${html.slice(i + 1, i + 1 + n).reverse().join('')}</span>`; i += n + 1; }
    else if (sign === 'd/dx(' && ++open) out += '<span class="fix ddx" role="img" aria-label="derivative of"><b>d</b><b>d<i>x</i></b></span><span class="fix paren">(</span>';
    else if ((sign === 'sin(' || sign === 'cos(') && ++open) out += `<span class="fix trig">${sign.slice(0, 3)}</span><span class="fix paren">(</span>`;
    else if (sign === ')' && open) { open--; out += '<span class="fix paren">)</span>'; }
    else if (sign === 'dx') out += '<span class="fix dx">d<i>x</i></span>';
    else out += html[i];
  }
  return out;
}

/** Marks a letter in red while it has no value. */
const unset = (c: Pick<Ctx, 'level' | 's'>, t: Tile) => (isSettable(t) && !settings(c.level, c.s)[t] ? 'unset' : '');
function cells(c: Ctx, id: string, list: Cell[]): string {
  const near = whereToStand(c.level, c.s, id), used = c.s.opened[id];
  return framed(list, list.map(x => {
    if ('fixed' in x) return `<span class="fix ${tileKind(x.fixed) === 'picture' ? 'art' : ''} ${unset(c, x.fixed)}">${face(x.fixed)}</span>`;
    // Something opened for good shows how it was solved, each tile carved where it was.
    if (used) {
      const u = used[x.slot];
      if (!u) return '<span class="fix kept"></span>';
      return `<span class="fix kept ${fit(u)} ${tileKind(u) === 'picture' ? 'art' : tileKind(u) === 'function' ? 'function' : ''}">${u[0] === '−' && u.length > 1 ? `(${face(u)})` : face(u)}</span>`;
    }
    const t = c.s.slots[id]![x.slot], data = `data-eq="${id}" data-slot="${x.slot}"`;
    if (t) return tileHtml(t, data, `${say(t)}, placed. Take back`, unset(c, t));
    if (isOutput(c.level, id, x.slot)) {
      const due = owed(c.level, c.s, id);
      if (!due) return '<span class="slot" role="img" aria-label="What the forge makes appears here"></span>';
      const t = tileFor(due), can = c.sel && 'tile' in c.sel && settles(c.sel.tile, due);
      return `<button type="button" class="slot owed ${can ? 'can' : ''}" ${data} aria-label="Waiting for ${say(t)} to come back"><span class="tile ${tileKind(t)} ${fit(t)}">${face(t)}</span></button>`;
    }
    const free = near && !lockedReason(c.level, { ...c.s, at: near }, id, x.slot);
    const aim = c.sel && 'eq' in c.sel && c.sel.eq === id && c.sel.slot === x.slot;
    return `<button type="button" class="slot ${aim ? 'aim' : free && c.sel && 'tile' in c.sel && c.sel.tile !== STAR ? 'can' : ''}" ${data} aria-label="Empty space ${x.slot + 1}"></button>`;
  }));
}

/** A chest that asks for a letter's value and holds the letter proves the player knows it, so there is nothing left to keep quiet about. */
const isKnown = (c: Ctx, letter: Tile) => c.level.rooms.some(r => r.chests?.some(b => b.id in c.s.opened && b.tiles.includes(letter)));
/** Pictures, riddles and letters still to be worked out have no values shown. */
const isSecret = (c: Ctx, id: string) => usesPictures(c, id) || tokens(c, id).some(t => isHidden(t) && !isSettable(t) && !isKnown(c, t));
/** Everything in an equation, carved or placed. */
const tokens = (c: Ctx, id: string): Tile[] => [...equationOf(c.level, id).eq.cells.map(x => ('fixed' in x ? x.fixed : null)), ...(c.s.opened[id] ?? c.s.slots[id]!)].filter(t => t !== null);
/** Riddles don't even say that an answer is wrong. */
const usesPictures = (c: Ctx, id: string) =>
  c.level.rooms.some(r => r.chests?.some(b => b.id === id && b.riddle)) ||
  tokens(c, id).some(t => tileKind(t) === 'picture');
/** Working out a side that has a variable in it is the puzzle, so what it comes to is never said. */
const usesVariables = (c: Ctx, id: string) => tokens(c, id).some(t => tileKind(t) === 'letter' || tileKind(t) === 'function');
const sideText = (r?: SideResult) => r?.text ?? '';
const SIGN = { '=': ['=', 'is not'], '<': ['&lt;', 'is not less than'], '>': ['&gt;', 'is not more than'] } as const;
/** What is wrong with an equation whose spaces are all in use. */
function note(c: Ctx, id: string): string {
  if (usesPictures(c, id)) return '';
  const { eq } = equationOf(c.level, id), r = result(c.level, c.s, id);
  const all = eq.sides.map(w => r.of[w]!);
  if (r.solved || all.some(x => !x.full)) return '';
  const i = r.wrong!, a = all[i]!, b = all[i + 1]!;
  const vague = eq.relations[i] === '=' ? 'The two sides are not equal' : 'This isn’t true yet';
  // Even "that has no real value" would say something about a letter still to be worked out.
  if (isSecret(c, id)) return vague;
  return a.error ?? b.error ?? (usesVariables(c, id) ? vague : `${sideText(a)} ${SIGN[eq.relations[i]!][1]} ${sideText(b)}`);
}

/** Whether an equation is drawn in rows: on doors between rooms side by side, and where a room is too narrow for it. */
function stacked(level: Level, id: string): boolean {
  const d = level.doors.find(x => x.id === id);
  if (d) return !doorSpot(level, d).vertical;
  const r = level.rooms.find(x => [...(x.vaults ?? []), ...(x.chests ?? []), ...(x.lamps ?? []), ...(x.forges ?? []), ...(x.setters ?? [])].some(e => e.id === id))!;
  const e = [...(r.vaults ?? []), ...(r.chests ?? []), ...(r.lamps ?? []), ...(r.forges ?? []), ...(r.setters ?? [])].find(x => x.id === id)!;
  return stacks(r, e.eq, slotSize(level.rooms));
}

/** The current value of a side as a decimal, or a dash when it has none yet. */
const decimal = (x?: SideResult) => `<span class="dec">${x?.value ? formatDecimal(x.value) : '–'}</span>`;
function sidesHtml(c: Ctx, id: string, wrap = (_: Side, html: string) => `<div class="row">${html}</div>`): string {
  const { eq } = equationOf(c.level, id), r = check(eq, c.s.opened[id] ?? c.s.slots[id]!, settings(c.level, c.s)), secret = isSecret(c, id);
  const halves = eq.sides.map((w, i) => `${i ? `<span class="fix sign">${SIGN[eq.relations[i - 1]!][0]}</span>` : ''}
<div class="half">${wrap(w, cells(c, id, eq.cells.filter(x => x.side === w)))}${c.decimals ? (secret ? '<span class="dec">?</span>' : decimal(r.of[w])) : ''}</div>`);
  const tall = eq.sides.map(w => (isTall(eq, w) ? 'tall' : ''));
  return stacked(c.level, id) ? `<div class="stack">${halves.map((h, i) => `<div class="row both ${tall[i]}">${h}</div>`).join('')}</div>` : `<div class="row both ${tall.find(Boolean) ?? ''}">${halves.join('')}</div>`;
}
/** The line under an equation. The decimal values take its place when they are switched on. */
const noteHtml = (c: Ctx, text: string) => (c.decimals ? '' : `<div class="note">${esc(text).replaceAll('×', face('×'))}</div>`);
function chest(c: Ctx, b: Chest): string {
  const open = b.id in c.s.opened;
  const inside = open ? `<span class="empty" data-emptied="${b.id}">Empty</span>` : b.hidden ? '<span class="fix">?</span>' : b.tiles.map(t => `<span class="tile ${tileKind(t)}">${face(t)}</span>`).join('');
  const label = open ? 'Open chest, empty' : b.hidden ? 'Chest, contents unknown' : `Chest holding ${b.tiles.map(say).join(', ')}`;
  return `<div class="chest ${open ? 'open' : ''} ${b.riddle ? 'riddle' : ''}" data-id="${b.id}" role="group" aria-label="${label}"><div class="lid">${inside}</div>${open ? '' : '<span class="clasp"></span>'}
<div class="body">${sidesHtml(c, b.id)}${noteHtml(c, open ? 'Opened' : b.riddle ? 'Riddle' : note(c, b.id))}</div></div>`;
}

function vault(c: Ctx, id: string): string {
  const r = result(c.level, c.s, id), free = c.s.freeSide[id];
  const wrap = (w: Side, html: string) => `<div class="side ${free && free !== w ? 'locked' : ''}">${free && free !== w ? PADLOCK : ''}${html}</div>`;
  const text = r.solved ? 'Equal: take from either side' : isSecret(c, id) || usesVariables(c, id) ? note(c, id) || 'Make both sides equal' : note(c, id) || `Make the ${free === 'L' ? 'left' : 'right'} side equal ${sideText(r.of[free === 'L' ? 'R' : 'L'])} to unlock the other`;
  return `<div class="vault" data-id="${id}">${sidesHtml(c, id, wrap)}${noteHtml(c, text)}</div>`;
}

function forge(c: Ctx, id: string): string {
  const due = owed(c.level, c.s, id), left = result(c.level, c.s, id).of.L!;
  const wrap = (w: Side, html: string) => `<div class="side ${w === 'R' ? 'out' : due ? 'locked' : ''}">${w === 'L' && due ? PADLOCK : ''}${html}</div>`;
  const text = due ? `Bring back ${format(due)}` : left.full && left.error ? left.error : 'Forge';
  return `<div class="forge ${due ? 'owing' : ''}" data-id="${id}" role="group" aria-label="Forge">${sidesHtml(c, id, wrap)}${noteHtml(c, text)}</div>`;
}

function setter(c: Ctx, id: string, letter: string): string {
  const is = !!settings(c.level, c.s)[`${letter}:?`], full = c.s.slots[id]!.every(Boolean);
  return `<div class="setter ${is ? 'set' : ''}" data-id="${id}" role="group" aria-label="Sets ${letter} everywhere. ${is ? 'It has a value' : 'It has no value yet'}">
${sidesHtml(c, id)}${noteHtml(c, is ? `Sets ${letter}` : full ? `${letter} needs exactly one value` : `${letter} isn’t set`)}</div>`;
}

function lamp(c: Ctx, id: string): string {
  const r = result(c.level, c.s, id), lit = r.solved;
  return `<div class="lamp ${lit ? 'lit' : ''}" data-id="${id}" role="group" aria-label="Lamp, ${lit ? 'lit' : 'not lit'}">${starRow(lit ? 1 : 0, 1)}
<div class="body">${sidesHtml(c, id)}${noteHtml(c, lit ? 'Lit while this is true' : note(c, id))}</div></div>`;
}

function starChest(c: Ctx, b: StarChest): string {
  if (b.id in c.s.opened) return `<div class="starchest open" role="group" aria-label="Open star chest, empty"><div class="lid"><span class="empty" data-emptied="${b.id}">Empty</span></div><div class="price">Opened</div></div>`;
  const have = c.s.inventory.filter(t => t === STAR).length, enough = have >= b.stars;
  const inside = b.hidden ? '<span class="fix">?</span>' : b.tiles.map(t => `<span class="tile ${tileKind(t)}">${face(t)}</span>`).join('');
  return `<button type="button" class="starchest ${enough ? 'enough' : ''}" data-star="${b.id}" aria-label="Star chest holding ${b.hidden ? 'a surprise' : b.tiles.map(say).join(', ')}. Opens for ${b.stars} stars, you have ${have}">
<span class="lid">${inside}</span><span class="price">${starRow(Math.min(have, b.stars), b.stars)}</span></button>`;
}

interface Spot { x: number; y: number; vertical: boolean; way: [number, number, number, number] }
/** Where a door sits: the middle of the gap between its two rooms. */
export function doorSpot(level: Level, d: Door): Spot {
  const a = level.rooms.find(r => r.id === d.a)!, b = level.rooms.find(r => r.id === d.b)!;
  const x0 = Math.max(a.x, b.x), x1 = Math.min(a.x + a.w, b.x + b.w), y0 = Math.max(a.y, b.y), y1 = Math.min(a.y + a.h, b.y + b.h);
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2, vertical = x1 > x0;
  return { x, y, vertical, way: vertical ? [x - 40, y1, 80, y0 - y1] : [x1, y - 34, x0 - x1, 68] };
}

function door(c: Ctx, d: Door): string {
  const p = doorSpot(c.level, d), open = isOpen(c.level, c.s, d.id);
  const way = `<div class="way ${open ? 'open' : ''}" style="left:${p.way[0]}px;top:${p.way[1]}px;width:${p.way[2]}px;height:${p.way[3]}px"></div>`;
  const seen = [d.a, d.b].some(id => c.s.seen.includes(id) || c.level.rooms.find(r => r.id === id)!.glass);
  if (!seen) return `${way}<div class="plaque unseen" style="left:${p.x}px;top:${p.y}px">?</div>`;
  if (d.stars) {
    const won = Math.min(starsWon(c.level, c.s), d.stars);
    return `${way}<button type="button" class="plaque stays starry ${open ? 'open' : ''}" data-id="${d.id}" data-stars style="left:${p.x}px;top:${p.y}px;width:${doorSize(d, slotSize(c.level.rooms), !p.vertical)[0]}px" aria-label="Door that opens at ${d.stars} stars, ${open ? 'open' : `${won} won so far`}">
<span class="row">${starRow(open ? 1 : 0, 1)}<span class="fix">${d.stars}</span></span><span class="note">${open ? 'Open for good' : `${won} of ${d.stars} won`}</span></button>`;
  }
  const a = c.level.rooms.find(r => r.id === d.a)!, b = c.level.rooms.find(r => r.id === d.b)!;
  const first = p.vertical ? a.y < b.y : a.x < b.x, [lo, hi] = p.vertical ? ['n', 's'] : ['w', 'e'];
  const arrows = [first ? lo : hi, ...(d.twoWay ? [first ? hi : lo] : [])];
  // A door carried over from an older save is open, but how it was solved isn't known.
  const unknown = !!c.s.opened[d.id]?.every(t => !t);
  const wrong = note(c, d.id);
  return `${way}<div class="plaque ${open ? 'open' : ''} ${d.stays ? 'stays' : ''}" data-id="${d.id}" style="left:${p.x}px;top:${p.y}px;width:${doorSize(d, slotSize(c.level.rooms), !p.vertical)[0]}px">${arrows.map(k => `<span class="arrow ${k}"></span>`).join('')}
${unknown ? '' : sidesHtml(c, d.id)}${noteHtml(unknown ? { ...c, decimals: false } : c, open ? (d.stays ? 'Open for good' : 'Open') : wrong || (d.eq.split(' ').some(t => tileKind(t) === 'picture') ? 'Riddle' : d.stays ? 'Solve once' : 'Closed'))}</div>`;
}

const clue = (text: string) => `<div class="row">${text.split(' ').map(w => `<span class="fix ${tileKind(w) === 'picture' ? 'art' : ''}"${tileKind(w) === 'picture' ? ` role="img" aria-label="${say(w)}"` : ''}>${face(w)}</span>`).join('')}</div>`;
function room(c: Ctx, r: Room, near: Set<string>): string {
  const pos = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
  const seen = c.s.seen.includes(r.id);
  if (!seen && !r.glass && !r.goal) return `<div class="room dark" style="${pos}" aria-label="A room you haven’t seen">?</div>`;
  const cls = r.id === c.s.at ? 'here' : near.has(r.id) ? 'near' : 'far';
  const spots = spotsIn(r, slotSize(c.level.rooms));
  const at = (id: string, html: string) => { const p = spots.get(id)!; return `<div class="spot" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">${html}</div>`; };
  const each = <T,>(list: T[] | undefined, id: (x: T) => string, html: (x: T) => string) => (list ?? []).map(x => at(id(x), html(x))).join('');
  // Tiles still on the floor belong to a room that can be seen into but isn't open yet.
  const tiles = (r.tiles ?? []).map((t, i) => {
    if (c.s.picked.includes(`${r.id}:${i}`)) return '';
    const p = floorSpot(r, i);
    return `<span class="tile ${tileKind(t)} ${fit(t)} lying" style="left:${p.x - r.x}px;top:${p.y - r.y}px" role="img" aria-label="${say(t)}, on the floor">${face(t)}</span>`;
  }).join('');
  return `<div class="room ${cls} ${r.bonus ? 'bonus' : ''}" data-room="${r.id}" style="${pos}">${r.name ? `<span class="name">${esc(r.name)}</span>` : ''}${tiles}
${r.clues ? at('clues', `<div class="clues" role="group" aria-label="Carved on the wall">${r.clues.map(clue).join('')}</div>`) : ''}
${each(r.chests, b => b.id, b => chest(c, b))}${each(r.vaults, v => v.id, v => vault(c, v.id))}${each(r.lamps, v => v.id, v => lamp(c, v.id))}${each(r.forges, v => v.id, v => forge(c, v.id))}${each(r.setters, v => v.id, v => setter(c, v.id, v.sets))}
${each(r.portals, p => p, p => arch(p, c.done.includes(p), c.stars[p] ?? 0))}${each(r.starChests, b => b.id, b => starChest(c, b))}
${r.goal ? at('goal', goal(c, r.id)) : ''}</div>`;
}
/** What waits in the last room: the end of a level, the stairs to the next floor, or the world's trophy. */
function goal(c: Ctx, room: string): string {
  const button = (inside: string, label = '') => `<button type="button" class="goal" data-room="${room}"${label && ` aria-label="${label}"`}>${inside}</button>`;
  if (!isHub(c.level)) return button(`${STAIRS}${givesStars(c.level) ? starRow(starsNow(c.level, c.s), mostStars(c.level)) : ''}Finish`);
  if (nextFloor(c.level.id, 1)) return button(`${STEPS}Stairs up`);
  const w = worldOf(c.level.id), won = c.done.includes(c.level.id);
  if (!w.trophy) return button(`${STAIRS}More to come`);
  return button(`${trophyHtml(w, won ? 'taken' : 'prize')}${won ? 'Trophy won' : 'Trophy'}`, won ? `${w.trophy}, won. See it again` : `${w.trophy}. Click to win it`);
}

/** The doorway back to the hub, or from a hub to the floor below, on the outside wall of the start room, level with where the player stands. */
export function porchSpot(level: Level): { x: number; y: number; w: number; h: number } | null {
  if (isHub(level) && !nextFloor(level.id, -1)) return null;
  const r = level.rooms.find(x => x.id === level.start)!, w = 72, h = 92;
  return { x: level.entrance === 'right' ? r.x + r.w : r.x - w, y: r.y + r.h - h, w, h };
}
function porch(level: Level): string {
  const p = porchSpot(level);
  if (!p) return '';
  if (isHub(level)) return `<button type="button" class="porch" data-down aria-label="Stairs down to ${floorName(nextFloor(level.id, -1)!)}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">${STEPS_DOWN}Down</button>`;
  return `<button type="button" class="porch" data-leave aria-label="Leave, back to the house" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">
<svg viewBox="0 0 60 64" aria-hidden="true"><path d="M2 64V30a28 28 0 0 1 56 0v34z" fill="#fffdf6"/><path d="M9 64V31a21 21 0 0 1 42 0v33z" fill="#43163f"/><path d="M17 38L30 26l13 12v17H17z" fill="#ffc933"/><path d="M12 40l18-17 18 17" fill="none" stroke="#fffdf6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="43" width="8" height="12" fill="#43163f"/></svg>Leave</button>`;
}

export function mapHtml(c: Ctx): string {
  const near = reachableRooms(c.level, c.s);
  return porch(c.level) + c.level.rooms.map(r => room(c, r, near)).join('') + c.level.doors.map(d => door(c, d)).join('');
}

const order = (t: Tile) => ({ star: -1, number: 0, constant: 1, letter: 1.4, picture: 1.5, function: 1.7, operator: 2 })[tileKind(t)] * 1e6 + (tileKind(t) === 'number' ? tileValue(t).num : t.charCodeAt(0));
export function trayHtml(level: Level, s: State, sel: Selection): string {
  const kinds = [...new Set(s.inventory)].sort((a, b) => order(a) - order(b));
  if (!kinds.length) return '<span class="unseen-text">You have no tiles.</span>';
  return kinds.map(t => {
    const n = s.inventory.filter(x => x === t).length;
    return tileHtml(t, `data-inv data-count="${n}"`, `${say(t)}${n > 1 ? `, you have ${n}` : ''}`, sel && 'tile' in sel && sel.tile === t ? 'sel' : unset({ level, s }, t), n > 1 ? `<span class="count">${n}</span>` : '');
  }).join('');
}
