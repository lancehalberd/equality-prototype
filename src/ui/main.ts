/** Input, animation and moving between levels. */
import type { Tile } from '../math/expr.ts';
import type { Level } from '../game/types.ts';
import { HUB, LEVELS, levelById } from '../game/levels.ts';
import { isDone, isOpen, newState, pickUp, place, take, walk, equationOf, type Outcome, type State } from '../game/rules.ts';
import { route, whereToStand } from '../game/access.ts';
import { doorSpot, mapHtml, PLAYER, say, tileHtml, trayHtml, type Selection } from './view.ts';
import { load, store } from './save.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const view = $('view'), board = $('board'), map = $('map'), tray = $('tray'), player = $('player'), dialog = $<HTMLDialogElement>('dialog');
player.innerHTML = PLAYER;

const save = load();
let level: Level = HUB, state: State = newState(HUB), history: State[] = [], sel: Selection = null, zoomed = false;

/* ---------- drawing ---------- */

const PAD = 46;
function fit() {
  const w = Math.max(...level.rooms.map(r => r.x + r.w)) + PAD * 2, h = Math.max(...level.rooms.map(r => r.y + r.h)) + PAD * 2;
  const st = getComputedStyle(view), pad = parseFloat(st.paddingLeft) * 2;
  const whole = Math.min((view.clientWidth - pad) / w, (view.clientHeight - pad) / h, 1.3);
  const k = zoomed ? Math.max(1, whole) : whole;
  $('zoom').hidden = whole >= 0.95;
  $('zoom').textContent = zoomed ? 'Whole map' : 'Zoom in';
  $('sizer').style.cssText = `width:${w * k}px;height:${h * k}px`;
  board.style.transform = `scale(${k}) translate(${PAD}px,${PAD}px)`;
}

function draw(note = '') {
  const openBefore = new Set([...map.querySelectorAll<HTMLElement>('.plaque.open')].map(e => e.dataset.id));
  const drawn = map.dataset.level === level.id;
  // Redrawing replaces every button, so put keyboard focus back on the same one.
  const f = document.activeElement as HTMLElement | null, d = f?.dataset ?? {};
  const again = d.slot ? `[data-eq="${d.eq}"][data-slot="${d.slot}"]` : 'inv' in d ? `#tray [data-tile="${d.tile}"]` : null;
  map.innerHTML = mapHtml({ level, s: state, sel, done: save.done });
  tray.innerHTML = trayHtml(state, sel);
  if (again) (document.querySelector<HTMLElement>(again) ?? tray.querySelector<HTMLElement>('.tile'))?.focus({ preventScroll: true });
  map.dataset.level = level.id;
  if (drawn) map.querySelectorAll<HTMLElement>('.plaque.open').forEach(e => openBefore.has(e.dataset.id) || e.classList.add('pop'));
  $('title').textContent = level.id === 'hub' ? 'Both Sides' : level.title;
  $('intro').textContent = level.intro;
  $('leave').hidden = level.id === 'hub';
  $('reset').hidden = level.id === 'hub';
  $<HTMLButtonElement>('undo').disabled = !history.length;
  $('status').textContent = note;
}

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
  stand();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  player.animate(pts.map(p => ({ left: `${p.x}px`, top: `${p.y}px` })), { duration: 260 * (pts.length - 1), easing: 'ease-in-out' });
}

/* ---------- moves ---------- */

function keep() { save.where = level.id; save.states[level.id] = state; store(save); }

/** Applies a list of rule moves as one step that Undo takes back together. */
function act(moves: ((s: State) => Outcome)[], note = ''): boolean {
  let s = state;
  for (const m of moves) {
    const o = m(s);
    if (!o.ok) { draw(o.why); return false; }
    s = o.state;
  }
  const before = state, path = route(level, before, s.at);
  const shut = level.doors.some(d => isOpen(level, before, d.id) && !isOpen(level, s, d.id));
  const opened = level.doors.some(d => !isOpen(level, before, d.id) && isOpen(level, s, d.id));
  history.push(before); state = s;
  keep();
  draw(shut ? 'The door closed.' : opened ? 'The door opened. Click the next room to walk in.' : note);
  if (path && path.length > 1) animateWalk(path); else stand();
  if (isDone(level, state) && !isDone(level, before)) finish();
  return true;
}
const go = (room: string) => (s: State) => walk(level, s, room);

function walkTo(room: string) {
  if (room === state.at) { if (sel) { sel = null; draw(); } return; }
  act([go(room)]);
}
function pick(key: string) {
  const [room, i] = key.split(':') as [string, string];
  act([go(room), s => pickUp(level, s, room, Number(i))]);
}
/** Walks to the equation if needed, or says why that is impossible. */
function near(eq: string): string | null {
  const room = whereToStand(level, state, eq);
  if (!room) draw('You can’t get to the side of that with the arrow.');
  return room;
}
function put(tile: Tile, eq: string, slot: number) {
  const room = near(eq);
  if (!room) return;
  const quick = sel && 'eq' in sel;
  if (!act([go(room), s => place(level, s, tile, eq, slot)])) return;
  // When filling space by space, move on to the next empty one on the same side.
  const { eq: e } = equationOf(level, eq), row = state.slots[eq]!;
  const nextSlot = quick ? row.findIndex((t, i) => !t && i > slot && e.slotSides[i] === e.slotSides[slot]) : -1;
  sel = nextSlot >= 0 ? { eq, slot: nextSlot } : null;
  draw($('status').textContent ?? '');
}
function lift(eq: string, slot: number) {
  const room = near(eq);
  if (room && act([go(room), s => take(level, s, eq, slot)])) { sel = null; draw($('status').textContent ?? ''); }
}

/* ---------- levels ---------- */

function enter(id: string, fresh = false) {
  level = levelById(id);
  const old = save.states[id];
  state = !fresh && old && (id === 'hub' || !isDone(level, old)) ? old : newState(level);
  history = []; sel = null; zoomed = false;
  keep(); draw(); fit(); stand();
}

function show(html: string) { $('dialogBody').innerHTML = html; if (!dialog.open) dialog.showModal(); }

function finish() {
  if (level.id === 'hub') {
    show('<h2>You’re out</h2><p>That was every rule in the prototype, and the last door made you take back tiles from all over the house. A bigger house would carry on from here.</p><div class="acts"><button class="go" data-do="close">Keep exploring</button></div>');
    return;
  }
  const first = !save.done.includes(level.id), r = level.reward!;
  if (first) {
    save.done.push(level.id);
    const hub = save.states.hub ?? newState(HUB);
    save.states.hub = { ...hub, inventory: [...hub.inventory, r] };
    store(save);
  }
  setTimeout(() => show(`<h2>Level complete</h2><p>${first ? `You won ${tileHtml(r, 'tabindex="-1"', say(r))} to use in the house.` : 'You already have the tile from this level.'}</p>
<div class="acts"><button class="go" data-do="hub">Back to the house</button><button class="plain" data-do="again">Play again</button></div>`), 550);
}

const RULES = `<h2>Rules</h2><ul>
<li>Click a tile, then a blank space. You can also click the space first, or drag. Click a placed tile to take it back.</li>
<li>Click any room you can walk to. Clicking something in another room walks you there first.</li>
<li>A door is open only while its equation is true. The yellow arrows show which side you must stand on to change it.</li>
<li>A vault lets you empty one side at a time. Make both sides equal and either side can be taken again.</li>
<li>Numbers next to each other don’t join up: 1 and 2 never make 12.</li>
<li>√ applies to the next number, then ^, then × and ÷, then + and −. Everything is exact.</li>
<li>Every move can be reversed, so you can’t get permanently stuck.</li></ul>
<div class="acts"><button class="go" data-do="close">Back to the game</button></div>`;

/* ---------- input ---------- */

function press(el: Element | null) {
  const t = el?.closest<HTMLElement>('[data-inv],[data-pick],[data-eq],[data-portal],[data-room],[data-id]');
  if (!t) return;
  const d = t.dataset;
  if ('inv' in d) {
    const tile = d.tile!;
    if (sel && 'eq' in sel) return put(tile, sel.eq, sel.slot);
    sel = sel && sel.tile === tile ? null : { tile };
    draw(sel ? 'Now click a blank space.' : '');
  } else if (d.pick) pick(d.pick);
  else if (d.eq) {
    const slot = Number(d.slot);
    if (state.slots[d.eq]![slot]) {
      if (sel && 'tile' in sel) put(sel.tile, d.eq, slot); else lift(d.eq, slot);
    } else if (sel && 'tile' in sel) put(sel.tile, d.eq, slot);
    else { sel = { eq: d.eq, slot }; draw(state.inventory.length ? 'Now click a tile to put there.' : 'You have no tiles to put there yet.'); }
  } else if (d.portal) {
    const id = d.portal, home = level.rooms.find(r => r.portals?.includes(id))!.id;
    if (state.at !== home && !act([go(home)])) return;
    enter(id);
  } else if (d.room) walkTo(d.room);
}

let drag: { tile: Tile; from: HTMLElement; x: number; y: number; ghost: HTMLElement | null } | null = null;
let skipClick = false;
document.addEventListener('pointerdown', e => {
  skipClick = false;
  const t = (e.target as Element).closest<HTMLElement>('#tray .tile, #map .tile[data-eq]');
  if (t && e.button === 0) drag = { tile: t.dataset.tile!, from: t, x: e.clientX, y: e.clientY, ghost: null };
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    drag.ghost = drag.from.cloneNode(true) as HTMLElement;
    drag.ghost.classList.add('ghost');
    drag.ghost.querySelector('.count')?.remove();
    document.body.append(drag.ghost);
  }
  drag.ghost.style.left = `${e.clientX}px`; drag.ghost.style.top = `${e.clientY}px`;
});
function drop(e: PointerEvent, cancelled: boolean) {
  const g = drag; drag = null;
  if (!g?.ghost) return;
  g.ghost.remove(); skipClick = true; sel = null;
  if (cancelled) return;
  const at = document.elementFromPoint(e.clientX, e.clientY), to = at?.closest<HTMLElement>('[data-eq]')?.dataset;
  const { eq, slot } = g.from.dataset;
  if (!eq) { if (to) put(g.tile, to.eq!, Number(to.slot)); return; }
  if (to?.eq === eq && to.slot === slot) return;
  if (!to) return lift(eq, Number(slot));
  const a = near(eq);
  if (!a) return;
  act([go(a), s => take(level, s, eq, Number(slot)), s => {
    const b = whereToStand(level, s, to.eq!);
    const w: Outcome = b ? walk(level, s, b) : { ok: false, why: 'Taking that tile closes the way there.' };
    return w.ok ? place(level, w.state, g.tile, to.eq!, Number(to.slot)) : w;
  }]);
}
document.addEventListener('pointerup', e => drop(e, false));
document.addEventListener('pointercancel', e => drop(e, true));
for (const box of [map, tray]) box.addEventListener('click', e => { if (skipClick) { skipClick = false; return; } press(e.target as Element); });

function undo() { const s = history.pop(); if (s) { state = s; sel = null; keep(); draw('Took back the last move.'); stand(); } }
$('undo').onclick = undo;
$('reset').onclick = () => { const was = state; enter(level.id, true); history = [was]; draw('Level restarted. Undo brings it back.'); };
$('hint').onclick = () => { $('status').textContent = level.hint; };
$('leave').onclick = () => enter('hub');
$('zoom').onclick = () => {
  zoomed = !zoomed; fit();
  if (zoomed) player.scrollIntoView({ block: 'center', inline: 'center' });
};
$('help').onclick = () => show(RULES);
$('levels').onclick = () => show(`<h2>All levels</h2><p>For testing: jump straight into any level.</p>${LEVELS.map((l, i) => `<button class="pick" data-level="${l.id}">${i + 1}. ${l.title}${save.done.includes(l.id) ? ' ✓' : ''}</button>`).join('')}
<div class="acts"><button class="go" data-do="close">Close</button><button class="plain" data-do="wipe">Erase all progress</button></div>`);
dialog.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('button');
  const what = b?.dataset.do, id = b?.dataset.level;
  if (!what && !id) return;
  dialog.close();
  if (id) enter(id);
  if (what === 'hub') enter('hub');
  if (what === 'again') enter(level.id, true);
  if (what === 'wipe') { save.done = []; save.states = {}; enter('hub', true); }
});
document.addEventListener('keydown', e => {
  if (dialog.open) return;
  if (e.key === 'Escape' && sel) { sel = null; draw(); }
  if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.key === 'u') { e.preventDefault(); undo(); }
});
const watchSize = new ResizeObserver(fit);
watchSize.observe(view);

enter(levelById(save.where) ? save.where : 'hub');
