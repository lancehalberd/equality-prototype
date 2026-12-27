/**
 * The puzzle rules, as pure functions on plain data: no drawing and no input.
 *
 * Every tile move can be reversed by another, and things that open for good only ever
 * add tiles and ways to go, so a level can never become unwinnable. The exception is a star
 * chest, which uses up its stars: hubs need spare stars at every point, and a test checks that.
 */
import { isHidden, isSettable, STAR, tileFor, tileKind, tileValue, type Tile } from '../math/expr.ts';
import { equal, format, type Value } from '../math/value.ts';
import type { Level } from './types.ts';
import { parseEquation, check, isFramed, settable, solveFor, type Equation, type Result, type Settings, type Side } from './equation.ts';
import { reachableRooms, route, standingRooms } from './access.ts';

export interface State {
  /** The room the player is standing in. */
  at: string;
  inventory: Tile[];
  /** Loose tiles already collected, as "room:index". */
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
export const forgesOf = (level: Level) => level.rooms.flatMap(r => r.forges ?? []);
export const starChestsOf = (level: Level) => level.rooms.flatMap(r => r.starChests ?? []);
export const settersOf = (level: Level) => level.rooms.flatMap(r => r.setters ?? []);
const puzzleDoors = (level: Level) => level.doors.filter(d => !d.stars);
export const equationIds = (level: Level) => [...puzzleDoors(level), ...vaultsOf(level), ...chestsOf(level), ...lampsOf(level), ...forgesOf(level), ...settersOf(level)].map(e => e.id);
export function equationOf(level: Level, id: string): { eq: Equation; vault: boolean; forge: boolean } {
  const v = vaultsOf(level).find(x => x.id === id), f = forgesOf(level).find(x => x.id === id);
  const e = v ?? f ?? [...level.doors, ...chestsOf(level), ...lampsOf(level), ...settersOf(level)].find(x => x.id === id);
  if (!e) throw new Error(`No equation "${id}" in ${level.id}`);
  return { eq: parseEquation(e.eq), vault: !!v, forge: !!f };
}

export function newState(level: Level, extra: Tile[] = []): State {
  const s: State = { at: level.start, inventory: [...extra], picked: [], slots: {}, freeSide: {}, opened: {}, seen: [] };
  for (const d of [...puzzleDoors(level), ...chestsOf(level), ...lampsOf(level), ...forgesOf(level), ...settersOf(level)]) s.slots[d.id] = [...parseEquation(d.eq).initial];
  for (const v of vaultsOf(level)) {
    const eq = parseEquation(v.eq);
    s.slots[v.id] = [...eq.initial];
    // A vault starts with one full side; the other side is the one to fill.
    const emptyAt = eq.initial.findIndex(t => t === null);
    s.freeSide[v.id] = emptyAt < 0 ? null : eq.slotSides[emptyAt]!;
  }
  return settle(level, s);
}

const NOTHING: Settings = {}, worked = new WeakMap<State['slots'], Settings>();
/** What each letter that the player sets is worth right now. One setter can use another's letter, but not in a circle. */
export function settings(level: Level, s: State): Settings {
  const setters = settersOf(level);
  if (!setters.length) return NOTHING;
  const hit = worked.get(s.slots);
  if (hit) return hit;
  const set: Record<Tile, Tile | null> = {}, busy = new Set<string>();
  const work = (letter: string): Tile | null => {
    const own = `${letter}:?`, by = setters.find(x => x.sets === letter);
    if (own in set) return set[own]!;
    if (!by || busy.has(letter)) return null;
    busy.add(letter);
    const eq = parseEquation(by.eq), row = s.slots[by.id]!, others: Record<Tile, Tile | null> = {};
    let known = true;
    for (const t of settable(eq, row)) if (t !== own) { others[t] = work(t[0]!); known &&= !!others[t]; }
    return set[own] = known ? solveFor(eq, row, letter, others) : null;
  };
  for (const x of setters) work(x.sets);
  worked.set(s.slots, set);
  return set;
}
export const result = (level: Level, s: State, id: string): Result => check(equationOf(level, id).eq, s.slots[id]!, settings(level, s));
export const isOpen = (level: Level, s: State, doorId: string) => doorId in s.opened || (doorId in s.slots && result(level, s, doorId).solved);
/** Every star won in a hub so far: the ones left, and the ones spent on chests. */
export const starsWon = (level: Level, s: State) => s.inventory.filter(t => t === STAR).length + starChestsOf(level).reduce((n, c) => n + (c.id in s.opened ? c.stars : 0), 0);

/** Brings the lasting effects up to date after a change: things opened for good, rooms seen, and their loose tiles collected. */
export function settle(level: Level, s: State): State {
  for (const d of level.doors) if (d.stars && !(d.id in s.opened) && starsWon(level, s) >= d.stars) s = { ...s, opened: { ...s.opened, [d.id]: [] } };
  for (const e of [...puzzleDoors(level).filter(d => d.stays), ...chestsOf(level)]) {
    if (e.id in s.opened || !result(level, s, e.id).solved) continue;
    const used = s.slots[e.id]!, inside = 'tiles' in e ? e.tiles : [];
    s = {
      ...s,
      inventory: [...s.inventory, ...used.filter(t => t !== null), ...inside],
      slots: { ...s.slots, [e.id]: used.map(() => null) },
      opened: { ...s.opened, [e.id]: used },
    };
  }
  const near = reachableRooms(level, s), seen = new Set([...s.seen, ...near]);
  if (seen.size !== s.seen.length) s = { ...s, seen: [...seen] };
  // Holding a tile never hurts, so there is nothing for the player to decide.
  const found = level.rooms.filter(r => near.has(r.id)).flatMap(r => (r.tiles ?? []).map((tile, i) => ({ tile, key: `${r.id}:${i}` }))).filter(f => !s.picked.includes(f.key));
  return found.length ? { ...s, picked: [...s.picked, ...found.map(f => f.key)], inventory: [...s.inventory, ...found.map(f => f.tile)] } : s;
}

/** What a forge makes from the tiles on its left. A number alone makes nothing: there has to be something to work out. */
export function made(eq: Equation, row: readonly (Tile | null)[]): Value | null {
  const works = isFramed(eq, 'L') ? row.some((t, i) => t && eq.slotSides[i] === 'L') : row.some((t, i) => t && eq.slotSides[i] === 'L' && tileKind(t) === 'operator' && t !== '(' && t !== ')');
  return (works && check(eq, row).of.L?.value) || null;
}
/** The value a forge is waiting to get back before it lets go of its tiles, or null if it isn't. */
export function owed(level: Level, s: State, id: string): Value | null {
  const { eq, forge } = equationOf(level, id), row = s.slots[id]!;
  return forge && !row[row.length - 1] ? made(eq, row) : null;
}
/** Whether a space is the one where a forge puts what it makes. */
export const isOutput = (level: Level, id: string, slot: number) => { const { eq, forge } = equationOf(level, id); return forge && eq.slotSides[slot] === 'R'; };
/** A tile that would settle what a forge is owed. */
export const settles = (t: Tile, due: Value) => t !== STAR && tileKind(t) !== 'operator' && !isHidden(t) && equal(tileValue(t), due);

export const isDone = (level: Level, s: State) => !!level.rooms.find(r => r.id === s.at)?.goal;

export function walk(level: Level, s: State, to: string): Outcome {
  return route(level, s, to) ? { ok: true, state: { ...s, at: to } } : no('No open door leads there');
}

/** Why a space cannot be changed right now, or null when it can. */
export function lockedReason(level: Level, s: State, id: string, slot: number): string | null {
  if (!standingRooms(level, id).includes(s.at)) return 'You can’t reach that from this side';
  if (id in s.opened) return 'That is already open for good';
  const { eq, vault, forge } = equationOf(level, id);
  if (forge) {
    const due = owed(level, s, id), out = eq.slotSides[slot] === 'R';
    if (due && !out) return `Bring back ${format(due)} to free these tiles`;
    if (out && !due && !s.slots[id]![slot]) return 'The forge fills that space itself';
  }
  const free = s.freeSide[id];
  if (vault && free && free !== eq.slotSides[slot]) return 'That side is locked until both sides are equal';
  return null;
}

/** Writes new contents for an equation. `slot` is any space that changed, to know which side of a vault is in use. */
function withRow(level: Level, s: State, id: string, row: (Tile | null)[], slot: number, inventory: Tile[]): State {
  const { eq, vault, forge } = equationOf(level, id);
  if (forge && eq.slotSides[slot] === 'L') { const v = made(eq, row); row = row.with(-1, v && tileFor(v)); }
  const next: State = { ...s, inventory, slots: { ...s.slots, [id]: row } };
  if (vault) next.freeSide = { ...s.freeSide, [id]: check(eq, row).solved ? null : eq.slotSides[slot]! };
  return settle(level, next);
}

export function place(level: Level, s: State, tile: Tile, id: string, slot: number): Outcome {
  if (tile === STAR) return no('Stars don’t go in equations');
  const why = lockedReason(level, s, id, slot);
  if (why) return no(why);
  if (equationOf(level, id).forge) {
    if (isHidden(tile)) return no(`${tileKind(tile) === 'letter' ? 'Letters' : 'Pictures'} don’t go in a forge`);
    const due = owed(level, s, id);
    if (isOutput(level, id, slot) && !due) return no('The forge fills that space itself');
    if (due && !settles(tile, due)) return no(`The forge needs ${format(due)} back`);
  }
  // The value on one side of a vault can't be left to change once the other side has been emptied.
  if (isSettable(tile) && equationOf(level, id).vault) return no('A letter you can set doesn’t go in a vault');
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
  const row = s.slots[id]!, tile = row[from], { eq, vault, forge } = equationOf(level, id);
  if (!tile) return no('That space is empty');
  const why = lockedReason(level, s, id, from) ?? lockedReason(level, s, id, to);
  if (why) return no(why);
  if (forge && eq.slotSides[from] !== eq.slotSides[to]) return no('A forge can’t use what it makes');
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
