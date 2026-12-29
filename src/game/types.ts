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
  /** Equations wider than this are stacked in rows. Set by layout.ts. */
  fits?: number;
  name?: string;
  /** Loose tiles. The player gets them as soon as the room opens. */
  tiles?: Tile[];
  /** Two-sided equations that hold tiles. Only one side can be taken apart at a time. */
  vaults?: { id: string; eq: EquationText }[];
  /** Locked boxes. Solving one gives its contents and returns the tiles used. */
  chests?: Chest[];
  /**
   * A forge has blank spaces on the left and makes their result on the right as a single tile. While
   * the player has that tile, the ones that made it are locked in, until one of the same value comes
   * back. Written "_ _ _ = _". It makes any value, so don't let a puzzle need an unusual one.
   */
  forges?: { id: string; eq: EquationText }[];
  /** Equations that hold a star. It shines, and counts at the exit, only while the equation is true. */
  lamps?: { id: string; eq: EquationText }[];
  /**
   * Panels that decide what a letter is worth, wherever it is in the level: `{ id, eq: '_ × x:? = 12', sets: 'x' }`.
   * A letter has one setter. It needs exactly one value: until it has that, nothing with the letter in it is true.
   */
  setters?: { id: string; eq: EquationText; sets: string }[];
  /** Boxes that open for a number of stars (used by the hub). The stars are spent for good. */
  starChests?: StarChest[];
  /** Solved equations on the wall, which show what the pictures or letters in this room stand for. */
  clues?: EquationText[];
  /** Entrances to other levels (used by the hub). */
  portals?: string[];
  /** Contents can be seen before the room is reached. */
  glass?: boolean;
  /** Extra content that nothing else needs. It gets a look of its own (used by the hub, for riddles). */
  bonus?: boolean;
  /** Walking into this room finishes the level. */
  goal?: boolean;
}

export interface Chest {
  id: string;
  eq: EquationText;
  tiles: Tile[];
  /** Gives no feedback on wrong answers. Only for extras: it holds stars, and nothing needed to finish a level. */
  riddle?: boolean;
  /** Show "?" in place of the contents until it is opened. */
  hidden?: boolean;
}

export interface StarChest {
  id: string;
  stars: number;
  tiles: Tile[];
  hidden?: boolean;
}

export interface Door {
  id: string;
  /** The equation is changed from room a. */
  a: string; b: string;
  /** Left empty on a door with `stars`. */
  eq: EquationText;
  /**
   * Opens for good once this many stars have been won in the hub's levels, whether or not they have
   * been spent since. It uses none up. Set `stays` too.
   */
  stars?: number;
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
  /** One or two sentences shown above the map. May be empty. */
  intro: string;
  hint: string;
  start: string;
  /** Which wall of the start room has the way back to the hub. Left unless something is in the way. */
  entrance?: 'left' | 'right';
  rooms: Room[];
  doors: Door[];
  /**
   * Where rooms go on an upright screen, as [column, row]. Only needed when the rooms can't stand in
   * one column, which is what happens otherwise: see `upright` in layout.ts.
   */
  upright?: Record<string, [column: number, row: number]>;
  /** Tile the player wins for the hub. Levels without one give stars: see stars.ts. */
  reward?: Tile;
  /** Hide the reward until the level is finished. */
  surprise?: boolean;
}

/** A hub and the levels inside it. Its tiles and stars stay on it. */
export interface Floor {
  hub: Level;
  levels: Level[];
  /** Ideas being tried out. Open from the start, and called "Trials" in place of a number. */
  trial?: boolean;
}

/** One or more floors. Finishing a floor's hub opens the stairs to the next, for good. */
export interface World {
  id: string;
  name: string;
  about: string;
  /** Shows × as a dot, so that it can't be mistaken for x. The tile is still "×" everywhere in the code. */
  dots?: boolean;
  /** What finishing the world wins. Its picture is in src/ui/trophies.ts. A world that isn't finished being built has none. */
  trophy?: string;
  floors: Floor[];
}
