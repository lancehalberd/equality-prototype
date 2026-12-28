/**
 * Works out room sizes and positions, so a level can be written as rooms on a grid.
 * Sizes match what style.css draws, on the generous side. Each thing in a room is drawn inside the
 * box it is given here, so that nothing moves as the player fills, opens or empties things.
 */
import { ENTRIES, tileKind, written, type Tile } from '../math/expr.ts';
import { isTall, parseEquation } from './equation.ts';
import type { Door, Level, Room } from './types.ts';

/** A room by grid position, [column, row], in place of map pixels. */
export type RoomPlan = Omit<Room, 'x' | 'y' | 'w' | 'h'> & { cell: [column: number, row: number]; /** Aim for this width and stack the contents, in place of the usual shape. */ narrow?: number };
export type LevelPlan = Omit<Level, 'rooms'> & { rooms: RoomPlan[] };

const isPicture = (t: Tile) => tileKind(t) === 'picture';
/** Every space in a level is this wide, whatever is in it, so that filling one never moves anything. */
export const slotSize = (rooms: readonly Pick<Room, 'tiles'>[]) => (rooms.some(r => r.tiles?.some(isPicture)) ? 58 : 42);
type Box = [w: number, h: number];
/**
 * The space an equation takes, on one line or stacked. Stacked, each side has a row of its own, with
 * the sign at the start of the next: "_ _ _" over "= 10". A row with nothing to fill in is shorter.
 */
const carved = (t: Tile) => (isPicture(t) ? 64 : t === 'd/dx(' || t === 'sin(' || t === 'cos(' ? 52 : t === 'dx' ? 30 : t === '∫' ? 30 : t === 'det(' ? 8 : t === 'disc(' ? 52 : t in ENTRIES ? 58 : tileKind(t) === 'function' ? Math.max(20, written(t).length * 12) : Math.max(20, t.replace(/:.*/, '').length * 14));
export function equationSize(text: string, slot: number, stacked: boolean): Box {
  const eq = parseEquation(text);
  const rows = eq.sides.map((side, i): Box => {
    const cells = eq.cells.filter(c => c.side === side), tall = cells.some(c => !('fixed' in c) || isPicture(c.fixed));
    if (isTall(eq, side)) {
      // Limits stand one above the other, and so do the rows of a determinant.
      const entries = cells.filter(c => c.entry).length, wide = (i ? 25 : 0) + cells.reduce((w, c) => w + (c.entry ? 0 : 5 + (!('fixed' in c) ? slot : carved(c.fixed))), 0) + Math.ceil(entries / 2) * (slot + 5);
      return [wide, slot * 2 + 5];
    }
    return [(i ? 25 : 0) + cells.reduce((w, c) => w + 5 + (!('fixed' in c) ? slot : carved(c.fixed)), 0), tall ? slot : 30];
  });
  return stacked ? [Math.max(...rows.map(r => r[0])), rows.reduce((h, r) => h + r[1], 0) + 5 * (rows.length - 1)] : [rows.reduce((w, r) => w + r[0], 0), Math.max(slot, ...rows.map(r => r[1]))];
}
export const doorSize = (d: Door, slot: number, stacked: boolean): Box => {
  if (d.stars) return [128, slot + 31];
  const [w, h] = equationSize(d.eq, slot, stacked);
  return [Math.max(stacked ? 96 : 110, w + (d.stays ? 38 : 30)), h + 31];
};
/** Whether an equation in this room is too wide for one line. */
export const stacks = (r: Pick<Room, 'fits'>, eq: string, slot: number) => !!r.fits && equationSize(eq, slot, false)[0] > r.fits;

type Contents = Omit<Room, 'x' | 'y' | 'w' | 'h'>;
/** Everything in a room that needs a place of its own, by id. Loose tiles don't: see `floorSpot`. */
function contents(r: Contents, slot: number): [id: string, box: Box][] {
  const size = (eq: string) => equationSize(eq, slot, stacks(r, eq, slot));
  /** A box around an equation: at least so wide, with this much room beside and above it. */
  const around = (eq: string, least: number, side: number, over: number): Box => { const [w, h] = size(eq); return [Math.max(least, w + side), h + over]; };
  return [
    ...(r.clues?.length ? [['clues', [Math.max(...r.clues.map(c => equationSize(c, slot, false)[0])) + 40, r.clues.length * 62 + 24]] as [string, Box]] : []),
    ...(r.chests ?? []).map((c): [string, Box] => [c.id, around(c.eq, Math.max(166, c.tiles.length * 36 + 44), 34, 92)]),
    ...(r.vaults ?? []).map((v): [string, Box] => [v.id, around(v.eq, 310, 48, 54)]),
    ...(r.lamps ?? []).map((v): [string, Box] => [v.id, around(v.eq, 170, 34, 98)]),
    ...(r.forges ?? []).map((f): [string, Box] => [f.id, around(f.eq, 0, 76, 60)]),
    ...(r.setters ?? []).map((v): [string, Box] => [v.id, around(v.eq, 130, 34, 56)]),
    ...(r.portals ?? []).map((p): [string, Box] => [p, [118, 134]]),
    ...(r.starChests ?? []).map((c): [string, Box] => [c.id, [Math.max(120, c.stars * 26 + 34, c.tiles.length * 36 + 44), 104]]),
    ...(r.goal ? [['goal', [92, 112]] as [string, Box]] : []),
  ];
}
const GAP = 14, DOWN = 20, LEFT = 62, RIGHT = 14;
/** Splits boxes into centred rows that fit a width. */
function rowsOf<T extends { box: Box }>(list: T[], inner: number): { items: T[]; w: number; h: number }[] {
  const rows: { items: T[]; w: number; h: number }[] = [];
  for (const b of list) {
    const last = rows.at(-1);
    if (last && last.w + GAP + b.box[0] <= inner) { last.items.push(b); last.w += GAP + b.box[0]; last.h = Math.max(last.h, b.box[1]); }
    else rows.push({ items: [b], w: b.box[0], h: b.box[1] });
  }
  return rows;
}
const heightOf = (rows: { h: number }[]) => rows.reduce((h, r) => h + r.h, 0) + DOWN * Math.max(0, rows.length - 1);
const topOf = (r: Pick<Room, 'name'>) => (r.name ? 28 : 10);
function sizeOf(r: RoomPlan & Pick<Room, 'fits'>, atLeast: number, slot: number): Box {
  const list = contents(r, slot).map(([, box]) => ({ box })), side = LEFT + RIGHT, over = topOf(r) + 12;
  const least = Math.max(210, atLeast, side + Math.max(0, ...list.map(b => b.box[0])));
  if (r.narrow) { const w = Math.max(least, r.narrow); return [w, Math.max(130, heightOf(rowsOf(list, w - side)) + over)]; }
  let best: Box = [0, 0], cost = Infinity;
  for (let w = least; w <= 1000; w += 10) {
    const h = Math.max(130, heightOf(rowsOf(list, w - side)) + over), c = w * h * (1 + Math.abs(Math.log(w / h / 1.7)) / 3);
    if (c < cost) { cost = c; best = [w, h]; }
  }
  return best;
}

export interface Spot { x: number; y: number; w: number; h: number }
/** Where each thing in a room goes, from the room's corner. It depends only on the level, never on the state of play. */
export function spotsIn(room: Room, slot: number): Map<string, Spot> {
  const rows = rowsOf(contents(room, slot).map(([id, box]) => ({ id, box })), room.w - LEFT - RIGHT), out = new Map<string, Spot>();
  const top = topOf(room);
  let y = top + Math.max(0, (room.h - 8 - top - heightOf(rows)) / 2);
  for (const row of rows) {
    let x = LEFT + Math.max(0, (room.w - LEFT - RIGHT - row.w) / 2);
    for (const { id, box: [w, h] } of row.items) { out.set(id, { x, y: y + (row.h - h) / 2, w, h }); x += w + GAP; }
    y += row.h + DOWN;
  }
  return out;
}
/** Where a loose tile lies: along the floor from the bottom left, beside where the player stands. */
export const floorSpot = (room: Room, index: number) => {
  const across = Math.max(1, Math.floor((room.w - LEFT - 6) / 50));
  return { x: room.x + LEFT + 21 + (index % across) * 50, y: room.y + room.h - 30 - Math.floor(index / across) * 50 };
};

export function arrange(plan: LevelPlan): Level {
  const slot = slotSize(plan.rooms);
  const rooms = plan.rooms.map(r => (r.narrow ? { ...r, fits: r.narrow - LEFT - RIGHT - 34 } : r)), at = (id: string) => rooms.find(r => r.id === id)!.cell;
  const cols = 1 + Math.max(...rooms.map(r => r.cell[0])), rows = 1 + Math.max(...rooms.map(r => r.cell[1]));
  const colW = Array<number>(cols).fill(0), rowH = Array<number>(rows).fill(0), gapX = Array<number>(cols).fill(50), gapY = Array<number>(rows).fill(50);
  for (const d of plan.doors) {
    const a = at(d.a), b = at(d.b), dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]);
    if (dx + dy !== 1) throw new Error(`${plan.id}: rooms ${d.a} and ${d.b} are not side by side`);
    if (dx) {
      const c = Math.min(a[0], b[0]), [w, h] = doorSize(d, slot, true);
      gapX[c] = Math.max(gapX[c]!, w + 34); rowH[a[1]] = Math.max(rowH[a[1]]!, h + 14);
    }
    else {
      const r = Math.min(a[1], b[1]), [w, h] = doorSize(d, slot, false);
      gapY[r] = Math.max(gapY[r]!, h + (d.stays ? 39 : 31)); colW[a[0]] = Math.max(colW[a[0]]!, w - 30);
    }
  }
  for (const r of rooms) {
    const [w, h] = sizeOf(r, colW[r.cell[0]]!, slot);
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
  const out = arrange({ ...rest, rooms: l.rooms.map(({ x, y, w, h, fits, ...r }) => ({ ...r, cell: cellOf(r.id), narrow: line ? 380 : 340 })) });
  stood.set(l, out);
  return out;
}
