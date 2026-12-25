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
    id: 'behind', title: 'Shut it behind you', reward: '+',
    intro: 'Click a room to walk there. Arrows on a door show which side its equation can be changed from. With arrows on both sides, you can walk through and take the tiles with you.',
    hint: 'From the middle room you can empty the first door, use its tiles on the next one, and put them back to get home.',
    start: 'a',
    rooms: [
      { id: 'a', x: 0, y: 234, w: 260, h: 180, tiles: ['2', '6', '×'] },
      { id: 'b', x: 510, y: 234, w: 260, h: 180, tiles: ['+'] },
      { id: 'c', x: 510, y: 0, w: 260, h: 130, tiles: ['3'] },
      { id: 'x', x: 0, y: 0, w: 260, h: 130, goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 12', panel: 'both' },
      { id: 'd2', a: 'b', b: 'c', eq: '_ _ _ = 8' },
      { id: 'd3', a: 'a', b: 'x', eq: '_ _ _ = 18' },
    ],
  },
  {
    id: 'vault', title: 'Two sides', reward: '×',
    intro: 'A vault holds tiles on one side. Make both sides equal and you can take from either side, but only from one side at a time.',
    hint: 'Put the 12 back where you found it and the other side unlocks again.',
    start: 'a',
    rooms: [
      { id: 'a', x: 0, y: 234, w: 380, h: 200, tiles: ['5', '7'], vaults: [{ id: 'v1', eq: '[12] = _ + _' }] },
      { id: 'b', x: 0, y: 0, w: 380, h: 130, tiles: ['4'] },
      { id: 'x', x: 640, y: 234, w: 190, h: 200, goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ − 5 = 7' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ × _ = 28' },
    ],
  },
  {
    id: 'twelve', title: 'Another way to say twelve', reward: '^',
    intro: 'A vault doesn’t mind what you put back, as long as the two sides are equal. The room above has a glass wall, so you can plan ahead.',
    hint: 'You need the × from one side of the vault and the 4 from the other. What else makes 12?',
    start: 'a', entrance: 'right',
    rooms: [
      { id: 'a', x: 440, y: 234, w: 400, h: 200, tiles: ['8', '+', '4'], vaults: [{ id: 'v1', eq: '[2] [×] [6] = _ _ _' }] },
      { id: 'b', x: 440, y: 0, w: 400, h: 130, tiles: ['9', '3', '+'], glass: true },
      { id: 'x', x: 0, y: 234, w: 180, h: 200, goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 12' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 24' },
    ],
  },
  {
    id: 'power', title: 'Upside down', reward: '2', surprise: true,
    intro: 'The ^ tile raises one number to the power of the next, so 5 ^ 2 is 25. The order matters.',
    hint: 'The same three tiles open both upper doors. For the last door, aim past 32 and come back down.',
    start: 'a',
    rooms: [
      { id: 'a', x: 0, y: 224, w: 640, h: 110, tiles: ['2', '3', '^'] },
      { id: 'b', x: 0, y: 0, w: 300, h: 120, tiles: ['4'] },
      { id: 'c', x: 340, y: 0, w: 300, h: 120, tiles: ['÷'] },
      { id: 'x', x: 170, y: 438, w: 300, h: 120, goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 8' },
      { id: 'd2', a: 'a', b: 'c', eq: '_ _ _ = 9' },
      { id: 'd3', a: 'a', b: 'x', eq: '_ _ _ _ _ = 32' },
    ],
  },
  {
    id: 'root', title: 'Root cellar', reward: '√2',
    intro: 'The √ tile works on the number after it. A tile like √2 is a finished number of its own.',
    hint: '√8 is the same as 2 × √2, and also the same as √2 + √2.',
    start: 'a',
    rooms: [
      { id: 'a', x: 0, y: 0, w: 420, h: 200, tiles: ['2', '×', '√2'], vaults: [{ id: 'v1', eq: '[√] [8] = _ _ _' }] },
      { id: 'b', x: 0, y: 304, w: 420, h: 130, tiles: ['+', '√2', '√2', '18'] },
      { id: 'x', x: 710, y: 0, w: 180, h: 200, goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ × √2 = 4' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ _ = 6' },
    ],
  },
  {
    id: 'circle', title: 'Full circle', reward: 'π', surprise: true,
    intro: 'π is exact here. No fraction or decimal will ever equal it, so the only way to match a π is with another π.',
    hint: 'Nine can be written as a power in more than one way.',
    start: 'a',
    rooms: [
      { id: 'x', x: 130, y: 0, w: 260, h: 120, goal: true },
      { id: 'a', x: 0, y: 224, w: 520, h: 200, tiles: ['2', '3', '4'], vaults: [{ id: 'v1', eq: '[π] × 9 = π × _ ^ _' }] },
      { id: 'b', x: 800, y: 224, w: 200, h: 200, tiles: ['9', '1'] },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ × 4 = π × _' },
      { id: 'd2', a: 'a', b: 'x', eq: '2 × _ × _ = π × _ ^ _' },
    ],
  },
  {
    id: 'euler', title: 'Powers of e', reward: 'e',
    intro: 'Multiplying powers of e adds their exponents, and anything except zero to the power of 0 is 1.',
    hint: 'A door that needs “something ^ 0” will accept the tile you need least.',
    start: 'a',
    rooms: [
      { id: 'x', x: 90, y: 0, w: 300, h: 130, goal: true },
      { id: 'a', x: 0, y: 234, w: 500, h: 200, tiles: ['2', '3', '0'], vaults: [{ id: 'v1', eq: '[e] × e ^ 4 = e ^ _ × e ^ _' }] },
      { id: 'b', x: 720, y: 234, w: 220, h: 200, tiles: ['5', '+'] },
      { id: 'c', x: 690, y: 0, w: 280, h: 130, tiles: ['6'], glass: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ ^ _ = 1' },
      { id: 'd2', a: 'b', b: 'c', eq: '_ _ _ = 5' },
      { id: 'd3', a: 'a', b: 'x', eq: '√ ( _ ^ _ ) = e ^ _' },
    ],
  },
];

export const HUB: Level = {
  id: 'hub', title: 'The house',
  intro: 'Each archway leads to a level with its own clean set of tiles. Finish one to win a tile you keep here.',
  hint: 'Doors here follow the same rules. Once you have finished what’s behind one, its tiles are yours to reuse.',
  start: 'atrium',
  rooms: [
    { id: 'gallery', name: 'Gallery', x: 0, y: 0, w: 540, h: 200, portals: ['twelve', 'power'], glass: true },
    { id: 'atrium', name: 'Atrium', x: 0, y: 304, w: 540, h: 200, tiles: ['3'], portals: ['borrowed', 'behind', 'vault'] },
    { id: 'rotunda', name: 'Rotunda', x: 790, y: 304, w: 430, h: 200, portals: ['root', 'circle'] },
    { id: 'tower', name: 'Tower', x: 790, y: 0, w: 430, h: 200, portals: ['euler'] },
    { id: 'garden', name: 'Garden', x: 0, y: 608, w: 1220, h: 120, goal: true },
  ],
  doors: [
    { id: 'h1', a: 'atrium', b: 'gallery', eq: '_ _ _ = 12' },
    { id: 'h2', a: 'atrium', b: 'rotunda', eq: '_ _ _ = 16', panel: 'both' },
    { id: 'h3', a: 'rotunda', b: 'tower', eq: '_ × √2 × _ = 6', panel: 'both' },
    { id: 'h4', a: 'atrium', b: 'garden', eq: '_ _ _ _ _ _ _ = 9 × π + e' },
  ],
};

export const levelById = (id: string): Level => (id === 'hub' ? HUB : LEVELS.find(l => l.id === id)!);
/** The hub as the solver sees it: every reward is a tile lying in the room that holds its level. */
export const hubWithRewards = (): Level => ({
  ...HUB,
  rooms: HUB.rooms.map(r => ({ ...r, tiles: [...(r.tiles ?? []), ...(r.portals ?? []).map(p => levelById(p).reward!)] })),
});
