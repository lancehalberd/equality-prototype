/**
 * Works out room sizes and positions, so a level can be written as rooms on a grid.
 * Widths are estimates of what style.css draws, on the generous side.
 */
import { tileKind, type Tile } from '../math/expr.ts';
import { parseEquation } from './equation.ts';
import type { Door, Level, Room } from './types.ts';

/** A room by grid position, [column, row], in place of map pixels. */
export type RoomPlan = Omit<Room, 'x' | 'y' | 'w' | 'h'> & { cell: [column: number, row: number]; /** Aim for this width and stack the contents, in place of the usual shape. */ narrow?: number };
export type LevelPlan = Omit<Level, 'rooms'> & { rooms: RoomPlan[] };

const isPicture = (t: Tile) => tileKind(t) === 'picture';
const tileW = (t: Tile) => isPicture(t) ? 66 : Math.max(42, 14 + t.length * 14);
function equationW(text: string): number {
  const eq = parseEquation(text);
  const cells = eq.cells.reduce((w, c) => w + 5 + ('fixed' in c ? isPicture(c.fixed) ? 64 : Math.max(20, c.fixed.length * 14) : c.initial ? tileW(c.initial) : 42), 0);
  return cells + eq.relations.length * 25;
}
const doorW = (d: Door) => Math.max(110, equationW(d.eq) + (d.stays ? 38 : 30));

type Box = [w: number, h: number];
function contents(r: RoomPlan): Box[] {
  return [
    ...(r.clues?.length ? [[Math.max(...r.clues.map(equationW)) + 40, r.clues.length * 62 + 24] as Box] : []),
    ...(r.chests ?? []).map((c): Box => [Math.max(158, equationW(c.eq) + 34, c.tiles.length * 36 + 36), c.riddle ? 146 : 134]),
    ...(r.vaults ?? []).map((v): Box => [Math.max(310, equationW(v.eq) + 40), 90]),
    ...(r.lamps ?? []).map((v): Box => [Math.max(170, equationW(v.eq) + 34), 140]),
    ...(r.starChests ?? []).map((c): Box => [Math.max(120, c.stars * 26 + 34, c.tiles.length * 36 + 36), 104]),
    ...(r.portals ?? []).map((): Box => [118, 134]),
    ...(r.goal ? [[80, 90] as Box] : []),
  ];
}
/** Height needed when the contents wrap within a width, as flex rows do. */
function heightFor(boxes: Box[], inner: number): number {
  let h = 0, x = 0, tall = 0;
  for (const [w, bh] of boxes) {
    if (x && x + 14 + w > inner) { h += tall + 20; x = 0; tall = 0; }
    x += (x ? 14 : 0) + w; tall = Math.max(tall, bh);
  }
  return h + tall;
}
/** Loose tiles, in as many rows as it takes to fit a width. */
function looseTiles(tiles: Tile[], inner: number): Box[] {
  if (!tiles.length) return [];
  const high = tiles.some(isPicture) ? 60 : 46;
  let rows = 1, x = 0, widest = 0;
  for (const t of tiles) {
    if (x && x + 10 + tileW(t) > inner) { rows++; x = 0; }
    x += (x ? 10 : 0) + tileW(t); widest = Math.max(widest, x);
  }
  return [[widest, rows * (high + 10) - 10]];
}
function sizeOf(r: RoomPlan, atLeast: number): Box {
  const rest = contents(r), side = 76, top = r.name ? 40 : 22;
  const loose = looseTiles(r.tiles ?? [], r.narrow ? Math.max(r.narrow - side, atLeast - side, ...rest.map(b => b[0])) : Infinity);
  const boxes = [...loose, ...rest];
  let best: Box = [0, 0], cost = Infinity;
  const least = Math.max(210, atLeast, side + Math.max(0, ...boxes.map(b => b[0])));
  if (r.narrow) { const w = Math.max(least, r.narrow); return [w, Math.max(130, heightFor(boxes, w - side) + top)]; }
  for (let w = least; w <= 1000; w += 10) {
    const h = Math.max(130, heightFor(boxes, w - side) + top), c = w * h * (1 + Math.abs(Math.log(w / h / 1.7)) / 3);
    if (c < cost) { cost = c; best = [w, h]; }
  }
  return best;
}

export function arrange(plan: LevelPlan): Level {
  const { rooms } = plan, at = (id: string) => rooms.find(r => r.id === id)!.cell;
  const cols = 1 + Math.max(...rooms.map(r => r.cell[0])), rows = 1 + Math.max(...rooms.map(r => r.cell[1]));
  const colW = Array<number>(cols).fill(0), rowH = Array<number>(rows).fill(0), gapX = Array<number>(cols).fill(50), gapY = Array<number>(rows).fill(50);
  for (const d of plan.doors) {
    const a = at(d.a), b = at(d.b), dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]);
    if (dx + dy !== 1) throw new Error(`${plan.id}: rooms ${d.a} and ${d.b} are not side by side`);
    if (dx) { const c = Math.min(a[0], b[0]); gapX[c] = Math.max(gapX[c]!, doorW(d) + 34); }
    else { const r = Math.min(a[1], b[1]); gapY[r] = Math.max(gapY[r]!, d.stays ? 112 : 104); colW[a[0]] = Math.max(colW[a[0]]!, doorW(d) - 30); }
  }
  for (const r of rooms) {
    const [w, h] = sizeOf(r, colW[r.cell[0]]!);
    colW[r.cell[0]] = Math.max(colW[r.cell[0]]!, w); rowH[r.cell[1]] = Math.max(rowH[r.cell[1]]!, h);
  }
  const before = (size: number[], gap: number[], n: number) => size.slice(0, n).reduce((s, v, i) => s + v + gap[i]!, 0);
  const [c, r] = at(plan.start), taken = (x: number) => rooms.some(o => o.cell[0] === x && o.cell[1] === r);
  if (!plan.entrance && taken(c - 1) && taken(c + 1)) throw new Error(`${plan.id}: no free wall for the way out`);
  return {
    ...plan,
    entrance: plan.entrance ?? (taken(c - 1) ? 'right' : 'left'),
    rooms: rooms.map(({ cell, narrow: _, ...room }) => ({
      ...room, x: before(colW, gapX, cell[0]), y: before(rowH, gapY, cell[1]), w: colW[cell[0]]!, h: rowH[cell[1]]!,
    })),
  };
}

/** The rooms from the finish back along the doors, or null if the way branches. */
function inLine(l: Level): string[] | null {
  const line = [l.rooms.find(r => r.goal)!.id];
  for (;;) {
    const next = l.doors.flatMap(d => (d.a === line.at(-1) ? d.b : d.b === line.at(-1) ? d.a : [])).filter(id => !line.includes(id));
    if (next.length > 1) return null;
    if (!next.length) return line.length === l.rooms.length ? line : null;
    line.push(next[0]!);
  }
}

const stood = new WeakMap<Level, Level>();
/**
 * The same level for a screen that is taller than it is wide. Rooms stand in one column with the
 * finish at the top, so that the player starts near their thumbs and only scrolls up and down.
 */
export function upright(l: Level): Level {
  const known = stood.get(l);
  if (known) return known;
  const line = l.upright ? null : inLine(l);
  if (!l.upright && !line) throw new Error(`${l.id}: the rooms branch, so say where they go with "upright"`);
  const cellOf = (id: string): [number, number] => (line ? [0, line.indexOf(id)] : l.upright![id]!);
  const { entrance: _, ...rest } = l;
  const out = arrange({ ...rest, rooms: l.rooms.map(({ x, y, w, h, ...r }) => ({ ...r, cell: cellOf(r.id), narrow: line ? 380 : 340 })) });
  stood.set(l, out);
  return out;
}
