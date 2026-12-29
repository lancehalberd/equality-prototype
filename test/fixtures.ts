/** Small levels that only the tests use. Each shows one rule of the game at work. */
import { arrange, type LevelPlan } from '../src/game/layout.ts';
import type { Level } from '../src/game/types.ts';

const PLANS: LevelPlan[] = [
  {
    id: 'borrowed', title: 'Borrowed tiles', reward: '4',
    intro: 'Click a tile, then click a door’s blank space to place it. A true equation opens the door, and you can take your tiles back at any time.',
    hint: 'The first door only has to stay open long enough for you to collect what’s behind it.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['7', '×', '+'] },
      { id: 'b', cell: [0, 0], tiles: ['18'] },
      { id: 'x', cell: [1, 1], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ 3 = 21' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 25' },
    ],
  },
  {
    id: 'behind', title: 'Open for good', reward: '+',
    intro: 'Gold frames only need solving once, and you get your tiles straight back. A chest also gives you what’s inside. Click a room to walk there.',
    hint: 'The chest needs the + lying next to it, and two tiles you already have.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['2', '6', '×'] },
      { id: 'b', cell: [1, 1], tiles: ['+'], chests: [{ id: 'c1', eq: '_ _ _ = 8', tiles: ['3'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 12', stays: true },
      { id: 'd3', a: 'a', b: 'x', eq: '_ _ _ = 18' },
    ],
  },
  {
    id: 'vault', title: 'Two sides', reward: '×',
    intro: 'A vault holds tiles on one side. Make both sides equal and you can take from either side, but only from one side at a time.',
    hint: 'Put the 12 back where you found it and the other side unlocks again.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['5', '7'], vaults: [{ id: 'v1', eq: '[12] = _ + _' }], chests: [{ id: 'c1', eq: '_ − 5 = 7', tiles: ['4'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd2', a: 'a', b: 'x', eq: '_ × _ = 28' }],
  },
  {
    id: 'carry', title: 'What you can carry', reward: '−',
    intro: 'A door with arrows on both sides can be changed from either room. Take its tiles from the far side and it shuts behind you.',
    hint: 'You don’t have to open the door with the same tiles on the way back.',
    start: 'a',
    rooms: [
      { id: 'x', cell: [0, 0], goal: true },
      { id: 'a', cell: [0, 1], tiles: ['6'] },
      { id: 'b', cell: [1, 1], vaults: [{ id: 'v1', eq: '[2] × [3] = _' }], chests: [{ id: 'c1', eq: '_ ^ _ = 9', tiles: ['×'] }] },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 6', twoWay: true },
      { id: 'd2', a: 'a', b: 'x', eq: '_ ^ _ = 8' },
    ],
  },
  {
    id: 'euler', title: 'Powers of e', reward: 'e',
    intro: 'Multiplying powers of e adds their exponents, and anything except zero to the power of 0 is 1.',
    hint: 'A door that needs “something ^ 0” will accept the tile you need least.',
    start: 'a',
    rooms: [
      { id: 'x', cell: [0, 0], goal: true },
      { id: 'a', cell: [0, 1], tiles: ['2', '3', '0'], vaults: [{ id: 'v1', eq: '[e] × e ^ 4 = e ^ _ × e ^ _' }] },
      { id: 'b', cell: [1, 1], tiles: ['5'], chests: [{ id: 'c1', eq: '_ + _ = 5', tiles: ['6'] }] },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ ^ _ = 1' },
      { id: 'd3', a: 'a', b: 'x', eq: '√ ( _ ^ _ ) = e ^ _' },
    ],
  },
  {
    id: 's-forge', title: 'Hot metal',
    intro: 'A forge turns what’s on its left into a single tile. Take the tile, and what you used stays locked in until you bring one back.',
    hint: 'For 32, forge the part that would need brackets.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '4', '6', '+', '×'], forges: [{ id: 'f1', eq: '_ _ _ = _' }], chests: [{ id: 'c1', eq: '_ _ _ = 26', tiles: ['★'] }, { id: 'c2', eq: '_ _ _ = 32', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ = 24', stays: true }],
  },
  {
    id: 's-between', title: 'Dim lights',
    intro: 'These lamps only want to be somewhere in between.',
    hint: 'Keep the 8 and the 6 for the door.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['4', '9', '8', '7', '8', '6', '−', '÷', '÷'], lamps: [{ id: 'l1', eq: '2 < _ _ _ < 3' }, { id: 'l2', eq: '0 < _ _ _ < 1' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 2' }],
  },
];
export const FIXTURES: Level[] = PLANS.map(arrange);
