/**
 * Stars. Finishing a level is worth one. The rest are extra: some are picked up like tiles, and
 * some are held in a lamp, an equation whose star only counts if it is still true at the exit.
 */
import { STAR, tileKind } from '../math/expr.ts';
import type { Level } from './types.ts';
import { lampsOf, result, type State } from './rules.ts';

/** Levels about reading pictures from the examples on the wall. They offer no hints. Clues about letters are ordinary algebra. */
export const hasRiddles = (l: Level) => l.rooms.some(r => r.clues?.some(c => c.split(' ').some(t => tileKind(t) === 'picture')));
/** Levels with a variable in them: a letter to work out, or a function of x. Showing values as you go would give the answer away, so they have no decimals. */
export const hasVariables = (l: Level) =>
  [...l.doors.map(d => d.eq), ...l.rooms.flatMap(r => [...(r.tiles ?? []), ...(r.clues ?? []), ...(r.starChests ?? []).flatMap(c => c.tiles),
    ...[...(r.vaults ?? []), ...(r.lamps ?? []), ...(r.forges ?? []), ...(r.setters ?? [])].map(e => e.eq), ...(r.chests ?? []).flatMap(c => [c.eq, ...c.tiles])])]
    .some(text => text.split(' ').some(t => ['letter', 'function'].includes(tileKind(t.replace(/^\[(.*)\]$/, '$1')))));
export const givesStars = (l: Level) => !l.reward;
export const isLit = (l: Level, s: State, lamp: string) => result(l, s, lamp).solved;
/** What the player would leave with right now. */
export const starsNow = (l: Level, s: State) => 1 + s.inventory.filter(t => t === STAR).length + lampsOf(l).filter(x => isLit(l, s, x.id)).length;
export const mostStars = (l: Level) =>
  1 + lampsOf(l).length + l.rooms.flatMap(r => [...(r.tiles ?? []), ...(r.chests ?? []).flatMap(c => c.tiles)]).filter(t => t === STAR).length;
