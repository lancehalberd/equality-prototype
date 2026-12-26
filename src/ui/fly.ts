/** Tiles flying into the player's tiles. Purely for show: the tiles can be used before they land. */
import type { Tile } from '../math/expr.ts';
import { tileHtml } from './view.ts';

export interface Point { x: number; y: number; size: number }
export interface Flight { tile: Tile; from: Point; earned: boolean; /** The door or chest it came out of. */ out?: string }
interface Flying extends Flight { el: HTMLElement; start: number; time: number }

const GLOW = 1100;
const still = matchMedia('(prefers-reduced-motion: reduce)');
let flying: Flying[] = [], frame = 0;
/** When each kind of tile last landed, so that its glow carries on if the tiles are redrawn. */
const landed = new Map<Tile, number>();

export const middle = (el: Element): Point => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, size: b.height }; };

export function makeFlights(tray: HTMLElement, map: HTMLElement) {
  const target = (t: Tile) => tray.querySelector<HTMLElement>(`[data-tile="${t}"]`);

  /** Shows tiles still on their way as not there yet, and chests as not yet empty. Call this after every redraw. */
  function mark() {
    for (const el of map.querySelectorAll<HTMLElement>('[data-emptied]')) el.classList.toggle('emptying', flying.some(f => f.out === el.dataset.emptied));
    const now = performance.now();
    for (const el of tray.querySelectorAll<HTMLElement>('.tile')) {
      const t = el.dataset.tile!, badge = el.querySelector<HTMLElement>('.count');
      const all = Number(el.dataset.count ?? 1), here = all - flying.filter(f => f.tile === t).length;
      el.classList.toggle('coming', here <= 0);
      if (badge) { badge.textContent = String(here); badge.hidden = here < 2; }
      const age = now - (landed.get(t) ?? -GLOW);
      if (age >= GLOW) { el.classList.remove('landed'); continue; }
      el.style.setProperty('--age', `${-age}ms`);
      el.classList.add('landed');
    }
  }

  function land(f: Flying) {
    f.el.remove();
    flying = flying.filter(x => x !== f);
    if (!f.earned) return mark();
    landed.set(f.tile, performance.now());
    // Taking the class off for a moment lets the glow start again for a second tile of the same kind.
    const el = target(f.tile);
    if (el) { el.classList.remove('landed'); void el.offsetWidth; }
    mark();
  }

  function tick(now: number) {
    for (const f of [...flying]) {
      const el = target(f.tile);
      // Used before it landed.
      if (!el) { f.el.remove(); flying = flying.filter(x => x !== f); mark(); continue; }
      const p = Math.min(1, Math.max(0, (now - f.start) / f.time));
      if (p === 1) { land(f); continue; }
      const to = middle(el), q = p * p * (3 - 2 * p), size = f.from.size + (to.size - f.from.size) * q;
      const lift = Math.sin(p * Math.PI) * (f.earned ? 46 : 14);
      f.el.style.transform = `translate(${f.from.x + (to.x - f.from.x) * q}px,${f.from.y + (to.y - f.from.y) * q - lift}px) translate(-50%,-50%) scale(${size / 50 * (f.earned ? 1 + 0.25 * Math.sin(p * Math.PI) : 1)})`;
    }
    frame = flying.length ? requestAnimationFrame(tick) : 0;
  }

  /** Earned tiles wait a moment on the equation they solved, then leave one after another. */
  function fly(list: Flight[]) {
    if (!list.length) return;
    const now = performance.now();
    if (still.matches) { for (const f of list) landed.set(f.tile, now); mark(); return; }
    let turn = 0;
    for (const f of list) {
      const holder = document.createElement('div');
      holder.innerHTML = tileHtml(f.tile, 'tabindex="-1" aria-hidden="true"', '');
      const el = holder.firstElementChild as HTMLElement;
      el.classList.add('flying');
      if (f.earned) el.classList.add('earned');
      el.style.transform = `translate(${f.from.x}px,${f.from.y}px) translate(-50%,-50%) scale(${f.from.size / 50})`;
      document.body.append(el);
      flying.push({ ...f, el, start: now + (f.earned ? 350 + 110 * turn++ : 0), time: f.earned ? 600 : 260 });
    }
    mark();
    frame ||= requestAnimationFrame(tick);
  }

  function clear() { flying.forEach(f => f.el.remove()); flying = []; landed.clear(); mark(); }
  return { fly, mark, clear };
}
