import type { Tile } from '../math/expr.ts';

/**
 * Equations are written as text, one token per space:
 *   _     an empty space the player can fill
 *   [12]  a space that starts with a tile the player can win
 *   12    a carved tile that never moves
 * For example "_ _ 3 = 21", or "[π] × 9 = π × _ ^ _".
 */
export type EquationText = string;

export interface Room {
  id: string;
  /** Position and size on the map, in map pixels. */
  x: number; y: number; w: number; h: number;
  name?: string;
  /** Loose tiles that can be picked up here. */
  tiles?: Tile[];
  /** Two-sided equations that hold tiles. Only one side can be taken apart at a time. */
  vaults?: { id: string; eq: EquationText }[];
  /** Entrances to other levels (used by the hub). */
  portals?: string[];
  /** Contents can be seen before the room is reached. */
  glass?: boolean;
  /** Walking into this room finishes the level. */
  goal?: boolean;
}

export interface Door {
  id: string;
  /** The equation is changed from room a. */
  a: string; b: string;
  eq: EquationText;
  /** Stays open for good once it has been solved, so its tiles can be used elsewhere. */
  stays?: boolean;
}

export interface Level {
  id: string;
  title: string;
  /** One or two sentences shown above the map. */
  intro: string;
  hint: string;
  start: string;
  /** Which wall of the start room has the way back to the hub. Left unless something is in the way. */
  entrance?: 'left' | 'right';
  rooms: Room[];
  doors: Door[];
  /** Tile the player wins for the hub. */
  reward?: Tile;
  /** Hide the reward until the level is finished. */
  surprise?: boolean;
}
