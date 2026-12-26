/**
 * The puzzle rules, as pure functions on plain data: no drawing and no input.
 *
 * Every tile move can be reversed by another, and things that open for good only ever
 * add tiles and ways to go, so a level can never become unwinnable. The exception is a star
 * chest, which uses up its stars: hubs need spare stars at every point, and a test checks that.
 */
import { STAR, type Tile } from '../math/expr.ts';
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
  /** Chests and doors opened for good, with the tiles that solved them. */
  opened: Record<string, (Tile | null)[]>;
  /** Rooms the player has seen inside. They stay on the map after a door closes. */
  seen: string[];
}

export type Outcome = { ok: true; state: State } | { ok: false; why: string };
const no = (why: string): Outcome => ({ ok: false, why });

export const vaultsOf = (level: Level) => level.rooms.flatMap(r => r.vaults ?? []);
export const chestsOf = (level: Level) => level.rooms.flatMap(r => r.chests ?? []);
export const lampsOf = (level: Level) => level.rooms.flatMap(r => r.lamps ?? []);
export const starChestsOf = (level: Level) => level.rooms.flatMap(r => r.starChests ?? []);
export const equationIds = (level: Level) => [...level.doors, ...vaultsOf(level), ...chestsOf(level), ...lampsOf(level)].map(e => e.id);
export function equationOf(level: Level, id: string): { eq: Equation; vault: boolean } {
  const v = vaultsOf(level).find(x => x.id === id);
  const e = v ?? [...level.doors, ...chestsOf(level), ...lampsOf(level)].find(x => x.id === id);
  if (!e) throw new Error(`No equation "${id}" in ${level.id}`);
  return { eq: parseEquation(e.eq), vault: !!v };
}

export function newState(level: Level, extra: Tile[] = []): State {
  const s: State = { at: level.start, inventory: [...extra], picked: [], slots: {}, freeSide: {}, opened: {}, seen: [] };
  for (const d of [...level.doors, ...chestsOf(level), ...lampsOf(level)]) s.slots[d.id] = [...parseEquation(d.eq).initial];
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
export const isOpen = (level: Level, s: State, doorId: string) => doorId in s.opened || result(level, s, doorId).solved;

/** Brings the lasting effects up to date after a change: things opened for good, and rooms seen. */
export function settle(level: Level, s: State): State {
  for (const e of [...level.doors.filter(d => d.stays), ...chestsOf(level)]) {
    if (e.id in s.opened || !result(level, s, e.id).solved) continue;
    const used = s.slots[e.id]!, inside = 'tiles' in e ? e.tiles : [];
    s = {
      ...s,
      inventory: [...s.inventory, ...used.filter(t => t !== null), ...inside],
      slots: { ...s.slots, [e.id]: used.map(() => null) },
      opened: { ...s.opened, [e.id]: used },
    };
  }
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
  if (id in s.opened) return 'That is already open for good';
  const { eq, vault } = equationOf(level, id);
  const free = s.freeSide[id];
  if (vault && free && free !== eq.slotSides[slot]) return 'That side is locked until both sides are equal';
  return null;
}

/** Writes new contents for an equation. `slot` is any space that changed, to know which side of a vault is in use. */
function withRow(level: Level, s: State, id: string, row: (Tile | null)[], slot: number, inventory: Tile[]): State {
  const { eq, vault } = equationOf(level, id);
  const next: State = { ...s, inventory, slots: { ...s.slots, [id]: row } };
  if (vault) next.freeSide = { ...s.freeSide, [id]: check(eq, row).solved ? null : eq.slotSides[slot]! };
  return settle(level, next);
}

export function place(level: Level, s: State, tile: Tile, id: string, slot: number): Outcome {
  if (tile === STAR) return no('Stars don’t go in equations');
  const why = lockedReason(level, s, id, slot);
  if (why) return no(why);
  const at = s.inventory.lastIndexOf(tile);
  if (at < 0) return no('You don’t have that tile');
  const inv = s.inventory.toSpliced(at, 1), old = s.slots[id]![slot];
  if (old) inv.push(old);
  return { ok: true, state: withRow(level, s, id, s.slots[id]!.with(slot, tile), slot, inv) };
}

export function take(level: Level, s: State, id: string, slot: number): Outcome {
  const tile = s.slots[id]![slot];
  if (!tile) return no('That space is empty');
  const why = lockedReason(level, s, id, slot);
  if (why) return no(why);
  return { ok: true, state: withRow(level, s, id, s.slots[id]!.with(slot, null), slot, [...s.inventory, tile]) };
}

/**
 * Moves a tile to another space of the same equation; a tile already there trades places with it.
 * Done in one go, so the half-finished row in between never counts as an answer.
 */
export function shift(level: Level, s: State, id: string, from: number, to: number): Outcome {
  const row = s.slots[id]!, tile = row[from], { eq, vault } = equationOf(level, id);
  if (!tile) return no('That space is empty');
  const why = lockedReason(level, s, id, from) ?? lockedReason(level, s, id, to);
  if (why) return no(why);
  if (vault && eq.slotSides[from] !== eq.slotSides[to]) return no('Only one side can be changed at a time');
  return { ok: true, state: withRow(level, s, id, row.with(from, row[to]!).with(to, tile), to, s.inventory) };
}

/** Spends stars on a star chest. Unlike other chests, it keeps what was put in. */
export function openStarChest(level: Level, s: State, id: string): Outcome {
  const room = level.rooms.find(r => r.starChests?.some(c => c.id === id)), chest = room?.starChests?.find(c => c.id === id);
  if (!room || !chest || id in s.opened) return no('Nothing there');
  if (s.at !== room.id) return no('You are not in that room');
  const have = s.inventory.filter(t => t === STAR).length, short = chest.stars - have;
  if (short > 0) return no(`You need ${short} more ${short === 1 ? 'star' : 'stars'} for that chest`);
  let left = chest.stars;
  const kept = s.inventory.filter(t => t !== STAR || left-- <= 0);
  return { ok: true, state: { ...s, inventory: [...kept, ...chest.tiles], opened: { ...s.opened, [id]: [] } } };
}
