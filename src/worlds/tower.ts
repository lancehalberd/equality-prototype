/**
 * The main game as a tower. Each floor is a hub with its own levels, tiles and stars, and a narrow
 * range of difficulty. The stairs at the end of one lead to the next, which adds operators and mechanics.
 *
 *   Floor 1: + and −. Doors, lamps, chests.
 *   Floor 2: adds × and brackets. Vaults.
 *   Floor 3: adds ÷ and inequalities. Forges.
 *
 * Every floor has one riddle level, in a bonus room off the first room, and a test checks how many levels can be skipped.
 */
import { arrange, type LevelPlan } from '../game/layout.ts';
import type { World } from '../game/types.ts';
import { LEVELS as STAR_LEVELS } from './stars.ts';

/** A level from Star World, under an id of its own so that progress is kept apart. */
const reuse = (from: string, id: string, change: Partial<LevelPlan> = {}): LevelPlan => ({ ...STAR_LEVELS.find(l => l.id === from)!, id, ...change });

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
    hint: 'There are two pairs that make 12. Pick the numbers for the door so that one of those pairs is still whole.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['3', '5', '7', '9', '−'], chests: [{ id: 'c1', eq: '_ _ _ = 4', tiles: ['1', '+'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 12' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 2' }],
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
  reuse('s-lamp', 't2-lamp', { intro: 'Times tiles from here on. There’s more than one way to make 12.' }),
  {
    id: 't2-brackets', title: 'Brackets',
    intro: '× is worked out before + and −, unless there are brackets. Brackets are tiles too, and you need one of each.',
    hint: '48 is 16 × 3, so the door wants the × for itself if you’re after both stars. What else makes 10?',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '5', '5', '7', '9', '+', '×', '(', ')'], chests: [{ id: 'c1', eq: '_ _ _ _ _ = 19', tiles: ['3', '+'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 10' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ _ _ = 48' }],
  },
  reuse('s-borrow', 't2-borrow', { intro: 'A vault holds tiles on one side. Make both sides equal and you can take from either, but only from one side at a time.' }),
  {
    id: 't2-refill', title: 'Change of plan',
    intro: 'A vault doesn’t remember what was in it. Anything of equal value will do.',
    hint: 'The lamp needs the 4 and the −, so the vault has to be paid for with something else worth 2.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '8', '+'], vaults: [{ id: 'v1', eq: '[4] [−] [2] = _ _ _' }], chests: [{ id: 'c1', eq: '_ _ _ = 9', tiles: ['1', '+'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 3' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 9' }],
  },
  reuse('s-full', 't2-full'),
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
    { id: 'kiln', name: 'Kiln', cell: [1, 1], tiles: ['−'], portals: ['t2-refill', 't2-full'], vaults: [{ id: 'v1', eq: '[12] [−] [6] = _ _ _' }], starChests: [{ id: 'k3', stars: 2, tiles: ['4'] }, { id: 'k4', stars: 3, tiles: ['6'] }] },
    { id: 'stairs', cell: [1, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'court', b: 'kiln', eq: '_ _ _ = 5' },
    { id: 'h2', a: 'kiln', b: 'stairs', eq: '_ _ _ _ _ = 46', stays: true },
    { id: 'h3', a: 'court', b: 'riddle', eq: '', stars: 8, stays: true },
  ],
};

const THIRD: LevelPlan[] = [
  reuse('s-share', 't3-share'),
  {
    id: 't3-between', title: 'Dim lights',
    intro: '2 < _ < 3 means more than 2 and less than 3. No whole number fits, so you’ll need to divide.',
    hint: 'The door can do without a ÷. The lamp between 2 and 3 has two answers, and each takes something the door might want.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['3', '3', '4', '6', '8', '9', '−', '÷', '÷'], lamps: [{ id: 'l1', eq: '2 < _ _ _ < 3' }, { id: 'l2', eq: '0 < _ _ _ < 1' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 2' }],
  },
  reuse('s-shut', 't3-shut'),
  {
    id: 't3-forge', title: 'Hot metal',
    intro: 'A forge turns what’s on its left into a single tile. Take the tile, and what you used stays locked in until you bring one back.',
    hint: 'The chest would need brackets. Forge the part that goes inside them.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '2', '5', '6', '+', '×', '−'], forges: [{ id: 'f1', eq: '_ _ _ = _' }], chests: [{ id: 'c1', eq: '_ _ _ = 16', tiles: ['★'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 7' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 4' }],
  },
  reuse('s-spend', 't3-spend'),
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
    { id: 'deck', name: 'Deck', cell: [0, 1], tiles: ['8', '8', '×'], portals: ['t3-share', 't3-between', 't3-shut'], starChests: [{ id: 'k1', stars: 2, tiles: ['2'] }, { id: 'k2', stars: 1, tiles: ['÷'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 2], portals: ['t3-slices'], bonus: true, glass: true },
    { id: 'study', name: 'Study', cell: [1, 1], tiles: ['9'], portals: ['t3-forge', 't3-spend'], vaults: [{ id: 'v1', eq: '[2] [+] [2] = _ _ _' }], starChests: [{ id: 'k3', stars: 2, tiles: ['2'] }, { id: 'k4', stars: 1, tiles: ['−'] }, { id: 'k6', stars: 3, tiles: ['1'] }] },
    { id: 'loft', name: 'Loft', cell: [1, 0], tiles: ['÷'], portals: ['t3-finale'], starChests: [{ id: 'k5', stars: 3, tiles: ['4'] }] },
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
