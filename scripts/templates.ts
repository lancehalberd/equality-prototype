/**
 * Level outlines for the puzzle finder.
 *   #   a random number tile      ?   a random operator tile
 *   ~   a random negative number     %   a random square number
 *   @   a target the finder picks so that some of the tiles can make it
 * In a pinch, write "@ < _ _ _ < @" and the finder picks the whole numbers either side.
 */
import type { Tile } from '../src/math/expr.ts';
import type { Level, Room } from '../src/game/types.ts';

export interface Template {
  /** Largest loose number, largest number held in a vault, and largest target. */
  numbers: number; held: number; most: number;
  /** The smallest target. Above 0 unless this says otherwise. */
  least?: number;
  operators: Tile[];
  /** How many positions to explore before giving up on a candidate. */
  limit?: number;
  /** How many doors, chests or vaults the shortest solution may leave alone. */
  idle?: number;
  /** The most steps that taking every star may need. */
  longest?: number;
  level: Pick<Level, 'start' | 'rooms' | 'doors'>;
}
const at = { x: 0, y: 0, w: 1, h: 1 };
const room = (id: string, r: Partial<Room> = {}): Room => ({ id, ...at, ...r });
const base = { numbers: 9, held: 18, most: 40, operators: ['+', '−', '×', '÷'] };
const end = room('x', { goal: true });

export const TEMPLATES: Record<string, Template> = {
  // One room: two chests and a door that need the same operators.
  chests: { ...base, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '?', '?'], chests: [{ id: 'c1', eq: '_ _ _ = @', tiles: ['#'] }, { id: 'c2', eq: '_ _ _ = @', tiles: ['#'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ = @' }] } },
  // A vault that has to be refilled with something else.
  refill: { ...base, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '?', '#'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }], chests: [{ id: 'c1', eq: '_ _ _ = @', tiles: ['#', '?'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ = @' }] } },
  // A vault, and a door that shuts again.
  shut: { ...base, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '?'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }] }), room('b', { tiles: ['#', '?'], chests: [{ id: 'c1', eq: '_ _ _ = @', tiles: ['#'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = @' }, { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ _ _ = @' }] } },
  // Brackets.
  brackets: { ...base, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '+', '×', '(', ')'], chests: [{ id: 'c1', eq: '_ _ _ _ _ = @', tiles: ['#'] }, { id: 'c2', eq: '_ _ _ _ _ _ _ = @', tiles: ['?'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ _ _ = @' }] } },
  // Pinches.
  pinch: { ...base, operators: ['÷', '−', '+'], level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '÷'], chests: [{ id: 'c1', eq: '@ < _ _ _ < @', tiles: ['?'] }, { id: 'c2', eq: '@ < _ _ _ < @', tiles: ['#'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '@ < _ _ _ _ _ < @' }] } },
  // Two vaults that feed each other.
  chain: { ...base, level: { start: 'a', rooms: [room('a', { tiles: ['#', '?', '#'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }, { id: 'v2', eq: '[#] [?] [#] = _ _ _' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ = @' }] } },
  // A door that shuts behind the player, with a vault on the far side.
  through: { ...base, level: { start: 'a', rooms: [room('a', { tiles: ['#', '?', '#'] }), room('b', { tiles: ['?'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }], chests: [{ id: 'c1', eq: '_ _ _ = @', tiles: ['#'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = @', twoWay: true }, { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ _ _ = @' }] } },
  // A vault, with pinches to feed it.
  squeeze: { ...base, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '÷', '#'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }], chests: [{ id: 'c1', eq: '@ < _ _ _ < @', tiles: ['#', '?'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '@ < _ _ _ _ _ < @' }] } },
  // Everything at once.
  finale: { ...base, limit: 5000, level: { start: 'a', rooms: [room('a', { tiles: ['#', '?', '#'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }], chests: [{ id: 'c1', eq: '@ < _ _ _ < @', tiles: ['(', ')'] }] }), room('b', { vaults: [{ id: 'v2', eq: '[#] [?] [#] = _ _ _' }], chests: [{ id: 'c2', eq: '_ _ _ = @', tiles: ['#'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = @' }, { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ _ _ _ _ = @' }] } },
  // Stars. One lamp that wants the tiles the door wants.
  lamp: { ...base, most: 30, operators: ['+', '−', '×'], level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '#', '#', '?', '?', '?'], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ = @' }] } },
  // Two lamps and a door share one set of tiles.
  lamps: { ...base, most: 40, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '#', '#', '#', '?', '?', '?', '?'], lamps: [{ id: 'l1', eq: '_ _ _ = @' }, { id: 'l2', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ = @' }] } },
  // A lamp whose tiles have to be won from a vault.
  lampvault: { ...base, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '?', '?'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  // A lamp left burning in a room that shuts behind the player, and a star in a chest.
  lampshut: { ...base, limit: 6000, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '?', '?'] }), room('b', { tiles: ['#', '?'], lamps: [{ id: 'l1', eq: '_ _ _ = @' }], chests: [{ id: 'c1', eq: '_ _ _ _ _ = @', tiles: ['★'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = @' }, { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  // Lamps that are pinches.
  lamppinch: { ...base, operators: ['÷', '−', '+', '÷'], level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '#', '#', '#', '?', '?', '÷'], lamps: [{ id: 'l1', eq: '@ < _ _ _ < @' }, { id: 'l2', eq: '@ < _ _ _ < @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  // Three extra stars: two lamps and a chest, with a vault and a door that shuts.
  lampfinale: { ...base, limit: 5000, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '?', '?'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), room('b', { tiles: ['#', '#', '?'], lamps: [{ id: 'l2', eq: '_ _ _ = @' }], chests: [{ id: 'c1', eq: '_ _ _ _ _ = @', tiles: ['★'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = @' }, { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  // Primary Tower, floor 1: + and − only. A door and a lamp; the same with a chest; a door that shuts, a lamp and a star chest.
  sums: { ...base, most: 20, operators: ['+', '−'], level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '#', '+', '−'], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  sumchest: { ...base, most: 20, operators: ['+', '−'], level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '?'], chests: [{ id: 'c1', eq: '_ _ _ = @', tiles: ['#', '?'] }], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  sumshut: { ...base, most: 25, operators: ['+', '−'], limit: 6000, longest: 7, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '?'] }), room('b', { tiles: ['#', '#', '?'], lamps: [{ id: 'l1', eq: '_ _ _ = @' }], chests: [{ id: 'c1', eq: '_ + _ − _ = @', tiles: ['★'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = @' }, { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  // Floor 2: brackets with a lamp, and a vault with a lamp in a room that shuts.
  bracketlamp: { ...base, numbers: 7, limit: 5000, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '#', '+', '×', '(', ')'], chests: [{ id: 'c1', eq: '_ _ _ _ _ _ _ = @', tiles: ['#', '?'] }], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ _ _ = @' }] }, operators: ['+', '−', '×'] },
  vaultlamps: { ...base, operators: ['+', '−', '×'], limit: 5000, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '?'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }], chests: [{ id: 'c1', eq: '_ _ _ = @', tiles: ['#', '?'] }], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  // Floor 3: a forge that feeds a lamp and a star chest, and a finale with a pinch.
  forgelamp: { ...base, limit: 5000, operators: ['+', '−', '×'], most: 60, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '#', '+', '×', '?'], forges: [{ id: 'f1', eq: '_ _ _ = _' }], chests: [{ id: 'c1', eq: '_ _ _ = @', tiles: ['★'] }], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  pinchfinale: { ...base, limit: 5000, level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '÷', '?'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }], lamps: [{ id: 'l1', eq: '@ < _ _ _ < @' }] }), room('b', { tiles: ['#', '#', '?'], lamps: [{ id: 'l2', eq: '_ _ _ = @' }], chests: [{ id: 'c1', eq: '_ _ _ _ _ = @', tiles: ['★'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = @' }, { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  // Secondary Tower, floor 1: powers, negative numbers and roots.
  powers: { ...base, numbers: 6, most: 70, operators: ['^', '+', '−'], level: { start: 'a', rooms: [room('a', { tiles: ['#', '#', '#', '#', '^', '?'], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  below: { ...base, numbers: 6, least: -30, most: 40, operators: ['^', '+', '−', '×'], level: { start: 'a', rooms: [room('a', { tiles: ['~', '#', '#', '~', '^', '?'], chests: [{ id: 'c1', eq: '_ _ _ = @', tiles: ['#', '?'] }], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  roots: { ...base, most: 60, operators: ['+', '−', '×'], limit: 5000, level: { start: 'a', rooms: [room('a', { tiles: ['√', '%', '%', '#', '?', '^'], vaults: [{ id: 'v1', eq: '[#] [^] [2] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ _ = @' }] }), end], doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  powershut: { ...base, numbers: 7, least: -30, most: 70, operators: ['+', '−', '×', '^'], limit: 6000, level: { start: 'a', rooms: [room('a', { tiles: ['~', '2', '#', '^', '?'] }), room('b', { tiles: ['#', '?', '√'], lamps: [{ id: 'l1', eq: '_ _ _ = @' }], chests: [{ id: 'c1', eq: '_ _ _ _ _ = @', tiles: ['★'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = @' }, { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  powerfinale: { ...base, least: -30, most: 90, operators: ['+', '−', '×'], limit: 6000, level: { start: 'a', rooms: [room('a', { tiles: ['~', '2', '#', '^', '?'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = @' }] }), room('b', { tiles: ['%', '√', '?'], lamps: [{ id: 'l2', eq: '_ _ _ _ = @' }], chests: [{ id: 'c1', eq: '_ _ _ _ _ = @', tiles: ['★'] }] }), end], doors: [{ id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = @' }, { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = @' }] } },
  // A hub. Loose tiles stand for what the levels in that room win.
  hub: { ...base, held: 16, most: 90, limit: 6000, idle: 1, level: { start: 'atrium', rooms: [
    room('atrium', { tiles: ['#', '#', '+', '#'] }), room('library', { tiles: ['−', '#', '×'], vaults: [{ id: 'v1', eq: '[#] [?] [#] = _ _ _' }] }),
    room('workshop', { tiles: ['#', '÷', '#'], vaults: [{ id: 'v2', eq: '[#] [?] [#] = _ _ _' }] }), room('tower', { tiles: ['#', '?', '#'] }), end],
    doors: [{ id: 'h1', a: 'atrium', b: 'library', eq: '_ + _ = @' }, { id: 'h2', a: 'atrium', b: 'workshop', eq: '_ _ _ = @' }, { id: 'h3', a: 'workshop', b: 'tower', eq: '@ < _ ÷ _ < @' }, { id: 'h4', a: 'atrium', b: 'x', eq: '( _ _ _ ) × ( _ _ _ ) = @' }] } },
};
