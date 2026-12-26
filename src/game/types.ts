import type { Tile } from '../math/expr.ts';

/**
 * Equations are written as text, one token per space:
 *   _     an empty space the player can fill
 *   [12]  a space that starts with a tile the player can win
 *   12    a carved tile that never moves
 * For example "_ _ 3 = 21", or "[π] × 9 = π × _ ^ _".
 * Doors and chests can also use < and >, once or as a pinch: "3 < _ _ _ < 4".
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
  /** Locked boxes. Solving one gives its contents and returns the tiles used. */
  chests?: Chest[];
  /** Entrances to other levels (used by the hub). */
  portals?: string[];
  /** Contents can be seen before the room is reached. */
  glass?: boolean;
  /** Walking into this room finishes the level. */
  goal?: boolean;
}

export interface Chest {
  id: string;
  eq: EquationText;
  tiles: Tile[];
  /** Show "?" in place of the contents until it is opened. */
  hidden?: boolean;
}

export interface Door {
  id: string;
  /** The equation is changed from room a. */
  a: string; b: string;
  eq: EquationText;
  /** Opens for good once solved, and returns the tiles used. */
  stays?: boolean;
  /**
   * The equation can be changed from both rooms, so the player can shut the door behind them.
   * Only worth using where the tiles that open it may be used up or changed on the far side.
   * Otherwise it just adds steps: compare with `npm run solve`.
   */
  twoWay?: boolean;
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

/** A hub and the levels inside it. */
export interface World {
  id: string;
  name: string;
  about: string;
  hub: Level;
  levels: Level[];
}
