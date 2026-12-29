/** Input, animation and moving between levels. */
import { STAR, type Tile } from '../math/expr.ts';
import { format } from '../math/value.ts';
import type { Floor, Level, World } from '../game/types.ts';
import { trophyHtml } from './trophies.ts';
import { exists, floorName, floorOf, isHub, levelById, levelsOf, nextFloor, WORLDS, worldOf } from '../worlds/index.ts';
import { givesStars, hasRiddles, hasVariables, isLit, mostStars, starsNow } from '../game/stars.ts';
import { isDone, lampsOf, lockedReason, isOpen, newState, openStarChest, owed, isOutput, place, result, settle, settles, shift, starsWon, take, walk, equationOf, type Outcome, type State } from '../game/rules.ts';
import { route, standingRooms, whereToStand } from '../game/access.ts';
import { doorSpot, mapHtml, PLAYER, porchSpot, previewHtml, say, starRow, tileHtml, trayHtml, type Selection } from './view.ts';
import { arrivals, type Source } from '../game/arrivals.ts';
import { makeFlights, middle, type Flight, type Point } from './fly.ts';
import { floorSpot, slotSize, upright } from '../game/layout.ts';
import { load, store } from './save.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const view = $('view'), board = $('board'), map = $('map'), tray = $('tray'), player = $('player'), dialog = $<HTMLDialogElement>('dialog');
player.innerHTML = PLAYER;
const flights = makeFlights(tray, map);

const save = load();
let level: Level = WORLDS[0]!.floors[0]!.hub, state: State = newState(level), history: State[] = [], sel: Selection = null;
/** Close up or the whole map, once the player has chosen. Until then, close up only where the whole map is too small to play on. */
let closeUp: boolean | null = null, zoomedIn = false, scale = 1;

/* ---------- drawing ---------- */

/** A map that is taller than it is wide gets the layout that is too. */
const UPRIGHT = matchMedia('(orientation:portrait)');
const laidOut = (l: Level) => (UPRIGHT.matches ? upright(l) : l);
UPRIGHT.addEventListener('change', () => { flights.clear(); level = laidOut(levelById(level.id)); draw($('status').textContent ?? '', telling); fit(); stand(); centre(); });

const PAD = 46, PHONE = matchMedia('(max-width:640px),(max-height:500px)');
function fit() {
  const porch = porchSpot(level), boxes = porch ? [...level.rooms, porch] : level.rooms;
  const left = Math.min(...boxes.map(b => b.x)) - (porch ? 16 : PAD), right = Math.max(...boxes.map(b => b.x + b.w)) + (PHONE.matches ? 16 : PAD);
  const w = right - left, h = Math.max(...level.rooms.map(r => r.y + r.h)) + PAD * 2;
  const st = getComputedStyle(view), pad = parseFloat(st.paddingLeft) * 2;
  const whole = Math.min((view.clientWidth - pad) / w, (view.clientHeight - pad) / h, 1.3);
  // On a phone, close up fills the width, so that the map only scrolls up and down. Where that is
  // still too small to play on, or no closer, it is halfway to full size.
  const phone = PHONE.matches, across = Math.min(1, (view.clientWidth - pad) / w), near = closeUp ?? (phone && (whole < 0.54 || (whole < 0.6 && across > whole * 1.08)));
  const k = !near ? whole : !phone ? Math.max(1, whole) : across > 0.54 && across > whole * 1.08 ? across : (whole + 1) / 2;
  $('zoom').hidden = whole >= 0.95;
  $('zoom').textContent = near ? (phone ? 'Map' : 'Whole map') : phone ? 'Zoom' : 'Zoom in';
  zoomedIn = near; scale = k;
  board.style.setProperty('--slot', `${slotSize(level.rooms)}px`);
  $('sizer').style.cssText = `width:${w * k}px;height:${h * k}px`;
  board.style.transform = `scale(${k}) translate(${-left}px,${PAD}px)`;
}

/** On phones, the buttons used most sit beside the tiles, within reach of a thumb. */
function arrange() {
  if (PHONE.matches) $('thumbs').append($('undo'), $('hint'));
  else { $('reset').before($('undo')); $('reset').after($('hint')); }
}
arrange();
PHONE.addEventListener('change', arrange);

/** The first floor and any trials are always open, and the others once the floor below is finished. */
const numberOf = (f: Floor) => worldOf(f.hub.id).floors.indexOf(f) + 1;
const isReached = (f: Floor) => { const below = nextFloor(f.hub.id, -1); return !below || f.trial || f === floorOf(level.id) || save.done.includes(below.hub.id); };
/** What the way out of a level leads back to. */
const homeName = () => (worldOf(level.id).floors.length > 1 ? floorName(floorOf(level.id)) : 'the house');
const LOCK = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M5 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="3"/><rect x="1" y="10" width="18" height="13" rx="3" fill="currentColor"/></svg>';
function floorsHtml(): string {
  const { floors } = worldOf(level.id), here = floorOf(level.id);
  return floors.length < 2 ? '' : floors.map((f, i) => `<button type="button" data-floor="${i}" ${f === here ? 'aria-current="true"' : ''} ${isReached(f) ? '' : `disabled aria-label="Floor ${i + 1}, not reached yet"`}>${isReached(f) ? '' : LOCK}${f.trial ? 'Trials' : `<span>Floor </span>${i + 1}`}</button>`).join('');
}
$('floors').onclick = e => {
  const f = worldOf(level.id).floors[Number((e.target as Element).closest<HTMLElement>('button')?.dataset.floor ?? NaN)];
  if (f && f !== floorOf(level.id)) enter(f.hub.id);
};

/** Round, so that it can't be taken for a times tile. A tap anywhere on the text works too. */
const CLOSE = '<button type="button" aria-label="Dismiss"><svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="14"/><path d="M9.500 9.500l9 9m0-9l-9 9"/></svg></button>';
/** Whether the note is shown over the map: only for a hint that was asked for, or the reason a move was refused. */
let telling = false;
/** Redraws everything. The note says what happened, for screen readers and for agents that read the page. */
/** Text about a world, with × the way its tiles show it. */
const inWorld = (text: string) => (worldOf(level.id).dots ? text.replaceAll('×', '·') : text);
function draw(note = '', tell = false) {
  note = inWorld(note);
  const results = () => new Map([...map.querySelectorAll<HTMLElement>('.forge')].map(f => [f.dataset.id, f.querySelector<HTMLElement>('.out .tile[data-eq]')]));
  const made = new Map([...results()].map(([id, t]) => [id, t?.dataset.tile]));
  const openBefore = new Set([...map.querySelectorAll<HTMLElement>('.plaque.open')].map(e => e.dataset.id));
  const drawn = map.dataset.level === level.id;
  // Redrawing replaces every button, so put keyboard focus back on the same one.
  const f = document.activeElement as HTMLElement | null, d = f?.dataset ?? {};
  const again = d.slot ? `[data-eq="${d.eq}"][data-slot="${d.slot}"]`  : 'inv' in d ? `#tray [data-tile="${d.tile}"]` : null;
  map.innerHTML = mapHtml({ level, s: state, sel, done: save.done, stars: save.stars ?? {}, decimals: !!save.decimals && !hasVariables(level) });
  $('decimals').setAttribute('aria-pressed', String(!!save.decimals));
  tray.innerHTML = trayHtml(level, state, sel);
  flights.mark();
  if (again) (document.querySelector<HTMLElement>(again) ?? tray.querySelector<HTMLElement>('.tile'))?.focus({ preventScroll: true });
  map.dataset.level = level.id;
  if (drawn) map.querySelectorAll<HTMLElement>('.plaque.open').forEach(e => openBefore.has(e.dataset.id) || e.classList.add('pop'));
  if (drawn) for (const [id, t] of results()) if (t && t.dataset.tile !== made.get(id)) t.classList.add('struck');
  $('title').textContent = isHub(level) ? worldOf(level.id).name : level.title;
  $('intro').textContent = inWorld(level.intro);
  $('floors').innerHTML = isHub(level) ? floorsHtml() : '';
  $('reset').hidden = isHub(level); $('decimals').hidden = hasVariables(level);
  document.body.dataset.world = worldOf(level.id).id; document.body.classList.toggle('dots', !!worldOf(level.id).dots); document.body.dataset.floor = String(numberOf(floorOf(level.id)));
  $<HTMLButtonElement>('undo').disabled = !history.length;
  $('status').textContent = note;
  telling = tell && !!note;
  $('tip').textContent = telling ? note : history.length || read || introduced() ? '' : inWorld(level.intro);
  if ($('tip').textContent) $('tip').insertAdjacentHTML('beforeend', CLOSE);
  $('tip').classList.toggle('answer', telling);
  preview();
}

/**
 * Scrolls just enough to show the player's room, then the thing they are working on. On a small
 * screen both may not fit. A door that just opened goes in the middle, to show some of the room beyond.
 */
function follow(eq?: string, opened = false) {
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const v = view.getBoundingClientRect(), gap = 10;
  let x = 0, y = 0;
  for (const el of [map.querySelector('.room.here'), eq && map.querySelector(`[data-id="${eq}"]`)]) {
    if (!el) continue;
    const b = el.getBoundingClientRect(), left = b.left - x - gap, right = b.right - x + gap, top = b.top - y - gap, bottom = b.bottom - y + gap;
    if (opened && el !== map.querySelector('.room.here')) { x += (left + right - v.left - v.right) / 2; y += (top + bottom - v.top - v.bottom) / 2; continue; }
    if (left < v.left || right - left > v.width) x += left - v.left; else if (right > v.right) x += right - v.right;
    if (top < v.top || bottom - top > v.height) y += top - v.top; else if (bottom > v.bottom) y += bottom - v.bottom;
  }
  if (x || y) view.scrollBy({ left: x, top: y, behavior: smooth });
}
/** Puts the player's room in the middle of the screen. */
const centre = () => map.querySelector('.room.here')?.scrollIntoView({ block: 'center', inline: 'center' });

const spot = (id: string) => { const r = level.rooms.find(x => x.id === id)!; return { x: r.x + 31, y: r.y + r.h - 18 }; };
function stand() {
  player.getAnimations().forEach(a => a.cancel());
  const p = spot(state.at);
  player.style.left = `${p.x}px`; player.style.top = `${p.y}px`;
}
function animateWalk(path: string[]) {
  const pts = [spot(path[0]!)];
  for (let i = 1; i < path.length; i++) {
    const door = level.doors.find(d => (d.a === path[i - 1] && d.b === path[i]) || (d.b === path[i - 1] && d.a === path[i]))!;
    pts.push(doorSpot(level, door), spot(path[i]!));
  }
  glide(pts);
}
function glide(pts: { x: number; y: number }[]) {
  stand();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  player.animate(pts.map(p => ({ left: `${p.x}px`, top: `${p.y}px` })), { duration: 260 * (pts.length - 1), easing: 'ease-in-out' });
}

/** Whether the player has put away the introduction that floats over the map on phones. */
let read = false;
/** An introduction stays away once it has been put away. A hub's also goes once a level there is finished: the player knows how it works by then. */
const introduced = () => !!save.read?.includes(level.id) || (isHub(level) && floorOf(level.id).levels.some(l => save.done.includes(l.id)));
$('tip').onclick = () => {
  if (!telling && !introduced()) { (save.read ??= []).push(level.id); store(save); }
  read = true; telling = false; $('tip').textContent = '';
};

/* ---------- moves ---------- */

/** Everything about a level that a saved game depends on. */
const shapeOf = (l: Level) => JSON.stringify([l.start, l.rooms.map(r => [r.id, r.tiles, r.vaults, r.chests, ...(r.lamps || r.starChests ? [r.lamps, r.starChests] : []), ...(r.forges ? [r.forges] : []), ...(r.setters ? [r.setters] : [])]), l.doors]);
function keep() { (save.shapes ??= {})[level.id] = shapeOf(level); (save.last ??= {})[worldOf(level.id).id] = level.id; save.where = level.id; save.states[level.id] = state; store(save); }

/** Where a tile dragged by hand was let go. It flies from there, not from where it started. */
let letGo: { tile: Tile; at: Point } | null = null;
/** Finds where new tiles are coming from. Call it before redrawing, while they are still on the map. */
function incoming(after: State, before = state): Flight[] {
  const find = (s: Exclude<Source, { pick: string }>) => 'eq' in s ? map.querySelector(`[data-eq="${s.eq}"][data-slot="${s.slot}"]`)
    : map.querySelectorAll(`[data-id="${s.chest}"] .lid .tile`)[s.index] ?? map.querySelector(`:is([data-id="${s.chest}"],[data-star="${s.chest}"]) .lid`);
  const floor = (key: string): Point => {
    const [id, i] = key.split(':') as [string, string], p = floorSpot(level.rooms.find(r => r.id === id)!, Number(i)), o = board.getBoundingClientRect();
    return { x: o.left + p.x * scale, y: o.top + p.y * scale, size: 42 * scale };
  };
  return arrivals(level, before, after).flatMap(({ tile, from, earned }) => {
    if ('pick' in from) return [{ tile, from: floor(from.pick), earned }];
    if (!earned && letGo?.tile === tile) return [{ tile, from: letGo.at, earned }];
    const el = find(from);
    return el ? [{ tile, from: middle(el), earned, out: earned ? 'eq' in from ? from.eq : from.chest : undefined }] : [];
  });
}

/** Applies a list of rule moves as one step that Undo takes back together. */
function act(moves: ((s: State) => Outcome)[], works?: string): boolean {
  let s = state;
  const path = [s.at];
  for (const m of moves) {
    const o = m(s);
    if (!o.ok) { draw(o.why, true); return false; }
    if (o.state.at !== s.at) path.push(...route(level, s, o.state.at)!.slice(1));
    s = o.state;
  }
  const before = state, won = Object.keys(s.opened).filter(id => !(id in before.opened));
  const shut = level.doors.some(d => isOpen(level, before, d.id) && !isOpen(level, s, d.id));
  const opened = level.doors.some(d => !isOpen(level, before, d.id) && isOpen(level, s, d.id));
  const coming = incoming(s);
  history.push(before); state = s;
  keep();
  const box = level.rooms.flatMap(r => r.chests ?? []).find(b => won.includes(b.id));
  const lit = lampsOf(level).some(x => isLit(level, s, x.id) && !isLit(level, before, x.id));
  const bought = level.rooms.flatMap(r => r.starChests ?? []).find(b => won.includes(b.id));
  const found = s.picked.length > before.picked.length ? ` You collected ${s.inventory.slice(-(s.picked.length - before.picked.length)).join('  ')}.` : '';
  draw((bought ? `You used ${bought.stars} stars and got ${bought.tiles.join('  ')}.` : box?.tiles.includes(STAR) ? 'You found a star, and have your tiles back.' : box ? `The chest opened. You got ${box.tiles.join('  ')} and your tiles back.`
    : won.length ? 'The door is open for good, and you have your tiles back.'
    : lit ? 'The lamp is lit. Keep it that way until you finish to win its star.'
    : shut ? 'The door closed.' : opened ? 'The door opened. Click the next room to walk in.' : '') + found);
  flights.fly(coming);
  if (path.length > 1) animateWalk(path); else stand();
  follow(works, opened);
  if (isDone(level, state) && !isDone(level, before)) finish();
  return true;
}
const go = (room: string) => (s: State) => walk(level, s, room);

function walkTo(room: string) {
  if (room !== state.at) act([go(room)]);
  else if (isDone(level, state)) finish();
}
/** Redraws with a new selection, keeping whatever the last move reported. */
function select(next: Selection, note = '') { sel = next; draw($('status').textContent || note, telling); }
const HELD = 'Now click a blank space, or a placed tile to swap.';
/** Walks to the equation if needed, or says why that is impossible. */
function near(eq: string): string | null {
  const room = whereToStand(level, state, eq);
  if (!room) draw('You can’t get to the side of that with the arrow.', true);
  return room;
}
/** Places a tile and selects the next empty space, so that a row can be filled tile by tile. */
function put(tile: Tile, eq: string, slot: number) {
  const room = near(eq);
  if (!room) return;
  if (act([go(room), s => place(level, s, tile, eq, slot)], eq)) select(spaceAfter(eq, slot));
}
/** The next empty space on the same side, unless the equation is already true and another tile would only spoil it. */
function spaceAfter(eq: string, slot: number): Selection {
  if (eq in state.opened || result(level, state, eq).solved || !state.inventory.some(t => t !== STAR)) return null;
  const { eq: e } = equationOf(level, eq), row = state.slots[eq]!;
  const next = row.findIndex((t, i) => !t && i > slot && e.slotSides[i] === e.slotSides[slot]);
  return next >= 0 ? { eq, slot: next } : null;
}
/** Takes a tile back. */
function lift(eq: string, slot: number) {
  const room = near(eq);
  if (room && act([go(room), s => take(level, s, eq, slot)], eq)) select(null);
}

/** Walks to an equation from wherever the moves before this one left the player, and places a tile. */
const deliver = (tile: Tile, eq: string, slot: number) => (s: State): Outcome => {
  const room = whereToStand(level, s, eq);
  if (!room) return { ok: false, why: 'There’s no open way to carry that tile there.' };
  const w = walk(level, s, room);
  return w.ok ? place(level, w.state, tile, eq, slot) : w;
};
/**
 * Drags a tile from one space to another. Taking it can close a door, so when it can be
 * taken from either side, use the side that still leads to where the tile is going.
 */
function carryPlaced(from: string, fromSlot: number, tile: Tile, eq: string, slot: number) {
  const first = near(from);
  if (!first) return;
  if (from === eq) { act([go(first), s => shift(level, s, eq, fromSlot, slot)], eq); return; }
  const plan = (room: string) => [go(room), (s: State) => take(level, s, from, fromSlot), deliver(tile, eq, slot)];
  const works = (room: string) => {
    let s = state;
    return plan(room).every(m => { const o = m(s); if (o.ok) s = o.state; return o.ok; });
  };
  if (act(plan([first, ...standingRooms(level, from)].find(works) ?? first), eq)) select(spaceAfter(eq, slot));
}

function openWithStars(id: string) {
  const room = level.rooms.find(r => r.starChests?.some(c => c.id === id))!.id;
  if (!route(level, state, room)) return draw('There’s no open way to that chest.', true);
  sel = null;
  act([go(room), s => openStarChest(level, s, id)]);
}

/* ---------- levels ---------- */

/**
 * A saved game of a level that has since been redesigned no longer fits it. Levels start again;
 * the hub keeps every tile won and every way already opened.
 */
function saved(l: Level): State | undefined {
  const old = save.states[l.id];
  if (!old || save.shapes?.[l.id] === shapeOf(l)) return old;
  if (!isHub(l)) return undefined;
  const s = newState(l, floorOf(l.id).levels.filter(x => save.done.includes(x.id)).flatMap(x => x.reward ?? Array<Tile>(save.stars?.[x.id] ?? 1).fill(STAR)));
  const been = l.doors.filter(d => d.stays && old.seen.includes(d.b)).map((d): [string, (Tile | null)[]] => [d.id, []]);
  return settle(l, { ...s, opened: Object.fromEntries(been) });
}

function enter(id: string, fresh = false) {
  level = laidOut(levelById(id));
  const old = saved(level);
  const before = !fresh && old && (isHub(level) || !isDone(level, old)) ? old : { ...newState(level), inventory: [], picked: [] };
  state = settle(level, before);
  history = []; sel = null; read = false;
  flights.clear(); keep(); draw(); fit(); stand(); centre();
  flights.fly(incoming(state, before));
  const from = prize && map.querySelector(`[data-portal="${prize.id}"]`);
  if (from) { flights.fly(prize!.tiles.map(tile => ({ tile, from: { ...middle(from), size: 42 }, earned: true }))); prize = null; }
  const porch = porchSpot(level);
  if (porch && state.at === level.start) glide([{ x: porch.x + porch.w / 2, y: spot(state.at).y }, spot(state.at)]);
}
function goDown() {
  if (!route(level, state, level.start)) return draw('A closed door is between you and the stairs.', true);
  enter(nextFloor(level.id, -1)!.hub.id);
}
function leave() {
  if (!route(level, state, level.start)) return draw('A closed door is between you and the way out.', true);
  show('<h2>Leave this level?</h2><p>Your progress here is saved. Come back through the same archway to carry on.</p><div class="acts"><button class="go" data-do="close">Stay</button><button class="plain" data-do="hub">Leave</button></div>');
}

function show(html: string) { $('dialogBody').innerHTML = html; if (!dialog.open) dialog.showModal(); }

/** What a level just finished has won, until it has been seen arriving in the hub. */
let prize: { id: string; tiles: Tile[] } | null = null;
function finish() {
  const { hub } = floorOf(level.id);
  if (isHub(level)) {
    if (!save.done.includes(level.id)) { save.done.push(level.id); store(save); $('floors').innerHTML = floorsHtml(); }
    const up = nextFloor(level.id, 1);
    // Coming back down is just as easy, so there is nothing to confirm. The walk to the stairs is seen first.
    if (up) { const from = level.id; setTimeout(() => { if (level.id === from && isDone(level, state)) enter(up.hub.id); }, 500); return; }
    // The trophy is seen being reached before it is taken.
    const from = level.id;
    setTimeout(() => { if (level.id === from) { draw(); if (worldOf(from).trophy) congratulate(worldOf(from)); else show(UNFINISHED); } }, 550);
    return;
  }
  const first = !save.done.includes(level.id);
  // Only stars beyond the best so far are new.
  const best = save.stars?.[level.id] ?? 0, now = starsNow(level, state), most = mostStars(level);
  const won = !givesStars(level) ? (first ? [level.reward!] : []) : Array<Tile>(Math.max(0, now - best)).fill(STAR);
  if (won.length) {
    const s = saved(hub) ?? newState(hub);
    if (first) save.done.push(level.id);
    if (givesStars(level)) (save.stars ??= {})[level.id] = now;
    save.shapes![hub.id] = shapeOf(hub);
    save.states[hub.id] = { ...s, inventory: [...s.inventory, ...won] };
    store(save);
    prize = { id: level.id, tiles: won };
  }
  if (givesStars(level)) {
    const text = won.length ? `You won ${won.length === 1 ? 'a star' : `${won.length} stars`}${best ? ' more' : ''} to use on ${homeName()}.` : `You’ve already taken ${best} ${best === 1 ? 'star' : 'stars'} from this level.`;
    const more = now < most ? ' You can stay and go after the rest, or come back another time.' : '';
    setTimeout(() => show(`<h2>${now === most ? 'Every star!' : 'Level complete'}</h2><p class="tally">${starRow(now, most)}</p><p>${text}${more}</p>
<div class="acts"><button class="go" data-do="hub">Back to ${homeName()}</button>${now < most ? '<button class="plain" data-do="close">Stay</button>' : ''}</div>`), 550);
    return;
  }
  const r = level.reward!;
  setTimeout(() => show(`<h2>Level complete</h2><p>${first ? `You won ${tileHtml(r, 'tabindex="-1"', say(r))} to use in the house.` : 'You already have the tile from this level.'}</p>
<div class="acts"><button class="go" data-do="hub">Back to the house</button></div>`), 550);
}

function congratulate(w: World) {
  const all = levelsOf(w), left = all.length - all.filter(l => save.done.includes(l.id)).length;
  const most = all.reduce((n, l) => n + (givesStars(l) ? mostStars(l) : 0), 0), got = all.reduce((n, l) => n + (save.stars?.[l.id] ?? 0), 0);
  const more = [left && `${left} ${left === 1 ? 'level' : 'levels'}`, most > got && `${most - got} ${most - got === 1 ? 'star' : 'stars'}`].filter(Boolean).join(' and ');
  show(`<div class="congrats"><h2>Congratulations!</h2><div class="shine">${trophyHtml(w, 'big')}</div><p class="won">${w.trophy}</p>
<p>You finished ${w.name}${most ? ` with ${got} of its ${most} stars` : ''}.</p><p>${more ? `${more} still to find, if you want ${left + most - got === 1 ? 'it' : 'them'}.` : 'There is nothing left to find here. You did it all!'}</p>
<div class="acts"><button class="go" data-do="close">Keep exploring</button><button class="plain" data-do="worlds">Choose a world</button></div></div>`);
}

const UNFINISHED = '<h2>That’s all, for now</h2><p>You’ve reached the end of what’s been built here. More floors are on the way.</p><div class="acts"><button class="go" data-do="close">Keep exploring</button><button class="plain" data-do="worlds">Choose a world</button></div>';

const RULES = `<h2>Rules</h2><ul>
<li>Tiles lying in a room are yours as soon as it opens. Click a tile, then click a blank space to place it. The next blank space is then ready, so you can keep clicking tiles. You can also click a space first. Click a placed tile to take it back, or to swap it for the tile you’re holding. Click anywhere else to let go.</li>
<li>Or drag: from your tiles, or from one equation to another. Drop on a placed tile to swap. The space that will take the tile is outlined.</li>
<li>Click any room you can walk to. Clicking something in another room walks you there first.</li>
<li>Most doors are open only while their equation is true. Yellow arrows show which side you can change a door from.</li>
<li>Doors with a gold frame and chests only need solving once. You get your tiles straight back, and a chest gives you what’s inside.</li>
<li>You don’t have to fill every space. A shorter answer counts.</li>
<li>A vault lets you empty one side at a time. Make both sides equal and either side can be taken again.</li>
<li>Numbers next to each other don’t join up: 1 and 2 never make 12.</li>
<li>Decimals, at the top, shows what each side is worth right now. Levels with a variable, such as x, don’t have it.</li>
<li>Brackets first, then √ and ^, then × and ÷, then + and −. A minus sign can only lead at the start or just inside brackets. Everything is exact.</li>
<li>x is a tile too, and so are sin x and cos x. An equation with x in it has to be true for every x.</li>
<li>d/dx( ) takes the derivative of what’s inside. ∫ takes the area under it, from the lower limit to the upper one. sin( ) and cos( ) take an angle in radians: π is half a turn. The spaces for limits, and the ones in a determinant, take one number each and can’t be left blank.</li>
<li>&lt; means less than, and &gt; means more than. In 3 &lt; _ &lt; 4, the middle must be between 3 and 4, and not equal to either.</li>
<li>A lamp holds a star. It counts if the lamp is still lit when you finish, so its tiles have to stay there. You keep the most stars you’ve taken out of a level at once.</li>
<li>A green panel decides what a letter is worth, and changes it all over the level at once. The letter is red while it has no value, or could be more than one number.</li>
<li>A forge works out what’s on its left and makes it into a single tile, which you can take. The tiles you used stay locked in until you bring back a tile of the same value.</li>
<li>Riddle chests never tell you what’s wrong with an answer. The wall shows what the pictures mean. Levels with riddles are always optional. In the towers they’re in purple bonus rooms.</li>
<li>A negative number such as −3 can be a single tile. It stays whole, so −3 squared is 9.</li>
<li>A letter tile stands for one number, which the wall lets you work out. It’s worth the same everywhere in its level.</li>
<li>A door with a star and a number opens once you’ve won that many stars on its floor. It doesn’t use them up, and stars you’ve spent still count.</li>
<li>Where levels give stars, the stars open blue chests. The stars are used up, but there are always enough for every chest you can reach.</li>
<li>Every move can be reversed, so you can’t get permanently stuck.</li></ul>
<div class="acts"><button class="go" data-do="close">Back to the game</button></div>`;

/* ---------- input ---------- */

/** Holding a tile, a click on a placed one swaps them. */
const wouldPut = (eq: string, slot: number): Tile | null =>
  sel && 'tile' in sel && !(isOutput(level, eq, slot) && state.slots[eq]![slot]) ? sel.tile : null;

/** Whether a forge is waiting for this very tile. */
const takesBack = (eq: string, tile: Tile) => { const due = owed(level, state, eq); return !!due && settles(tile, due); };

/** Where the mouse is. Null for touch, which has no hovering. */
let mouse: { x: number; y: number } | null = null;
/** Shows the held tile, see-through, in the space under the mouse if a click there would place it. */
function preview() {
  const at = mouse && !drag?.ghost ? document.elementFromPoint(mouse.x, mouse.y)?.closest<HTMLElement>('#map [data-eq]') : null;
  const old = map.querySelector<HTMLElement>('.previewing');
  if (old && old === at) return;
  if (old) { old.classList.remove('previewing'); old.querySelectorAll('.preview,.swap').forEach(x => x.remove()); }
  if (!at) return;
  const eq = at.dataset.eq!, slot = Number(at.dataset.slot), tile = wouldPut(eq, slot);
  if (!tile || !deliver(tile, eq, slot)(state).ok) return;
  at.classList.add('previewing');
  at.insertAdjacentHTML('beforeend', previewHtml(tile, !!at.dataset.tile));
}

/** The space that clicking a tile just filled. Players who click a tile and then its space would otherwise take it straight back. */
let filled: { eq: string; slot: number; at: number } | null = null;
function press(el: Element | null) {
  const t = el?.closest<HTMLElement>('[data-inv],[data-eq],[data-star],[data-portal],[data-leave],[data-down],[data-stars],[data-room],[data-id]');
  if (!t) return;
  const d = t.dataset;
  if (d.star) return openWithStars(d.star);
  if (d.tile === STAR) {
    sel = null;
    draw(isHub(level) ? 'Click a blue chest to spend your stars on what’s inside.' : 'You’ll take this star with you when you finish.');
    return;
  }
  if ('inv' in d) {
    const tile = d.tile!;
    if (sel && 'eq' in sel) { const { eq, slot } = sel; put(tile, eq, slot); filled = { eq, slot, at: performance.now() }; return; }
    sel = sel && sel.tile === tile ? null : { tile };
    draw(sel ? HELD : '');
  } else if (d.eq) {
    const slot = Number(d.slot);
    const tile = wouldPut(d.eq, slot), again = filled && filled.eq === d.eq && filled.slot === slot && !!state.slots[d.eq]![slot] && performance.now() - filled.at < 1500;
    filled = null;
    if (again) return;
    if (tile) put(tile, d.eq, slot);
    // Only one value can go back into a forge, so there is no need to choose the tile first.
    else if (isOutput(level, d.eq, slot) && !state.slots[d.eq]![slot]) {
      const back = state.inventory.find(t => takesBack(d.eq!, t));
      if (back) put(back, d.eq, slot); else draw(`The forge needs ${format(owed(level, state, d.eq)!)} back.`, true);
    }
    // Clicking on along an equation takes one tile after another, so a row can be emptied click by click.
    else if (state.slots[d.eq]![slot]) lift(d.eq, slot);
    else { sel = { eq: d.eq, slot }; draw(state.inventory.length ? 'Now click a tile to put there.' : 'You have no tiles to put there yet.'); }
  } else if (d.portal) {
    const id = d.portal, home = level.rooms.find(r => r.portals?.includes(id))!.id;
    if (state.at !== home && !act([go(home)])) return;
    enter(id);
  } else if ('leave' in d) leave();
  else if ('down' in d) goDown();
  else if ('stars' in d) {
    const door = level.doors.find(x => x.id === d.id)!, won = starsWon(level, state);
    if (won < door.stars!) draw(`This door opens once you’ve won ${door.stars} stars on this floor. You’ve won ${won} so far. Stars you’ve spent still count.`, true);
  }
  else if (d.room) walkTo(d.room);
}

interface Drag { tile: Tile; from: HTMLElement; x: number; y: number; ghost: HTMLElement | null; over: HTMLElement | null; /** The middle of the tile, which is what aims. */ at: { x: number; y: number } }
let drag: Drag | null = null;
let skipClick = false;
/** Size of a tile being dragged, wherever it came from, and how far above a fingertip it floats to stay in view. */
const HELD_SIZE = 56, FLOAT = 44;
document.addEventListener('pointerdown', e => {
  skipClick = false;
  const t = (e.target as Element).closest<HTMLElement>('#tray .tile, #map .tile[data-eq]');
  if (t && e.button === 0) drag = { tile: t.dataset.tile!, from: t, x: e.clientX, y: e.clientY, ghost: null, over: null, at: { x: e.clientX, y: e.clientY } };
});
/**
 * The space a drop would land in. A drop that just misses goes to the nearest space that can take
 * it, a little further on touch screens than with a mouse.
 */
function dropTarget(tile: Tile, x: number, y: number, touch: boolean): HTMLElement | null {
  const at = document.elementFromPoint(x, y);
  if (tile === STAR) return at?.closest<HTMLElement>('[data-star]') ?? null;
  const hit = at?.closest<HTMLElement>('#map [data-eq]');
  if (hit) return hit;
  if (!at?.closest('main')) return null;
  let best: HTMLElement | null = null, least = touch ? 32 : 22;
  for (const el of map.querySelectorAll<HTMLElement>('[data-eq]')) {
    const b = el.getBoundingClientRect(), eq = el.dataset.eq!, slot = Number(el.dataset.slot);
    // Near misses favour blank spaces a little over swapping a placed tile.
    const far = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom)) + (el.dataset.tile ? 6 : 0);
    if (far >= least) continue;
    const room = whereToStand(level, state, eq);
    if (!room || lockedReason(level, { ...state, at: room }, eq, slot)) continue;
    if (isOutput(level, eq, slot) && !takesBack(eq, tile)) continue;
    best = el; least = far;
  }
  return best;
}
/** Shows a tile as taken away. One of several leaves the rest as they are, and the count drops while it glows. */
function setAway(from: HTMLElement) {
  const badge = from.querySelector<HTMLElement>('.count'), left = Number(from.dataset.count ?? 1) - 1;
  if (badge && left > 0) { badge.textContent = String(left); badge.hidden = false; badge.classList.add('fewer'); } else from.classList.add('away');
}
document.addEventListener('pointermove', e => {
  mouse = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY };
  if (!drag) return preview();
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    const holder = document.createElement('div');
    holder.innerHTML = tileHtml(drag.tile, 'tabindex="-1" aria-hidden="true"', '', 'ghost');
    drag.ghost = holder.firstElementChild as HTMLElement;
    document.body.append(drag.ghost);
    setAway(drag.from);
    preview();
  }
  aim(drag, e);
});
/** Moves the dragged tile. Over a space that will take it, it settles into that space, to show where it would land. */
function aim(d: Drag, e: PointerEvent) {
  // It rises off the finger over the first part of the drag, so that it doesn't jump.
  const lift = e.pointerType === 'touch' ? Math.min(FLOAT, Math.hypot(e.clientX - d.x, e.clientY - d.y)) : 0;
  d.at = { x: e.clientX, y: e.clientY - lift };
  // The tile aims. If there is nothing near it, a finger right on a space will do.
  const touch = e.pointerType === 'touch', over = dropTarget(d.tile, d.at.x, d.at.y, touch) ?? (touch ? dropTarget(d.tile, e.clientX, e.clientY, touch) : null);
  if (over !== d.over) { d.over?.classList.remove('over'); over?.classList.add('over'); d.over = over; }
  const b = over && d.tile !== STAR ? over.getBoundingClientRect() : null, g = d.ghost!;
  g.classList.toggle('settled', !!b);
  g.style.left = `${b ? b.left + b.width / 2 : d.at.x}px`; g.style.top = `${b ? b.top + b.height / 2 : d.at.y}px`;
  g.style.setProperty('--size', String(b ? b.height * 1.15 / HELD_SIZE : 1));
}
function drop(e: PointerEvent, cancelled: boolean) {
  const g = drag;
  if (g?.ghost && !cancelled) aim(g, e);
  drag = null;
  if (!g?.ghost) return;
  g.ghost.remove(); g.over?.classList.remove('over'); skipClick = true; sel = null;
  g.from.classList.remove('away'); g.from.querySelector('.count')?.classList.remove('fewer'); flights.mark();
  if (cancelled) return draw($('status').textContent ?? '');
  if (g.tile === STAR) { if (g.over) openWithStars(g.over.dataset.star!); return; }
  letGo = { tile: g.tile, at: { ...g.at, size: HELD_SIZE } };
  const to = g.over?.dataset, { eq, slot } = g.from.dataset;
  if (!eq) {
    if (to) put(g.tile, to.eq!, Number(to.slot));
  } else if (!to) lift(eq, Number(slot));
  else if (to.eq !== eq || to.slot !== slot) carryPlaced(eq, Number(slot), g.tile, to.eq!, Number(to.slot));
  letGo = null;
}
document.documentElement.addEventListener('pointerleave', () => { mouse = null; preview(); });
// The browser's own drag and drop would cancel ours.
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('pointerup', e => drop(e, false));
document.addEventListener('pointercancel', e => drop(e, true));
for (const box of [map, tray]) box.addEventListener('click', e => { if (skipClick) { skipClick = false; return; } press(e.target as Element); });

// A click on anything but a tile or a space lets go of the selection. This runs before the click's own action.
document.addEventListener('click', e => {
  if (sel && !(e.target as Element).closest('[data-inv],[data-eq],#tip')) { sel = null; draw(); }
}, true);

function undo() { const s = history.pop(); if (s) { flights.clear(); const coming = incoming(s); state = s; sel = null; keep(); draw('Took back the last move.'); flights.fly(coming); stand(); } }
$('undo').onclick = undo;
$('reset').onclick = () => { const was = state; enter(level.id, true); history = [was]; draw('Level restarted. Undo brings it back.'); };
$('hint').onclick = () => draw(hasRiddles(level) ? 'No hints for riddles, but these levels are optional. The wall shows how to read the pictures.' : level.hint, true);
$('decimals').onclick = () => { save.decimals = !save.decimals; store(save); draw(); };
$('zoom').onclick = () => {
  closeUp = !zoomedIn; fit(); centre();
};
$('help').onclick = () => show(inWorld(RULES.replace('then × and ÷', worldOf(level.id).dots ? 'then × (times) and ÷' : 'then × and ÷')));
/** On phones, the buttons that don't fit in the header. */
$('menu').onclick = () => show(`<h2>${$('title').textContent}</h2>${level.intro && `<p>${inWorld(level.intro)}</p>`}<div class="menu">${
  ['reset', 'decimals', 'help', 'levels', 'allLevels', 'worlds'].filter(id => !$(id).hidden).map(id => `<button class="plain" data-do="press" data-id="${id}">${id === 'decimals' && save.decimals ? 'Hide decimals' : $(id).textContent}</button>`).join('')
}</div><div class="acts"><button class="go" data-do="close">Back to the game</button></div>`);
const pickHtml = (l: Level, i: number) => `<button class="pick" data-level="${l.id}">${i + 1}. ${l.title}${save.stars?.[l.id] ? ' ' + starRow(save.stars[l.id]!, mostStars(l)) : save.done.includes(l.id) ? ' ✓' : ''}</button>`;
/** The levels of a world. Each floor is in a box of its own, so that a search can put it away. */
const floorsOf = (w: World) => w.floors.map((f, i) => `<div class="floorlist">${w.floors.length > 1 ? `<button class="pick floor" data-level="${f.hub.id}">${f.trial ? 'Trials' : `Floor ${i + 1}`}</button>` : ''}${f.levels.map(pickHtml).join('')}</div>`).join('');
const CLOSE_LIST = '<div class="acts"><button class="go" data-do="close">Close</button></div>';
$('levels').onclick = () => {
  const w = worldOf(level.id);
  show(`<h2>${w.name} levels</h2><p>For testing: jump straight into any level${w.floors.length > 1 ? ' or floor' : ''}.</p>${floorsOf(w)}${CLOSE_LIST}`);
};
/** Names are compared without capitals, and a typed ' finds a ’. */
const plainName = (s: string) => s.toLowerCase().replace(/[‘’]/g, "'").trim();
$('allLevels').onclick = () => {
  show(`<div class="finder"><h2 tabindex="-1">All levels</h2><input id="find" type="search" placeholder="Search by level name" aria-label="Search by level name" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
<p id="found" class="unseen-text" role="status"></p><div class="found">${WORLDS.map(w => `<section><h3>${w.name}</h3>${floorsOf(w)}</section>`).join('')}<p class="none" hidden>No level has that in its name.</p></div>${CLOSE_LIST}</div>`);
  const box = dialog.querySelector('.found')!, find = $<HTMLInputElement>('find');
  // On a touch screen, typing would bring up the keyboard over the list, so it waits for a tap.
  (matchMedia('(pointer:coarse)').matches ? dialog.querySelector('h2')! : find).focus();
  find.oninput = () => {
    const want = plainName(find.value);
    let n = 0;
    for (const b of box.querySelectorAll<HTMLElement>('.pick')) {
      const isFloor = b.matches('.floor'), hit = isFloor ? !want : plainName(levelById(b.dataset.level!).title).includes(want);
      b.hidden = !hit; if (hit && !isFloor) n++;
    }
    // Floors and worlds with nothing left in them go too.
    for (const g of box.querySelectorAll<HTMLElement>('.floorlist,section')) g.hidden = !g.querySelector('.pick:not([hidden])');
    // While searching, the floor is only a label for what was found.
    for (const f of box.querySelectorAll<HTMLElement>('.floorlist:not([hidden]) .floor')) f.hidden = false;
    box.querySelector<HTMLElement>('.none')!.hidden = n > 0;
    $('found').textContent = want ? `${n} ${n === 1 ? 'level' : 'levels'} found` : '';
    box.scrollTop = 0;
  };
  // The keyboard's search key puts the keyboard away, to show what was found.
  find.onkeydown = e => { if (e.key === 'Enter') find.blur(); };
};
const idsIn = (w: World) => w.floors.flatMap(f => [f.hub, ...f.levels]).map(l => l.id);
/** Whether anything in a level has been moved or opened since it was first entered. */
const touched = (id: string) => { const s = save.states[id]; return !!s && (Object.keys(s.opened).length > 0 || JSON.stringify(s.slots) !== JSON.stringify(newState(levelById(id)).slots)); };
const started = (w: World) => idsIn(w).some(id => save.done.includes(id) || touched(id));
/** The last floor's hub is done once its trophy has been reached. */
const finished = (w: World) => !!w.trophy && save.done.includes(w.floors.at(-1)!.hub.id);
function askReset(id: string) {
  const w = WORLDS.find(x => x.id === id)!;
  show(`<h2>Reset ${w.name}?</h2><p>This erases every finished level, every tile you’ve won and anything in progress in ${w.name}. It can’t be undone. Your other worlds aren’t affected.</p>
<div class="acts"><button class="go" data-do="worlds">Keep my progress</button><button class="plain" data-do="wipe" data-world="${id}">Reset ${w.name}</button></div>`);
}
function resetWorld(id: string) {
  const w = WORLDS.find(x => x.id === id)!, ids = idsIn(w);
  save.done = save.done.filter(x => !ids.includes(x));
  for (const x of ids) { delete save.states[x]; delete save.stars?.[x]; }
  save.read = save.read?.filter(x => !ids.includes(x));
  if (prize && ids.includes(prize.id)) prize = null;
  delete save.last?.[id];
  if (worldOf(level.id) === w) enter(w.floors[0]!.hub.id, true); else store(save);
}

const stars = (w: World) => (givesStars(levelsOf(w)[0]!) ? `, ${levelsOf(w).reduce((n, l) => n + (save.stars?.[l.id] ?? 0), 0)} of ${levelsOf(w).reduce((n, l) => n + mostStars(l), 0)} stars` : '');
function chooseWorld() {
  show(`<h2>Choose a world</h2>${WORLDS.map(w => {
    const got = levelsOf(w).filter(l => save.done.includes(l.id)).length;
    return `<button class="pick world" data-level="${exists(save.last?.[w.id] ?? '') ? save.last![w.id] : w.floors[0]!.hub.id}">${w.trophy ? trophyHtml(w, finished(w) ? 'won' : 'missing') : ''}<b>${w.name}</b><span>${w.about}</span><span class="got">${got ? `${got} of ${levelsOf(w).length} levels finished${stars(w)}` : started(w) ? 'Started' : 'Not started'}</span>${finished(w) ? `<span class="got">${w.trophy}</span>` : ''}</button>${started(w) ? `<button class="reset" data-do="reset" data-world="${w.id}">Reset ${w.name}</button>` : ''}`;
  }).join('')}<div class="acts"><button class="plain" data-do="close">Close</button></div>`);
}
$('worlds').onclick = chooseWorld;
dialog.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('button');
  const what = b?.dataset.do, id = b?.dataset.level;
  if (!what && !id) return;
  dialog.close();
  if (id) enter(id);
  if (what === 'hub') enter(floorOf(level.id).hub.id);
  if (what === 'press') $(b!.dataset.id!).click();
  if (what === 'reset') askReset(b!.dataset.world!);
  if (what === 'wipe') { resetWorld(b!.dataset.world!); chooseWorld(); }
  if (what === 'worlds') chooseWorld();
});
document.addEventListener('keydown', e => {
  if (dialog.open) return;
  if (e.key === 'Escape' && sel) { sel = null; draw(); }
  if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.key === 'u') { e.preventDefault(); undo(); }
});
const watchSize = new ResizeObserver(fit);
watchSize.observe(view);

// Saves from before there were worlds have no `last`. They, and new players, get to pick.
const unasked = !save.last;
enter(exists(save.where) ? save.where : WORLDS[0]!.floors[0]!.hub.id);
if (unasked) chooseWorld();
