/**
 * A second tower, for players who have had a year of algebra and geometry. It keeps to the rules of
 * Primary Tower, and all of that tower's operators are allowed from the start.
 *
 *   Floor 1: powers, square roots and negative numbers.
 *   Trials: letter tiles, an idea for floor 3. Open from the start, and only here until it has been tried.
 *
 * Planned: floor 2 on geometry (π, areas, right triangles) and floor 3 on algebra.
 */
import { arrange, type LevelPlan } from '../game/layout.ts';
import type { World } from '../game/types.ts';

const FIRST: LevelPlan[] = [
  {
    id: 'a1-power', title: 'To the power of',
    intro: '^ raises one number to the power of the next, so 5 ^ 2 is 5 × 5. The order matters.',
    hint: 'There are two ways to make 8. The lamp needs the ^.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '3', '5', '^', '+'], lamps: [{ id: 'l1', eq: '_ _ _ = 9' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 8' }],
  },
  {
    id: 'a1-odd', title: 'Odd and even',
    intro: 'A negative number is one tile here. It stays whole when you raise it to a power, so −4 squared is −4 × −4.',
    hint: 'Only an odd power of a negative number is negative. That lamp needs the only 3, so the other one has to do without it.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['−3', '−2', '3', '2', '5', '6', '^', '^', '−'], lamps: [{ id: 'l1', eq: '_ _ _ = 9' }, { id: 'l2', eq: '_ _ _ = −8' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = −1' }],
  },
  {
    id: 'a1-root', title: 'Square deal',
    intro: '√ goes in front of a number. √ 49 is 7, because 7 × 7 is 49.',
    hint: 'The door can be a power of 2, if you can get the 2 out of the vault. What else is worth 1?',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['√', '36', '4', '5', '−', '^'], vaults: [{ id: 'v1', eq: '[1] [^] [2] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ _ = 34' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 32' }],
  },
  {
    id: 'a1-rough', title: 'Rough edges',
    intro: 'Some square roots never come out even. They are kept exact here, so two of them can still make a whole number.',
    hint: '√ 2 × √ 8 is √ 16. Which two numbers here multiply to a square?',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['√', '√', '√', '2', '27', '4', '3', '+'], chests: [{ id: 'c1', eq: '_ _ _ _ = 5', tiles: ['×'] }], lamps: [{ id: 'l1', eq: '_ _ _ _ _ = 9' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ = 6' }],
  },
  {
    id: 'a1-shut', title: 'Take away less',
    intro: 'Taking away a negative number adds it. A lamp stays lit after its door has closed.',
    hint: 'There are two ways to make 8, and you’ll need both. The − can make a number negative all by itself.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['−6', '2', '3', '^', '+'] },
      { id: 'b', cell: [1, 1], tiles: ['4', '−', '√'], lamps: [{ id: 'l1', eq: '_ _ _ = −2' }], chests: [{ id: 'c1', eq: '_ _ _ _ = 5', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 8' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = −2' },
    ],
  },
  {
    id: 'a1-finale', title: 'Roots and branches',
    intro: 'Three extra stars, and a door you’ll go through more than once.',
    hint: 'The vault only needs a 2. For the lamp inside, a root can be a power too: √ 4 is another 2.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['−2', '2', '6', '^', '−'], vaults: [{ id: 'v1', eq: '[5] [−] [3] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = −5' }] },
      { id: 'b', cell: [1, 1], tiles: ['4', '√', '+'], lamps: [{ id: 'l2', eq: '_ _ _ _ = 9' }], chests: [{ id: 'c1', eq: '_ _ _ _ = −11', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 7' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 8' },
    ],
  },
  {
    id: 'a1-cold', title: 'Cold snap', intro: 'A riddle, if you want one. The wall shows you how to read the pictures. Lighting both lamps takes every tile.', hint: '',
    start: 'a',
    // Both lamps: 1 + 3, −3 ^ 2 and 5 − 6. The easy 3 ^ 2 leaves nothing for the door.
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['above2:2 = 2', 'above1:1 + below2:−2 = −1'], tiles: ['−3', '1', '2', '3', '5', '6', '^', '+', '−'], lamps: [{ id: 'l1', eq: 'below3:−3 ^ 2 = _ _ _' }, { id: 'l2', eq: 'below3:−3 − below2:−2 = _ _ _' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'above2:2 + above2:2 = _ _ _' }],
  },
];

const FIRST_HUB: LevelPlan = {
  id: 'a1-hub', title: 'Floor 1',
  intro: 'Powers, square roots and negative numbers. Levels give stars, and stars open the blue chests here. The trials floor is open too, whenever you like.',
  hint: 'There’s more than one way to make 16, and the vault’s 16 is one of them. For the stairs, think of 126 as 128 − 2.',
  start: 'foyer',
  rooms: [
    { id: 'foyer', name: 'Foyer', cell: [0, 1], tiles: ['2', '4', '^'], portals: ['a1-power', 'a1-odd'], starChests: [{ id: 'k1', stars: 2, tiles: ['−1'] }, { id: 'k2', stars: 1, tiles: ['−'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 2], portals: ['a1-cold'], bonus: true, glass: true },
    { id: 'cloister', name: 'Cloister', cell: [1, 1], tiles: ['√'], portals: ['a1-root', 'a1-rough'], vaults: [{ id: 'v1', eq: '[16] [÷] [2] = _ _ _' }], starChests: [{ id: 'k3', stars: 2, tiles: ['4'] }, { id: 'k4', stars: 2, tiles: ['+'] }] },
    { id: 'belfry', name: 'Belfry', cell: [1, 0], tiles: ['−'], portals: ['a1-shut', 'a1-finale'], starChests: [{ id: 'k5', stars: 3, tiles: ['7'] }, { id: 'k6', stars: 2, tiles: ['×'] }] },
    { id: 'stairs', cell: [0, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'foyer', b: 'cloister', eq: '_ _ _ = 16' },
    { id: 'h2', a: 'cloister', b: 'belfry', eq: '_ _ _ = −1' },
    { id: 'h3', a: 'belfry', b: 'stairs', eq: '_ _ _ _ _ = 126', stays: true },
    { id: 'h4', a: 'foyer', b: 'riddle', eq: '', stars: 10, stays: true },
  ],
};

const TRIALS: LevelPlan[] = [
  {
    id: 'at-one', title: 'What is x?',
    intro: 'The wall tells you about x. Prove you know what it’s worth by opening the chest, and x is yours to use as a tile.',
    hint: 'Take the 2 away from 14, and what’s left is three x’s. You don’t need x to get out, but you do to light the lamp as well.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['3 × x:4 + 2 = 14'], tiles: ['1', '2', '5', '7', '+', '−'], chests: [{ id: 'c1', eq: 'x:4 = _ _ _', tiles: ['x:4'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 3' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 6' }],
  },
  {
    id: 'at-two', title: 'Two unknowns',
    intro: 'Two letters, and you’ll need the first to work out the second. The door has a letter carved in it.',
    hint: 'Two numbers square to 9, and only one of them is less than 0. That makes y positive.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['x:−3 ^ 2 = 9', 'x:−3 < 0', 'x:−3 × y:4 = −12'], tiles: ['2', '3', '5', '6', '−', '−', '^'], chests: [{ id: 'c1', eq: 'x:−3 = _ _ _', tiles: ['x:−3'] }, { id: 'c2', eq: 'y:4 = _ _ _', tiles: ['y:4'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 9' }, { id: 'l2', eq: '_ _ _ = 1' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'y:4 + _ _ _ = 12' }],
  },
];

const TRIALS_HUB: LevelPlan = {
  id: 'at-hub', title: 'Trials',
  intro: 'Ideas being tried out for later floors. These levels use letters: each stands for a number you can work out.',
  hint: 'Three x’s make 18. For the door, start with x squared.',
  start: 'lab',
  rooms: [
    { id: 'lab', name: 'Letters', cell: [0, 0], clues: ['x:6 + x:6 + x:6 = 18'], tiles: ['x:6', '2', '^', '−'], portals: ['at-one', 'at-two'], starChests: [{ id: 'k1', stars: 2, tiles: ['2'] }] },
    { id: 'end', cell: [1, 0], goal: true },
  ],
  doors: [{ id: 'h1', a: 'lab', b: 'end', eq: '_ _ _ _ _ = 34', stays: true }],
};

export const SECONDARY: World = {
  id: 'secondary', name: 'Secondary Tower',
  about: 'For after a year of algebra and geometry. The first floor has powers, square roots and negative numbers. Trial levels with letter tiles are open too.',
  floors: [
    { hub: arrange(FIRST_HUB), levels: FIRST.map(arrange) },
    { hub: arrange(TRIALS_HUB), levels: TRIALS.map(arrange), trial: true },
  ],
};
