/** Which tiles a move adds to the player's tiles, and where on the map each one comes from. */
import type { Tile } from '../math/expr.ts';
import type { Level } from './types.ts';
import type { State } from './rules.ts';

export type Source = { eq: string; slot: number } | { pick: string } | { chest: string; index: number };
/** `earned` marks tiles handed over by something that just opened: a door, a chest, or a room with tiles on its floor. */
export interface Arrival { tile: Tile; from: Source; earned: boolean }

export function arrivals(level: Level, before: State, after: State): Arrival[] {
  const won = Object.keys(after.opened).filter(id => !(id in before.opened));
  // Tiles handed back come first, then what was in the chest.
  const out: Arrival[] = won.flatMap(id => after.opened[id]!.flatMap((tile, slot) => (tile ? [{ tile, from: { eq: id, slot }, earned: true }] : [])));
  for (const b of level.rooms.flatMap(r => [...(r.chests ?? []), ...(r.starChests ?? [])])) {
    if (won.includes(b.id)) b.tiles.forEach((tile, index) => out.push({ tile, from: { chest: b.id, index }, earned: true }));
  }

  // Everything else the player gained was on the floor of a room that opened, or in a space it has now left.
  const count = (list: Tile[], t: Tile) => list.filter(x => x === t).length;
  const gained = new Map<Tile, number>();
  for (const t of new Set(after.inventory)) gained.set(t, count(after.inventory, t) - count(before.inventory, t) - count(out.map(a => a.tile), t));
  const add = (tile: Tile, from: Source, earned = false) => {
    const n = gained.get(tile) ?? 0;
    if (n > 0) { gained.set(tile, n - 1); out.push({ tile, from, earned }); }
  };
  for (const key of after.picked) {
    const [room, i] = key.split(':') as [string, string];
    if (!before.picked.includes(key)) add(level.rooms.find(r => r.id === room)!.tiles![Number(i)]!, { pick: key }, true);
  }
  for (const [eq, row] of Object.entries(before.slots)) {
    const now = won.includes(eq) ? after.opened[eq]! : after.slots[eq]!;
    row.forEach((t, slot) => { if (t && now[slot] !== t) add(t, { eq, slot }); });
  }
  return out;
}
