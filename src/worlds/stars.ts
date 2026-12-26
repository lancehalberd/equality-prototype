/**
 * An experiment with stars. Finishing any of these levels is easy; leaving with every star is not.
 * Stars open star chests in the hub, which hold the tiles for its doors.
 */
import { arrange, type LevelPlan } from '../game/layout.ts';
import type { World } from '../game/types.ts';

export const LEVELS: LevelPlan[] = [
  {
    id: 's-lamp', title: 'Leave a light on',
    intro: 'A lamp’s star shines while its equation is true. Leave the level with the lamp still lit, and the star is yours.',
    hint: 'There are two ways to make 12. Only one of them leaves you enough to light the lamp.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '4', '6', '+', '×'], lamps: [{ id: 'l1', eq: '_ _ _ = 8' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 12' }],
  },
  {
    id: 's-extra', title: 'Extra credit',
    intro: 'The way out is simple. The chests are harder, and you can leave them if you like. Stars from chests are yours to keep once you finish.',
    hint: 'The same three numbers do everything here. The last chest needs the brackets.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '4', '7', '+', '×'], chests: [{ id: 'c1', eq: '_ _ _ _ _ = 30', tiles: ['★'] }, { id: 'c2', eq: '_ _ _ _ _ = 18', tiles: ['(', ')'] }, { id: 'c3', eq: '_ _ _ _ _ _ _ = 22', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ = 15', stays: true }],
  },
  {
    id: 's-share', title: 'Shared out',
    intro: 'Two lamps and a door, all wanting the same tiles.',
    hint: 'There’s only one ÷ and one +, so decide who gets those first.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['3', '9', '7', '2', '9', '3', '−', '÷', '+', '−'], lamps: [{ id: 'l1', eq: '_ _ _ = 4' }, { id: 'l2', eq: '_ _ _ = 1' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ _ = 5' }],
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
  {
    id: 's-borrow', title: 'Sixes',
    intro: 'The door and the lamp both want a 6. The vault can help with one of them.',
    hint: 'Neither 6 needs the vault’s numbers, but one of them needs a tile you spent getting there. What else is worth 12?',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['5', '1', '7', '+', '−'], vaults: [{ id: 'v1', eq: '[12] [×] [1] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 6' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 6' }],
  },
  {
    id: 's-shut', title: 'Behind closed doors',
    intro: 'A lamp stays lit after its door has closed. So do the tiles you left in it.',
    hint: 'You’ll go through this door twice. There are two ways to make 4, and the lamp needs a tile from one of them.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['2', '8', '1', '÷', '+'] },
      { id: 'b', cell: [1, 1], tiles: ['2', '+'], lamps: [{ id: 'l1', eq: '_ _ _ = 3' }], chests: [{ id: 'c1', eq: '_ _ _ _ _ = 9', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 4' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 10' },
    ],
  },
  {
    id: 's-full', title: 'Full house',
    intro: 'Three extra stars. Getting out is quick, but taking all of them with you is the hardest thing here.',
    hint: 'Get the chest first, while nothing is tied up. At the end, the lamps take 3 + 6 and 1 + 4.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['6', '3', '4', '+', '+'], vaults: [{ id: 'v1', eq: '[1] [×] [7] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 9' }] },
      { id: 'b', cell: [1, 1], tiles: ['2', '4', '×'], lamps: [{ id: 'l2', eq: '_ _ _ = 5' }], chests: [{ id: 'c1', eq: '_ _ _ _ _ = 16', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 10' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 8' },
    ],
  },
  {
    id: 's-legs', title: 'Menagerie', intro: 'The wall shows you how to read the pictures.', hint: '',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['dog:4 = 4', 'dog:4 + bird:2 = 6'], tiles: ['2', '5', '6', '7', '+', '×'], chests: [{ id: 'c1', eq: 'ant:6 + bird:2 = _ _ _', tiles: ['★'], riddle: true }, { id: 'c2', eq: 'spider:8 + ant:6 + snake:0 = _ _ _', tiles: ['★'], riddle: true }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'dog:4 + dog:4 + dog:4 = _ _ _', stays: true }],
  },
  {
    id: 's-sides', title: 'Gallery', intro: 'Some of these pictures are tiles, so you can carry them.', hint: '',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['triangle:3 = 3', 'square:4 + triangle:3 = 7'], tiles: ['2', '9', '+', '×', 'triangle:3', 'pentagon:5', 'hexagon:6', 'octagon:8'], chests: [{ id: 'c1', eq: 'heptagon:7 + square:4 = _ _ _', tiles: ['★'], riddle: true }, { id: 'c2', eq: '_ × _ = 40', tiles: ['★'], riddle: true }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'triangle:3 + triangle:3 = _ _ _', stays: true }],
  },
  {
    id: 's-area', title: 'Two walls', intro: 'The same pictures don’t have to mean the same thing in every room.', hint: '',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], clues: ['tile2x2:4 = 4', 'half2x2:3 = 3'], tiles: ['2', '5', '8', '9', '+', '×'], chests: [{ id: 'c1', eq: 'tile3x2:4 + ell:6 = _ _ _', tiles: ['★'], riddle: true }] },
      { id: 'b', cell: [1, 1], clues: ['tile2x2:4 = 4', 'tile3x2:6 = 6'], chests: [{ id: 'c2', eq: 'tile3x3:9 + ell:3 + half2x2:2 = _ _ _', tiles: ['★'], riddle: true }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: 'tile3x3:4 + tile2x2:4 + half2x2:3 = _ _ _', stays: true },
      { id: 'd2', a: 'a', b: 'x', eq: 'tile2x2:4 + half2x2:3 = _ _ _', stays: true },
    ],
  },
  {
    id: 's-slices', title: 'Slices', intro: 'These pictures are smaller than 1.', hint: '',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['pie1of4:1/4 = 1 ÷ 4', 'pie1of2:1/2 + pie1of4:1/4 = 3 ÷ 4'], tiles: ['3', '4', '6', '+', '÷', 'pie1of2:1/2', 'pie1of3:1/3', 'pie1of6:1/6', 'pie3of8:3/8'], chests: [{ id: 'c1', eq: 'pie3of8:3/8 + pie1of8:1/8 = _ ÷ _', tiles: ['★'], riddle: true }, { id: 'c2', eq: '_ + _ + _ = 1', tiles: ['★'], riddle: true }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'pie1of4:1/4 + pie1of4:1/4 + pie1of4:1/4 = _ ÷ _', stays: true }],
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
    id: 's-spend', title: 'What it costs',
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
    id: 's-chain', title: 'Two fires',
    intro: 'What one forge makes, the other can use.',
    hint: '77 is 7 × 11, and 54 is 6 × 9.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['3', '4', '5', '6', '+', '+', '×'], forges: [{ id: 'f1', eq: '_ _ _ = _' }, { id: 'f2', eq: '_ _ _ = _' }], chests: [{ id: 'c1', eq: '_ _ _ = 77', tiles: ['★'] }, { id: 'c2', eq: '_ = 54', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ = 30', stays: true }],
  },
];

const HUB: LevelPlan = {
  id: 's-hub', title: 'Star World',
  intro: 'Every level gives a star for finishing, and more if you look for them. Stars open the blue chests, for good. There are more than you need.',
  hint: 'There are two pairs of numbers here that make 10. For the gate, think of 64 as 63 + 1.',
  start: 'yard', entrance: 'left',
  upright: { gate: [0, 0], yard: [0, 1], riddles: [0, 2], loft: [1, 0], study: [1, 1], smithy: [1, 2] },
  rooms: [
    { id: 'gate', name: 'Gate', cell: [1, 0], goal: true },
    { id: 'yard', name: 'Yard', cell: [1, 1], tiles: ['4', '+'], portals: ['s-lamp', 's-extra', 's-share'], starChests: [{ id: 'k1', stars: 2, tiles: ['6'] }, { id: 'k2', stars: 2, tiles: ['4'] }, { id: 'k3', stars: 2, tiles: ['÷'] }] },
    { id: 'study', name: 'Study', cell: [2, 1], portals: ['s-between', 's-borrow'], vaults: [{ id: 'v1', eq: '[4] [×] [1] = _ _ _' }], starChests: [{ id: 'k4', stars: 2, tiles: ['9'] }, { id: 'k5', stars: 2, tiles: ['×'] }] },
    { id: 'riddles', name: 'Riddle room', cell: [0, 1], narrow: 340, portals: ['s-legs', 's-sides', 's-area', 's-slices'], glass: true },
    { id: 'smithy', name: 'Smithy', cell: [0, 0], portals: ['s-forge', 's-spend', 's-chain'], glass: true },
    { id: 'loft', name: 'Loft', cell: [2, 0], portals: ['s-shut', 's-full'], starChests: [{ id: 'k6', stars: 3, tiles: ['7'] }, { id: 'k7', stars: 3, tiles: ['9'] }] },
  ],
  doors: [
    { id: 'h0', a: 'yard', b: 'riddles', eq: '_ = 4', stays: true },
    { id: 'h4', a: 'riddles', b: 'smithy', eq: '_ = 4', stays: true },
    { id: 'h1', a: 'yard', b: 'study', eq: '_ _ _ = 10' },
    { id: 'h2', a: 'study', b: 'loft', eq: '_ _ _ = 24', stays: true },
    { id: 'h3', a: 'yard', b: 'gate', eq: '_ _ _ _ _ = 64' },
  ],
};

export const STARS: World = {
  id: 'stars', name: 'Star World',
  about: 'An experiment. Seven levels with extra stars to go after, four with picture riddles, three with a tile forge, and a hub that doesn’t need them all.',
  trophy: 'Golden Star Trophy',
  floors: [{ hub: arrange(HUB), levels: LEVELS.map(arrange) }],
};
