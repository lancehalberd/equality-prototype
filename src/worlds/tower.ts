/**
 * The main game as a tower. Each floor is a hub with its own levels, tiles and stars, and a narrow
 * range of difficulty. The stairs at the end of one lead to the next, which adds operators and mechanics.
 *
 *   Floor 1: + and −. Doors, lamps, chests.
 *   Floor 2: adds × and brackets. Vaults.
 *   Floor 3: adds ÷ and inequalities. Forges, and doors that work from both sides.
 *
 * Every floor has one riddle level, in a bonus room off the first room, and a test checks how many levels can be skipped.
 */
import { arrange, type LevelPlan } from '../game/layout.ts';
import type { World } from '../game/types.ts';

const FIRST: LevelPlan[] = [
  {
    id: 't1-lamp', title: 'First light',
    intro: 'Choose a tile, then a blank space. A true equation opens the door. A lamp’s star is yours if the lamp is still lit when you leave.',
    hint: 'There are three ways to make 1. Which numbers does the lamp need?',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '4', '5', '+', '−'], lamps: [{ id: 'l1', eq: '_ _ _ = 7' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 1' }],
  },
  {
    id: 't1-chest', title: 'Worth opening',
    intro: 'A chest only needs solving once. You get your tiles back, and whatever is inside.',
    hint: 'Nothing here makes 8 until you have the + from the chest. The door and the lamp could each use the 9 or the 7, so work out who gets which.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['3', '5', '7', '9', '−'], chests: [{ id: 'c1', eq: '_ _ _ = 2', tiles: ['1', '+'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 10' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 8' }],
  },
  {
    id: 't1-shut', title: 'Thirteens',
    intro: 'Both doors want 13, and so does the lamp. A door closes when you take its tiles back, but the lamp behind it stays lit.',
    hint: 'There are two pairs that make 13. One is for the lamp, and the other can do both doors.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['7', '5', '6', '+'] },
      { id: 'b', cell: [1, 1], tiles: ['8', '4', '+'], lamps: [{ id: 'l1', eq: '_ _ _ = 13' }], chests: [{ id: 'c1', eq: '_ + _ − _ = 3', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 13' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 13' },
    ],
  },
  {
    id: 't1-sides', title: 'Gallery', intro: 'A riddle, if you want one. The wall shows you how to read the pictures, and some of them are tiles. Getting out is easy, but lighting both lamps takes every tile.', hint: '',
    start: 'a',
    // Many ways out, fewer with one lamp lit, and only one with both, which takes every tile: 2 + 4, 5 + 3 and 9 − 6.
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['triangle:3 = 3', 'square:4 + triangle:3 = 7'], tiles: ['2', '9', '+', '+', '−', 'triangle:3', 'square:4', 'pentagon:5', 'hexagon:6'], lamps: [{ id: 'l1', eq: 'octagon:8 = _ _ _' }, { id: 'l2', eq: '_ _ _ = 3' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'triangle:3 + triangle:3 = _ _ _' }],
  },
];

const FIRST_HUB: LevelPlan = {
  id: 't1-hub', title: 'Floor 1',
  intro: 'Each archway leads to a level. Levels give stars, and stars open the blue chests here. The stairs lead up to the next floor.',
  hint: 'You can change what holds the garden door open. For the stairs, add three numbers.',
  start: 'hall',
  rooms: [
    { id: 'hall', name: 'Hall', cell: [0, 1], tiles: ['6', '8', '−'], portals: ['t1-lamp', 't1-chest'], starChests: [{ id: 'k1', stars: 2, tiles: ['3'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 0], portals: ['t1-sides'], bonus: true, glass: true },
    { id: 'garden', name: 'Garden', cell: [1, 1], tiles: ['8', '+', '+'], portals: ['t1-shut'], starChests: [{ id: 'k2', stars: 2, tiles: ['7'] }, { id: 'k3', stars: 1, tiles: ['1'] }] },
    { id: 'stairs', cell: [1, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'hall', b: 'garden', eq: '_ _ _ = 2' },
    { id: 'h2', a: 'garden', b: 'stairs', eq: '_ _ _ _ _ = 22', stays: true },
    { id: 'h3', a: 'hall', b: 'riddle', eq: '_ _ _ _ _ _ _ = 20', stays: true },
  ],
};

const SECOND: LevelPlan[] = [
  {
    id: 't2-lamp', title: 'Leave a light on',
    intro: 'Times tiles from here on. There’s more than one way to make 12.',
    hint: 'There are two ways to make 12. Only one of them leaves you enough to light the lamp.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '4', '6', '+', '×'], lamps: [{ id: 'l1', eq: '_ _ _ = 8' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 12' }],
  },
  {
    id: 't2-brackets', title: 'Brackets',
    intro: '× is worked out before + and −, unless there are brackets. Brackets are tiles too, and you need one of each.',
    hint: '63 is 9 × 7, and there’s more than one way to make the 9. The lamp wants a 7 too, and it needs the + from the chest.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '5', '6', '7', '+', '×', '(', ')'], chests: [{ id: 'c1', eq: '_ _ _ _ _ = 26', tiles: ['4', '+'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 7' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ _ _ = 63' }],
  },
  {
    id: 't2-borrow', title: 'Sixes',
    intro: 'A vault holds tiles on one side. Make both sides equal and you can take from either, but only from one side at a time.',
    hint: 'Put 2 + 5 in the vault to get its tiles out. The 7 can go back in by itself, and that gives you the 2 and 5 again.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '5', '+', '−'], vaults: [{ id: 'v1', eq: '[7] [×] [1] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 6' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 6' }],
  },
  {
    id: 't2-refill', title: 'Change of plan',
    intro: 'A vault doesn’t remember what was in it. Anything of equal value will do.',
    hint: 'Swap the 5 for what’s in the vault. Once the door is held open some other way, swap it back: the lamp needs the 5.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['5', '6', '8', '+'], vaults: [{ id: 'v1', eq: '[7] [−] [2] = _ _ _' }], chests: [{ id: 'c1', eq: '_ _ _ = 10', tiles: ['7', '+'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 11' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 15' }],
  },
  {
    id: 't2-vaults', title: 'Two vaults',
    intro: 'Two vaults this time. What comes out of one can pay for the other.',
    hint: 'The 10 can go back into its vault alone. After that, 2 × 4 is worth as much as the 9 − 1 you paid with, and the × comes from the other vault.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '4', '9', '−'], vaults: [{ id: 'v1', eq: '[6] [+] [2] = _ _ _' }, { id: 'v2', eq: '[1] [×] [10] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 5' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 10' }],
  },
  {
    id: 't2-full', title: 'Full house',
    intro: 'Three extra stars. Getting out is quick, but taking all of them with you is the hardest thing here.',
    hint: 'Get the chest first, while nothing is tied up. At the end, the lamps take 3 + 6 and 1 + 4.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['6', '3', '4', '+', '+'], vaults: [{ id: 'v1', eq: '[1] [×] [7] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 9' }] },
      { id: 'b', cell: [1, 1], tiles: ['2', '4', '×'], lamps: [{ id: 'l2', eq: '_ _ _ = 5' }], chests: [{ id: 'c1', eq: '_ _ _ = 16', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 10' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 8' },
    ],
  },
  {
    id: 't2-legs', title: 'Menagerie', intro: 'A riddle, if you want one. There are enough tiles for everything here, but only just.', hint: '',
    start: 'a',
    // Both lamps: 1 + 7, 9 − 3 and 6 × 8. The 6 and the 8 are tempting on their own.
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['dog:4 = 4', 'dog:4 + bird:2 = 6'], tiles: ['1', '3', '6', '7', '8', '9', '+', '−', '×'], lamps: [{ id: 'l1', eq: 'ant:6 + snake:0 = _ _ _' }, { id: 'l2', eq: 'spider:8 × ant:6 = _ _ _' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'dog:4 + dog:4 = _ _ _' }],
  },
];

const SECOND_HUB: LevelPlan = {
  id: 't2-hub', title: 'Floor 2',
  intro: '',
  hint: 'The kiln door doesn’t have to be held open by the same tiles all the time. For the stairs, think of 46 as 48 − 2.',
  start: 'court',
  rooms: [
    { id: 'court', name: 'Court', cell: [0, 1], tiles: ['2', '3', '×'], portals: ['t2-lamp', 't2-brackets', 't2-borrow'], starChests: [{ id: 'k1', stars: 2, tiles: ['8'] }, { id: 'k2', stars: 1, tiles: ['+'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 0], portals: ['t2-legs'], bonus: true, glass: true },
    { id: 'kiln', name: 'Kiln', cell: [1, 1], tiles: ['−'], portals: ['t2-refill', 't2-vaults', 't2-full'], vaults: [{ id: 'v1', eq: '[12] [−] [6] = _ _ _' }], starChests: [{ id: 'k3', stars: 2, tiles: ['4'] }, { id: 'k4', stars: 3, tiles: ['6'] }] },
    { id: 'stairs', cell: [1, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'court', b: 'kiln', eq: '_ _ _ = 5' },
    { id: 'h2', a: 'kiln', b: 'stairs', eq: '_ _ _ _ _ = 46', stays: true },
    { id: 'h3', a: 'court', b: 'riddle', eq: '', stars: 8, stays: true },
  ],
};

const THIRD: LevelPlan[] = [
  {
    id: 't3-between', title: 'Dim lights',
    intro: '2 < _ < 3 means more than 2 and less than 3. No whole number fits, so you’ll need to divide.',
    hint: 'There are several ways through the door, but most of them take the 9, the 4 or the 3, and the lamps need those.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '3', '4', '7', '8', '9', '−', '÷', '÷'], lamps: [{ id: 'l1', eq: '2 < _ _ _ < 3' }, { id: 'l2', eq: '_ _ _ = 2' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '1 < _ _ _ < 2' }],
  },
  {
    id: 't3-squeeze', title: 'Squeeze',
    intro: 'Now the way out is a tight fit as well. The vault will take anything worth what it holds.',
    hint: 'A whole number less a small fraction fits the door. The lamp needs 9 and 6, so get the 1 out of the vault, and pay for it with the others.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['3', '4', '6', '9', '÷', '−'], vaults: [{ id: 'v1', eq: '[5] [÷] [1] = _ _ _' }], lamps: [{ id: 'l1', eq: '1 < _ _ _ < 2' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '3 < _ _ _ _ _ < 4' }],
  },
  {
    id: 't3-shut', title: 'Behind closed doors',
    intro: 'A lamp stays lit after its door has closed. So do the tiles you left in it.',
    hint: 'You’ll go through this door twice, and there are two ways to make 4. The chest needs the 8, so the first way has to do without it. The − is on the far side.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['2', '5', '8', '÷', '+'] },
      { id: 'b', cell: [1, 1], tiles: ['9', '−'], lamps: [{ id: 'l1', eq: '_ _ _ = 14' }], chests: [{ id: 'c1', eq: '_ _ _ = 10', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 4' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 6' },
    ],
  },
  {
    id: 't3-forge', title: 'Hot metal',
    intro: 'A forge turns what’s on its left into a single tile. Take the tile, and what you used stays locked in until you bring one back.',
    hint: 'The door wants its number as one tile. The chest would need brackets, so forge the part that goes inside them, and give it back afterwards.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['4', '4', '6', '6', '8', '+', '×'], forges: [{ id: 'f1', eq: '_ _ _ = _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 10' }], chests: [{ id: 'c1', eq: '_ _ _ = 40', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ = 48' }],
  },
  {
    id: 't3-spend', title: 'What it costs',
    intro: 'There are many ways to open this door. What you leave in the forge decides what’s left for the lamp.',
    hint: 'The lamp needs two numbers next to each other. Which pair can the door do without?',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '4', '7', '8', '+', '−', '×'], forges: [{ id: 'f1', eq: '_ _ _ = _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 1' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 20' }],
  },
  {
    id: 't3-fires', title: 'Two fires',
    intro: 'What one forge makes, the other can use.',
    hint: '100 is 4 × 25, and it takes both forges to make 25 without the 4. For the door and the lamp, make 21 and 24.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['3', '4', '6', '7', '+', '×', '×'], forges: [{ id: 'f1', eq: '_ _ _ = _' }, { id: 'f2', eq: '_ _ _ = _' }], lamps: [{ id: 'l1', eq: '_ = 24' }], chests: [{ id: 'c1', eq: '_ _ _ = 100', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ = 21' }],
  },
  {
    id: 't3-through', title: 'No way back',
    intro: 'This door can be changed from both sides, so you can shut it behind you. Whatever you take through, make sure you can get home.',
    hint: 'Go in with 9 − 3. The lamp wants that too, so open the door from inside with something else that makes 6.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['3', '5', '9', '−'] },
      { id: 'b', cell: [1, 1], tiles: ['2', '+'], vaults: [{ id: 'v1', eq: '[8] [−] [4] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 6' }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 6', twoWay: true },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 7' },
    ],
  },
  {
    id: 't3-finale', title: 'All together',
    intro: 'Three extra stars, and a vault that has to be emptied more than once.',
    hint: 'The 14 opens the chest first and lights the lamp by the entrance last. A 7 over a 7 is one way to hold the door.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['3', '7', '4', '÷', '+'], vaults: [{ id: 'v1', eq: '[14] [−] [7] = _ _ _' }], lamps: [{ id: 'l1', eq: '0 < _ _ _ < 1' }] },
      { id: 'b', cell: [1, 1], tiles: ['9', '4', '+'], lamps: [{ id: 'l2', eq: '_ _ _ = 5' }], chests: [{ id: 'c1', eq: '_ _ _ _ _ = 25', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 1' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 10' },
    ],
  },
  {
    id: 't3-slices', title: 'Slices', intro: 'A riddle, if you want one. These pictures are smaller than 1. There are enough tiles for everything here, but only just.', hint: '',
    start: 'a',
    // Both lamps: 6 ÷ 8, 2/3 ÷ 2 and 1/2 + 1/8 + 3/8. The tempting 2 ÷ 6 leaves nothing for the door.
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['pie1of4:1/4 = 1 ÷ 4', 'pie1of2:1/2 + pie1of4:1/4 = 3 ÷ 4'], tiles: ['2', '6', '8', 'pie1of2:1/2', 'pie2of3:2/3', 'pie1of8:1/8', 'pie3of8:3/8'], lamps: [{ id: 'l1', eq: 'pie1of6:1/6 + pie1of6:1/6 = _ ÷ _' }, { id: 'l2', eq: '_ + _ + _ = 1' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'pie1of4:1/4 + pie1of4:1/4 + pie1of4:1/4 = _ ÷ _' }],
  },
];

const THIRD_HUB: LevelPlan = {
  id: 't3-hub', title: 'Floor 3',
  intro: 'The top floor, for now. Division, inequalities and a forge.',
  hint: 'Any number divided by itself is 1, and so is the difference between neighbours. For the stairs, think of 74 as 72 + 2.',
  start: 'deck',
  rooms: [
    { id: 'deck', name: 'Deck', cell: [0, 1], tiles: ['8', '8', '×'], portals: ['t3-between', 't3-squeeze', 't3-shut'], starChests: [{ id: 'k1', stars: 2, tiles: ['2'] }, { id: 'k2', stars: 1, tiles: ['÷'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 2], portals: ['t3-slices'], bonus: true, glass: true },
    { id: 'study', name: 'Study', cell: [1, 1], tiles: ['9'], portals: ['t3-forge', 't3-spend', 't3-fires'], vaults: [{ id: 'v1', eq: '[2] [+] [2] = _ _ _' }], starChests: [{ id: 'k3', stars: 2, tiles: ['2'] }, { id: 'k4', stars: 1, tiles: ['−'] }, { id: 'k6', stars: 3, tiles: ['1'] }] },
    { id: 'loft', name: 'Loft', cell: [1, 0], tiles: ['÷'], portals: ['t3-through', 't3-finale'], starChests: [{ id: 'k5', stars: 3, tiles: ['4'] }] },
    { id: 'stairs', cell: [0, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'deck', b: 'study', eq: '_ _ _ = 1' },
    { id: 'h2', a: 'study', b: 'loft', eq: '0 < _ _ _ < 1' },
    { id: 'h3', a: 'loft', b: 'stairs', eq: '_ _ _ _ _ = 74', stays: true },
    { id: 'h4', a: 'deck', b: 'riddle', eq: '_ _ _ _ _ _ _ = 69', stays: true },
  ],
};

const floor = (hub: LevelPlan, levels: LevelPlan[]) => ({ hub: arrange(hub), levels: levels.map(arrange) });
export const TOWER: World = {
  id: 'tower', name: 'Primary Tower',
  about: 'Start here. Three floors joined by stairs, from + and − up to division, inequalities and a forge.',
  trophy: 'Golden Tower Trophy',
  floors: [floor(FIRST_HUB, FIRST), floor(SECOND_HUB, SECOND), floor(THIRD_HUB, THIRD)],
};
