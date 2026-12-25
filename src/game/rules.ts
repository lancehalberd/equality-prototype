/**
 * The puzzle rules, as pure functions on plain data: no drawing and no input.
 *
 * Every tile move can be reversed by another, and doors that open for good only ever add
 * ways to go, so a level can never become unwinnable.
 */
import type { Tile } from '../math/expr.ts';
import type { Level } from './types.ts';
import { parseEquation, check, type Equation, type Result, type Side } from './equation.ts';
import { reachableRooms, route, standingRooms } from './access.ts';

export interface State {
  /** The room the player is standing in. */
  at: string;
  inventory: Tile[];
  /** Loose tiles already picked up, as "room:index". */
  picked: string[];
  /** Contents of the spaces of each equation. */
  slots: Record<string, (Tile | null)[]>;
  /** For an unbalanced vault, the one side that can be changed. null means balanced. */
  freeSide: Record<string, Side | null>;
  /** Doors that have been opened for good. */
  opened: string[];
  /** Rooms the player has seen inside. They stay on the map after a door closes. */
  seen: string[];
}

export type Outcome = { ok: true; state: State } | { ok: false; why: string };
const no = (why: string): Outcome => ({ ok: false, why });

export const vaultsOf = (level: Level) => level.rooms.flatMap(r => r.vaults ?? []);
export function equationOf(level: Level, id: string): { eq: Equation; vault: boolean } {
  const v = vaultsOf(level).find(x => x.id === id);
  const e = v ?? level.doors.find(x => x.id === id);
  if (!e) throw new Error(`No equation "${id}" in ${level.id}`);
  return { eq: parseEquation(e.eq), vault: !!v };
}

export function newState(level: Level, extra: Tile[] = []): State {
  const s: State = { at: level.start, inventory: [...extra], picked: [], slots: {}, freeSide: {}, opened: [], seen: [] };
  for (const d of level.doors) s.slots[d.id] = [...parseEquation(d.eq).initial];
  for (const v of vaultsOf(level)) {
    const eq = parseEquation(v.eq);
    s.slots[v.id] = [...eq.initial];
    // A vault starts with one full side; the other side is the one to fill.
    const emptyAt = eq.initial.findIndex(t => t === null);
    s.freeSide[v.id] = emptyAt < 0 ? null : eq.slotSides[emptyAt]!;
  }
  return settle(level, s);
}

export const result = (level: Level, s: State, id: string): Result => check(equationOf(level, id).eq, s.slots[id]!);
export const isOpen = (level: Level, s: State, doorId: string) => s.opened.includes(doorId) || result(level, s, doorId).solved;

/** Brings the lasting effects up to date after a change: doors opened for good, and rooms seen. */
export function settle(level: Level, s: State): State {
  const latched = level.doors.filter(d => d.stays && !s.opened.includes(d.id) && isOpen(level, s, d.id)).map(d => d.id);
  if (latched.length) s = { ...s, opened: [...s.opened, ...latched] };
  const seen = new Set([...s.seen, ...reachableRooms(level, s)]);
  return seen.size === s.seen.length ? s : { ...s, seen: [...seen] };
}

export const isDone = (level: Level, s: State) => !!level.rooms.find(r => r.id === s.at)?.goal;

export function walk(level: Level, s: State, to: string): Outcome {
  return route(level, s, to) ? { ok: true, state: { ...s, at: to } } : no('No open door leads there');
}

export function pickUp(level: Level, s: State, roomId: string, index: number): Outcome {
  const key = `${roomId}:${index}`, tile = level.rooms.find(r => r.id === roomId)?.tiles?.[index];
  if (!tile || s.picked.includes(key)) return no('Nothing there');
  if (s.at !== roomId) return no('You are not in that room');
  return { ok: true, state: { ...s, picked: [...s.picked, key], inventory: [...s.inventory, tile] } };
}

/** Why a space cannot be changed right now, or null when it can. */
export function lockedReason(level: Level, s: State, id: string, slot: number): string | null {
  if (!standingRooms(level, id).includes(s.at)) return 'You can’t reach that from this side';
  const { eq, vault } = equationOf(level, id);
  const free = s.freeSide[id];
  if (vault && free && free !== eq.slotSides[slot]) return 'That side is locked until both sides are equal';
  return null;
}

function withSlot(level: Level, s: State, id: string, slot: number, tile: Tile | null, inventory: Tile[]): State {
  const { eq, vault } = equationOf(level, id);
  const row = [...s.slots[id]!];
  row[slot] = tile;
  const next: State = { ...s, inventory, slots: { ...s.slots, [id]: row } };
  if (vault) next.freeSide = { ...s.freeSide, [id]: check(eq, row).solved ? null : eq.slotSides[slot]! };
  return settle(level, next);
}

export function place(level: Level, s: State, tile: Tile, id: string, slot: number): Outcome {
  const why = lockedReason(level, s, id, slot);
  if (why) return no(why);
  const at = s.inventory.lastIndexOf(tile);
  if (at < 0) return no('You don’t have that tile');
  const inv = s.inventory.toSpliced(at, 1), old = s.slots[id]![slot];
  if (old) inv.push(old);
  return { ok: true, state: withSlot(level, s, id, slot, tile, inv) };
}

export function take(level: Level, s: State, id: string, slot: number): Outcome {
  const tile = s.slots[id]![slot];
  if (!tile) return no('That space is empty');
  const why = lockedReason(level, s, id, slot);
  if (why) return no(why);
  return { ok: true, state: withSlot(level, s, id, slot, null, [...s.inventory, tile]) };
}

/** Swaps the tiles in two spaces of the same equation. */
export function exchange(level: Level, s: State, id: string, from: number, to: number): Outcome {
  const a = s.slots[id]![from], b = s.slots[id]![to];
  if (!a || !b) return no('That space is empty');
  const out = take(level, s, id, from);
  if (!out.ok) return out;
  const moved = place(level, out.state, a, id, to);
  return moved.ok ? place(level, moved.state, b, id, from) : moved;
}
