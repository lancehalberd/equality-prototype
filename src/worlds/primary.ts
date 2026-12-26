/** The main game, starting with arithmetic: + − × ÷, brackets and inequalities. */
import { arrange, type LevelPlan } from '../game/layout.ts';
import type { World } from '../game/types.ts';

const LEVELS: LevelPlan[] = [
  {
    id: 'p-start', title: 'Way in', reward: '8',
    intro: 'Click a tile, then click a blank space to place it. A true equation opens the door, and you can take your tiles back at any time.',
    hint: 'Once you have what’s behind the first door, it can close again.',
    start: 'a',
    rooms: [
      { id: 'b', cell: [0, 0], tiles: ['9'] },
      { id: 'a', cell: [0, 1], tiles: ['3', '×', '+'] },
      { id: 'x', cell: [1, 1], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ 5 = 15' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 12' },
    ],
  },
  {
    id: 'p-chest', title: 'Once is enough', reward: '+',
    intro: 'Gold frames only need solving once, and you get your tiles straight back. A chest also gives you what’s inside.',
    hint: 'Multiplying happens before subtracting, so start the last door with the biggest product you can make.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['4', '6', '−'] },
      { id: 'b', cell: [1, 1], tiles: ['×'], chests: [{ id: 'c1', eq: '_ _ _ = 24', tiles: ['5'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 2', stays: true },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ _ _ = 26' },
    ],
  },
  {
    id: 'p-order', title: 'Times comes first', reward: '5',
    intro: '× and ÷ are worked out before + and −, wherever they sit. The same five tiles can make several different numbers.',
    hint: 'Try each of your numbers as the one that gets added.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '5', '+', '×'], chests: [{ id: 'c1', eq: '_ _ _ _ _ = 17', tiles: ['4'] }, { id: 'c2', eq: '_ _ _ _ _ = 11', tiles: ['+'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ _ _ = 25' }],
  },
  {
    id: 'p-brackets', title: 'Brackets', reward: '−',
    intro: 'Whatever is inside brackets is worked out first. Brackets are tiles too, so you need one of each.',
    hint: 'One chest needs the brackets and the other doesn’t. The door needs them again.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['7', '2', '4', '+', '×', '(', ')'], chests: [{ id: 'c1', eq: '_ _ _ _ _ = 15', tiles: ['6'] }, { id: 'c2', eq: '_ _ _ _ _ _ _ = 36', tiles: ['3'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ _ _ = 60' }],
  },
  {
    id: 'p-vault', title: 'Both sides', reward: '5',
    intro: 'A vault holds tiles on one side. Make the two sides equal and you can take from either, but only from one side at a time.',
    hint: 'Borrow the 7, use it, and put it back to free the tiles on the other side.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['9', '2'], vaults: [{ id: 'v1', eq: '[7] = _ − _' }], chests: [{ id: 'c1', eq: '_ + 3 = 10', tiles: ['4'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ × _ = 36' }],
  },
  {
    id: 'p-pinch', title: 'In between', reward: '×',
    intro: '3 < _ < 4 means the middle has to be more than 3 and less than 4. No whole number fits, so you’ll need to divide.',
    hint: 'Halves are handy. The door wants something and a half.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '4', '7', '÷'], chests: [{ id: 'c1', eq: '3 < _ _ _ < 4', tiles: ['−'] }, { id: 'c2', eq: '1 < _ _ _ < 2', tiles: ['9'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '5 < _ _ _ _ _ < 6' }],
  },
  {
    id: 'p-refill', title: 'Change of plan', reward: '8',
    intro: 'A vault doesn’t remember what was in it. Anything of equal value will do.',
    hint: 'There are three different ways to make 6 here, and you’ll need all of them.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['9', '2', '−', '3'], vaults: [{ id: 'v1', eq: '[14] [−] [8] = _ _ _' }], chests: [{ id: 'c1', eq: '_ _ _ = 5', tiles: ['5', '×'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ = 26' }],
  },
  {
    id: 'p-squeeze', title: 'Squeeze', reward: '÷',
    intro: 'A vault worth 1 can be balanced by any number divided by itself.',
    hint: 'You need the 5 for the chest and the 4 for the door, and they start on the same side of the vault.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['8', '8', '÷', '3'], vaults: [{ id: 'v1', eq: '[5] [−] [4] = _ _ _' }], chests: [{ id: 'c1', eq: '1 < _ _ _ < 2', tiles: ['8', '÷'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '7 < _ _ _ _ _ < 8' }],
  },
  {
    id: 'p-chain', title: 'Two vaults', reward: '4',
    intro: 'What comes out of one vault can go into the other.',
    hint: 'Work towards 3 × 8. Each vault can give you a 4, and 4 + 4 makes 8.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['3', '×', '4'], vaults: [{ id: 'v1', eq: '[8] [+] [4] = _ _ _' }, { id: 'v2', eq: '[12] [−] [4] = _ _ _' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ = 24' }],
  },
  {
    id: 'p-shut', title: 'Held open', reward: '6',
    intro: 'This door closes when you empty it, but it doesn’t have to be held open by the same tiles all the time.',
    hint: 'You can swap what holds the door open once you have a 7 and a 4.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['3', '2', '×'], vaults: [{ id: 'v1', eq: '[7] [−] [1] = _ _ _' }] },
      { id: 'b', cell: [1, 1], tiles: ['4', '−'], chests: [{ id: 'c1', eq: '_ _ _ = 1', tiles: ['4'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 3' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ _ _ = 14' },
    ],
  },
  {
    id: 'p-through', title: 'No way back', reward: '×',
    intro: 'This door can be changed from both sides. Whatever you take through it, make sure you can get home.',
    hint: 'You can go in with 8 × 2 and come out with something else that makes 16.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['8', '×', '2'] },
      { id: 'b', cell: [1, 1], tiles: ['+'], vaults: [{ id: 'v1', eq: '[8] [−] [4] = _ _ _' }], chests: [{ id: 'c1', eq: '_ _ _ = 10', tiles: ['2'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 16', twoWay: true },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ _ _ = 24' },
    ],
  },
  {
    id: 'p-finale', title: 'All together', reward: '6',
    intro: 'Everything so far, in one place.',
    hint: 'A 17 is worth borrowing early. You’ll need it for both chests, and once more in between.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['6', '×', '9'], vaults: [{ id: 'v1', eq: '[17] [−] [8] = _ _ _' }], chests: [{ id: 'c1', eq: '0 < _ _ _ < 1', tiles: ['(', ')'] }] },
      { id: 'b', cell: [1, 1], vaults: [{ id: 'v2', eq: '[11] [÷] [1] = _ _ _' }], chests: [{ id: 'c2', eq: '_ _ _ = 11', tiles: ['7'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 8' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ _ _ _ _ = 35' },
    ],
  },
];

const HUB: LevelPlan = {
  id: 'p-hub', title: 'Primary World',
  intro: 'Each archway leads to a level with its own clean set of tiles. Finish one to win a tile you keep here.',
  hint: 'The library door can be opened by more than one pair of numbers. For the gate, think of 9 × 9.',
  start: 'court', entrance: 'left',
  upright: { gate: [0, 0], court: [0, 1], library: [0, 2], tower: [1, 0], workshop: [1, 1] },
  rooms: [
    { id: 'library', name: 'Library', cell: [0, 0], portals: ['p-brackets', 'p-vault', 'p-pinch'], vaults: [{ id: 'v1', eq: '[6] [+] [5] = _ _ _' }], glass: true },
    { id: 'court', name: 'Courtyard', cell: [0, 1], tiles: ['3'], portals: ['p-start', 'p-chest', 'p-order'] },
    { id: 'workshop', name: 'Workshop', cell: [1, 1], portals: ['p-refill', 'p-squeeze', 'p-chain'], vaults: [{ id: 'v2', eq: '[4] [×] [16] = _ _ _' }] },
    { id: 'tower', name: 'Tower', cell: [1, 0], portals: ['p-shut', 'p-through', 'p-finale'] },
    { id: 'gate', name: 'Gate', cell: [0, 2], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'court', b: 'library', eq: '_ + _ = 11' },
    { id: 'h2', a: 'court', b: 'workshop', eq: '_ _ _ = 10' },
    { id: 'h3', a: 'workshop', b: 'tower', eq: '0 < _ ÷ _ < 1', stays: true },
    { id: 'h4', a: 'court', b: 'gate', eq: '( _ _ _ ) × ( _ _ _ ) = 81' },
  ],
};

export const PRIMARY: World = {
  id: 'primary', name: 'Primary World',
  about: 'Twelve levels and a hub, using only + − × ÷, brackets and inequalities.',
  trophy: 'Golden Primary Trophy',
  floors: [{ hub: arrange(HUB), levels: LEVELS.map(arrange) }],
};
