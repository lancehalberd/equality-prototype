/** Levels in the order they are met, then the hub that joins them. */
import type { Level } from './types.ts';

export const LEVELS: Level[] = [
  {
    id: 'borrowed', title: 'Borrowed tiles', reward: '4',
    intro: 'Click a tile to pick it up, then click a door’s blank space to place it. A true equation opens the door, and you can take your tiles back at any time.',
    hint: 'The first door only has to stay open long enough for you to collect what’s behind it.',
    start: 'a',
    rooms: [
      { id: 'a', x: 0, y: 254, w: 340, h: 170, tiles: ['7', '×', '+'] },
      { id: 'b', x: 0, y: 0, w: 340, h: 150, tiles: ['18'] },
      { id: 'x', x: 600, y: 254, w: 200, h: 170, goal: true },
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
      { id: 'a', x: 0, y: 234, w: 260, h: 190, tiles: ['2', '6', '×'] },
      { id: 'b', x: 530, y: 234, w: 370, h: 190, tiles: ['+'], chests: [{ id: 'c1', eq: '_ _ _ = 8', tiles: ['3'] }] },
      { id: 'x', x: 0, y: 0, w: 260, h: 130, goal: true },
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
      { id: 'a', x: 0, y: 0, w: 480, h: 260, tiles: ['5', '7'], vaults: [{ id: 'v1', eq: '[12] = _ + _' }], chests: [{ id: 'c1', eq: '_ − 5 = 7', tiles: ['4'] }] },
      { id: 'x', x: 740, y: 0, w: 190, h: 260, goal: true },
    ],
    doors: [{ id: 'd2', a: 'a', b: 'x', eq: '_ × _ = 28' }],
  },
  {
    id: 'twelve', title: 'Another way to say twelve', reward: '^',
    intro: 'A vault doesn’t mind what you put back, as long as the two sides are equal.',
    hint: 'You need the × from one side of the vault and the 4 from the other. What else makes 12?',
    start: 'a', entrance: 'right',
    rooms: [
      { id: 'a', x: 440, y: 0, w: 480, h: 260, tiles: ['8', '+', '4'], vaults: [{ id: 'v1', eq: '[2] [×] [6] = _ _ _' }], chests: [{ id: 'c1', eq: '_ _ _ = 12', tiles: ['9', '3', '+'] }] },
      { id: 'x', x: 0, y: 0, w: 180, h: 260, goal: true },
    ],
    doors: [{ id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 24' }],
  },
  {
    id: 'power', title: 'Upside down', reward: '2', surprise: true,
    intro: 'The ^ tile raises one number to the power of the next, so 5 ^ 2 is 25. The order matters.',
    hint: 'The same three tiles open both chests. For the door, aim past 32 and come back down.',
    start: 'a',
    rooms: [
      { id: 'a', x: 0, y: 0, w: 740, h: 170, tiles: ['2', '3', '^'], chests: [{ id: 'c1', eq: '_ _ _ = 8', tiles: ['4'] }, { id: 'c2', eq: '_ _ _ = 9', tiles: ['÷'], hidden: true }] },
      { id: 'x', x: 220, y: 274, w: 300, h: 120, goal: true },
    ],
    doors: [{ id: 'd3', a: 'a', b: 'x', eq: '_ _ _ _ _ = 32' }],
  },
  {
    id: 'carry', title: 'What you can carry', reward: '−',
    intro: 'A door with arrows on both sides can be changed from either room. Take its tiles from the far side and it shuts behind you.',
    hint: 'You don’t have to open the door with the same tiles on the way back.',
    start: 'a',
    rooms: [
      { id: 'x', x: 0, y: 0, w: 270, h: 130, goal: true },
      { id: 'a', x: 0, y: 234, w: 270, h: 260, tiles: ['6'] },
      { id: 'b', x: 530, y: 234, w: 370, h: 260, vaults: [{ id: 'v1', eq: '[2] × [3] = _' }], chests: [{ id: 'c1', eq: '_ ^ _ = 9', tiles: ['×'] }] },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 6', twoWay: true },
      { id: 'd2', a: 'a', b: 'x', eq: '_ ^ _ = 8' },
    ],
  },
  {
    id: 'root', title: 'Root cellar', reward: '√2',
    intro: 'The √ tile works on the number after it. A tile like √2 is a finished number of its own.',
    hint: '√8 is the same as 2 × √2, and also the same as √2 + √2.',
    start: 'a',
    rooms: [
      { id: 'a', x: 0, y: 0, w: 500, h: 260, tiles: ['2', '×', '√2'], vaults: [{ id: 'v1', eq: '[√] [8] = _ _ _' }], chests: [{ id: 'c1', eq: '_ _ × √2 = 4', tiles: ['+', '√2', '√2', '18'] }] },
      { id: 'x', x: 790, y: 0, w: 180, h: 260, goal: true },
    ],
    doors: [{ id: 'd2', a: 'a', b: 'x', eq: '_ _ _ _ = 6' }],
  },
  {
    id: 'circle', title: 'Full circle', reward: 'π', surprise: true,
    intro: 'π is exact here. No fraction or decimal will ever equal it, so the only way to match a π is with another π.',
    hint: 'Nine can be written as a power in more than one way.',
    start: 'a',
    rooms: [
      { id: 'x', x: 130, y: 0, w: 260, h: 120, goal: true },
      { id: 'a', x: 0, y: 224, w: 520, h: 260, tiles: ['2', '3', '4'], vaults: [{ id: 'v1', eq: '[π] × 9 = π × _ ^ _' }], chests: [{ id: 'c1', eq: '_ × 4 = π × _', tiles: ['9', '1'] }] },
    ],
    doors: [{ id: 'd2', a: 'a', b: 'x', eq: '2 × _ × _ = π × _ ^ _' }],
  },
  {
    id: 'euler', title: 'Powers of e', reward: 'e',
    intro: 'Multiplying powers of e adds their exponents, and anything except zero to the power of 0 is 1.',
    hint: 'A door that needs “something ^ 0” will accept the tile you need least.',
    start: 'a',
    rooms: [
      { id: 'x', x: 90, y: 0, w: 300, h: 130, goal: true },
      { id: 'a', x: 0, y: 234, w: 500, h: 200, tiles: ['2', '3', '0'], vaults: [{ id: 'v1', eq: '[e] × e ^ 4 = e ^ _ × e ^ _' }] },
      { id: 'b', x: 720, y: 234, w: 370, h: 200, tiles: ['5'], chests: [{ id: 'c1', eq: '_ + _ = 5', tiles: ['6'] }] },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ ^ _ = 1' },
      { id: 'd3', a: 'a', b: 'x', eq: '√ ( _ ^ _ ) = e ^ _' },
    ],
  },
];

export const HUB: Level = {
  id: 'hub', title: 'The house',
  intro: 'Each archway leads to a level with its own clean set of tiles. Finish one to win a tile you keep here.',
  hint: 'The last door needs almost everything you can win. Its right side is a good clue to which tiles those are.',
  start: 'atrium',
  rooms: [
    { id: 'gallery', name: 'Gallery', x: 0, y: 0, w: 540, h: 200, portals: ['twelve', 'power', 'carry'], glass: true },
    { id: 'atrium', name: 'Atrium', x: 0, y: 304, w: 540, h: 200, tiles: ['3'], portals: ['borrowed', 'behind', 'vault'] },
    { id: 'rotunda', name: 'Rotunda', x: 790, y: 304, w: 430, h: 200, portals: ['root', 'circle'] },
    { id: 'tower', name: 'Tower', x: 790, y: 0, w: 430, h: 200, portals: ['euler'] },
    { id: 'garden', name: 'Garden', x: 0, y: 608, w: 1220, h: 120, goal: true },
  ],
  doors: [
    { id: 'h1', a: 'atrium', b: 'gallery', eq: '_ _ _ = 7', stays: true },
    { id: 'h2', a: 'atrium', b: 'rotunda', eq: '_ _ _ = 16', stays: true },
    { id: 'h3', a: 'rotunda', b: 'tower', eq: '_ × √2 × _ = 6', stays: true },
    { id: 'h4', a: 'atrium', b: 'garden', eq: '_ _ _ _ _ _ _ = 9 × π − e' },
  ],
};

export const levelById = (id: string): Level => (id === 'hub' ? HUB : LEVELS.find(l => l.id === id)!);
/** The hub as the solver sees it: every reward is a tile lying in the room that holds its level. */
export const hubWithRewards = (): Level => ({
  ...HUB,
  rooms: HUB.rooms.map(r => ({ ...r, tiles: [...(r.tiles ?? []), ...(r.portals ?? []).map(p => levelById(p).reward!)] })),
});
