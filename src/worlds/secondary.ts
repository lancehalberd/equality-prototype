/**
 * A second tower, for players who have had a year of algebra and geometry. It keeps to the rules of
 * Primary Tower, and all of that tower's operators are allowed from the start.
 *
 *   Floor 1: powers, square roots and negative numbers.
 *   Floor 2: geometry. A room each for areas, circles and right triangles, then one that mixes them.
 *   Floor 3: algebra. First letters to work out, then letters the player sets, then the two together.
 */
import { arrange, type LevelPlan } from '../game/layout.ts';
import type { World } from '../game/types.ts';

const FIRST: LevelPlan[] = [
  {
    id: 'a1-power', title: 'To the power of',
    intro: '^ raises one number to the power of the next, so 5 ^ 2 is 5 × 5. The order matters.',
    hint: '64 is a power of 2, of 4 and of 8. The lamp for 10 has only one way that leaves the 3s alone, and it settles which of them the door gets.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '3', '4', '6', '8', '^', '^', '+'], lamps: [{ id: 'l1', eq: '_ _ _ = 10' }, { id: 'l2', eq: '_ _ _ = 27' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 64' }],
  },
  {
    id: 'a1-odd', title: 'Odd and even',
    intro: 'A negative number is one tile here. It stays whole when you raise it to a power, so −4 squared is −4 × −4. The forge turns an answer into a single tile.',
    hint: 'Only an odd power of a negative number is negative. 81 is a power of 3, and the forge can make the other number.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['−2', '−2', '2', '2', '3', '^', '×'], forges: [{ id: 'f1', eq: '_ _ _ = _' }], lamps: [{ id: 'l1', eq: '_ _ _ = −4' }], chests: [{ id: 'c1', eq: '_ _ _ = 81', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = −8' }],
  },
  {
    id: 'a1-root', title: 'Square deal',
    intro: '√ goes in front of a number. √ 49 is 7, because 7 × 7 is 49.',
    hint: 'The door takes a 7, which is √ 49. For the lamp, the power comes out of the vault, and the 1 can go back in by itself.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['√', '49', '4', '5', '+', '−'], vaults: [{ id: 'v1', eq: '[1] [^] [2] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 16' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ = 12' }],
  },
  {
    id: 'a1-cellar', title: 'Root cellar',
    intro: 'The √ tile works on the number after it. A tile like √2 is a finished number of its own.',
    hint: '√ 8 is worth the same as 2 × √2, and as √2 + √2. For the door, 6 is also √ 36, and 36 is 18 × 2. That leaves √ 16 for the lamp.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '16', '+', '×', '√', '√2'], vaults: [{ id: 'v1', eq: '[√] [8] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ _ = 4' }], chests: [{ id: 'c1', eq: '_ _ × √2 = 4', tiles: ['√2', '√2', '18'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ _ = 6' }],
  },
  {
    id: 'a1-zero', title: 'To the power of nothing',
    intro: 'Anything except 0, to the power of 0, is 1.',
    hint: 'The first door doesn’t care which number you raise to 0, so use one that nothing else needs yet. A square root halves a power: √ (3 ^ 6) is 3 ^ 3.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['0', '3', '4', '6'] },
      { id: 'b', cell: [1, 1], tiles: ['2'], lamps: [{ id: 'l1', eq: '√ ( _ ^ _ ) = 27' }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ ^ _ = 1' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ ^ _ = 16' },
    ],
  },
  {
    id: 'a1-carry', title: 'What you can carry',
    intro: 'This door can be changed from either room. Take its tiles from the far side and it shuts behind you.',
    hint: 'You don’t have to open the door with the same tiles on the way back: 9 is the square of 3, and of −3. −3 − 5 pays for the vault.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['−3', '2', '2', '^', '−'] },
      { id: 'b', cell: [1, 1], tiles: ['5'], vaults: [{ id: 'v1', eq: '[−2] [^] [3] = _ _ _' }], lamps: [{ id: 'l1', eq: '_ _ _ = 4' }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '_ _ _ = 9', twoWay: true },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 8' },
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
  intro: 'Powers, square roots and negative numbers. Levels give stars, and stars open the blue chests here.',
  hint: 'There’s more than one way to make 16, and the vault’s 16 is one of them. For the stairs, think of 126 as 128 − 2.',
  start: 'foyer',
  rooms: [
    { id: 'foyer', name: 'Foyer', cell: [0, 1], tiles: ['2', '4', '^'], portals: ['a1-power', 'a1-odd'], starChests: [{ id: 'k1', stars: 2, tiles: ['−1'] }, { id: 'k2', stars: 1, tiles: ['−'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 2], portals: ['a1-cold'], bonus: true, glass: true },
    { id: 'cloister', name: 'Cloister', cell: [1, 1], tiles: ['√'], portals: ['a1-root', 'a1-cellar', 'a1-zero'], vaults: [{ id: 'v1', eq: '[16] [÷] [2] = _ _ _' }], starChests: [{ id: 'k3', stars: 2, tiles: ['4'] }, { id: 'k4', stars: 2, tiles: ['+'] }] },
    { id: 'belfry', name: 'Belfry', cell: [1, 0], tiles: ['−'], portals: ['a1-carry', 'a1-finale'], starChests: [{ id: 'k5', stars: 3, tiles: ['7'] }, { id: 'k6', stars: 2, tiles: ['×'] }] },
    { id: 'stairs', cell: [0, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'foyer', b: 'cloister', eq: '_ _ _ = 16' },
    { id: 'h2', a: 'cloister', b: 'belfry', eq: '_ _ _ = −1' },
    { id: 'h3', a: 'belfry', b: 'stairs', eq: '_ _ _ _ _ = 126', stays: true },
    { id: 'h4', a: 'foyer', b: 'riddle', eq: '', stars: 10, stays: true },
  ],
};

const SECOND: LevelPlan[] = [
  {
    id: 'a2-plans', title: 'Floor plans',
    intro: 'The gold part of a figure is what counts: here, its area. The spaces beside it are lengths, one for the height and one for the width.',
    hint: 'A right triangle is half of a rectangle, so its two sides multiply to 24 here. Only one way through the door leaves enough for both lamps.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '3', '4', '6', '8', '9'], lamps: [{ id: 'l1', eq: 'tri( _ _ ) = 12' }, { id: 'l2', eq: 'rect( _ _ ) = 18' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'rect( _ _ ) = 12' }],
  },
  {
    id: 'a2-halves', title: 'Half measures',
    intro: 'Half of an odd number falls between two whole ones. The vault compares areas, and it doesn’t mind which shapes they come from.',
    hint: '31 and a half is half of 63. The lamp needs the 4 from the vault. Pay for it with 2 and 9 first, then with the two 6s, to get those back.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '6', '6', '7', '9'], vaults: [{ id: 'v1', eq: 'tri( [4] [9] ) = rect( _ _ )' }], lamps: [{ id: 'l1', eq: 'rect( _ _ ) = 8' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '31 < tri( _ _ ) < 32' }],
  },
  {
    id: 'a2-trade', title: 'Full circle',
    intro: 'A circle’s area is π times its radius squared. The space is the radius. There is a π in the vault, if you can pay for it.',
    hint: 'The vault is worth a circle of radius 3, and the chest gives you a spare 3. For the lamp, one square less another is 12.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '4', '12', '16'], vaults: [{ id: 'v1', eq: '[π] × [9] = disc( _ )' }], lamps: [{ id: 'l1', eq: 'disc( _ ) − disc( _ ) = _ × _' }], chests: [{ id: 'c1', eq: 'disc( _ ) = _ × _', tiles: ['3'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'disc( _ ) = _ × π' }],
  },
  {
    id: 'a2-long', title: 'The long way round',
    intro: 'This figure is worth the length of its longest side, in gold. The forge makes that length into a tile, so it can be a side of the next triangle.',
    hint: 'For the chest, 8 and 15 give 17, and two of your tiles make 15. That triangle has to come out of the forge again to light the lamp.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['5', '6', '8', '9', '12'], forges: [{ id: 'f1', eq: 'hyp( _ _ ) = _' }], lamps: [{ id: 'l1', eq: 'hyp( _ _ ) = 15' }], chests: [{ id: 'c1', eq: 'hyp( _ _ ) = 17', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'hyp( _ _ ) = 10' }],
  },
  {
    id: 'a2-square', title: 'Squaring the circle',
    intro: 'A length doesn’t have to be a whole number.',
    hint: 'One side of the door’s rectangle can be π. The vault keeps its value while you trade one side for the other, so you can swap your numbers for the ones inside. For the lamp, √ 8 is a length too.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '2', '4', '13', '16', '16', 'π', '√'], vaults: [{ id: 'v1', eq: 'rect( [8] [2] ) = tri( _ _ )' }], lamps: [{ id: 'l1', eq: 'hyp( _ _ ) = _ _' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'disc( _ ) = rect( _ _ )' }],
  },
  {
    id: 'a2-ground', title: 'Ground plan',
    intro: '',
    hint: 'You’ll need the 3 and 4 again, so close the first door behind you once you’ve been inside. The way out is 24 − 12.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['2', '3', '3', '4', '8'] },
      { id: 'b', cell: [1, 1], tiles: ['6', '9', '+', 'π'], lamps: [{ id: 'l1', eq: 'disc( _ ) = rect( _ _ )' }], chests: [{ id: 'c1', eq: 'tri( _ _ ) = _ _ _', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: 'hyp( _ _ ) = 5' },
      { id: 'd2', a: 'a', b: 'x', eq: 'rect( _ _ ) − tri( _ _ ) = 12' },
    ],
  },
  {
    id: 'a2-paper', title: 'Two walls',
    intro: 'A riddle, if you want one. The same pictures don’t have to mean the same thing in every room. Lighting both lamps takes every tile.',
    hint: '',
    start: 'a',
    // The first room counts sides, and the second one squares. Both lamps: 1 + 6, 2 × 5 and 4 + 7.
    rooms: [
      { id: 'a', cell: [0, 1], clues: ['tile2x2:4 = 4', 'half2x2:3 = 3'], tiles: ['1', '2', '4', '5', '6', '7', '+', '+', '×'], lamps: [{ id: 'l1', eq: 'tile3x2:4 + ell:6 = _ _ _' }] },
      { id: 'b', cell: [1, 1], clues: ['tile2x2:4 = 4', 'tile3x2:6 = 6'], lamps: [{ id: 'l2', eq: 'tile3x3:9 + half2x2:2 = _ _ _' }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: 'tile3x3:4 + tile3x2:4 = _ _ _', stays: true },
      { id: 'd2', a: 'a', b: 'x', eq: 'tile2x2:4 + half2x2:3 = _ _ _' },
    ],
  },
];

const SECOND_HUB: LevelPlan = {
  id: 'a2-hub', title: 'Floor 2',
  intro: 'Geometry. There’s a room each for areas, circles and right triangles, and then one that mixes them.',
  hint: 'The same tiles have to open several doors here, so look for a second way to make each one. For the stairs, a triangle of 4 is part of the answer.',
  start: 'areas',
  rooms: [
    { id: 'areas', name: 'Areas', cell: [0, 2], tiles: ['3', '4', '6'], portals: ['a2-plans', 'a2-halves'], starChests: [{ id: 'k1', stars: 2, tiles: ['5'] }, { id: 'k2', stars: 1, tiles: ['3'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [1, 2], portals: ['a2-paper'], bonus: true, glass: true },
    { id: 'circles', name: 'Circles', cell: [0, 1], tiles: ['2', 'π'], portals: ['a2-trade'], starChests: [{ id: 'k3', stars: 1, tiles: ['2'] }] },
    { id: 'corners', name: 'Right triangles', cell: [1, 1], tiles: ['4'], portals: ['a2-long'], starChests: [{ id: 'k4', stars: 2, tiles: ['4'] }] },
    { id: 'roof', name: 'Rooftop', cell: [1, 0], tiles: ['5'], portals: ['a2-square', 'a2-ground'], starChests: [{ id: 'k5', stars: 3, tiles: ['3'] }, { id: 'k6', stars: 2, tiles: ['4'] }] },
    { id: 'stairs', cell: [0, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'areas', b: 'circles', eq: 'rect( _ _ ) = 12' },
    { id: 'h2', a: 'circles', b: 'corners', eq: 'disc( _ ) = _ × π' },
    { id: 'h3', a: 'corners', b: 'roof', eq: 'hyp( _ _ ) = 5' },
    { id: 'h4', a: 'roof', b: 'stairs', eq: 'rect( _ _ ) + tri( _ _ ) = 34', stays: true },
    { id: 'h5', a: 'areas', b: 'riddle', eq: '', stars: 10, stays: true },
  ],
};

const THIRD: LevelPlan[] = [
  {
    id: 'at-one', title: 'What is x?',
    intro: 'The wall tells you about x. Prove you know what it’s worth by opening the chest, and x is yours to use as a tile.',
    hint: 'Take the 2 away from 14, and what’s left is three x’s. x has two ways to open the door, and only one leaves enough for the lamp.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['3 × x:4 + 2 = 14'], tiles: ['1', '3', '6', '8', '+', '×'], chests: [{ id: 'c1', eq: 'x:4 = _ _ _', tiles: ['x:4'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 9' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ _ _ = 12' }],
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
  {
    id: 'a3-set', title: 'You decide',
    intro: 'Now you decide what x is worth. The green panel sets it for the whole level, and an x is red while it has no value.',
    hint: 'The door and the lamp share one x. What could it be, if both have to be true at once?',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '4', '5', '6'], setters: [{ id: 's1', eq: 'x:? = _', sets: 'x' }], lamps: [{ id: 'l1', eq: 'x:? + _ = 8' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'x:? × _ = 12' }],
  },
  {
    id: 'a3-back', title: 'Work backwards',
    intro: 'The green panel doesn’t have to say x = something. Any equation will do, as long as x can only be one number.',
    hint: 'For the lamp, x is 3. That leaves a 5 for the door, and the forge can make one.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '2', '3', '4', '+', '×'], setters: [{ id: 's1', eq: '_ × x:? = 12', sets: 'x' }], forges: [{ id: 'f1', eq: '_ _ _ = _' }], lamps: [{ id: 'l1', eq: 'x:? ^ _ = 9' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'x:? + _ = 8' }],
  },
  {
    id: 'a3-chain', title: 'Knock-on effect',
    intro: 'Changing x changes y as well.',
    hint: 'For the lamp, y can be 6 or 36. x + y has to be 9 at the same time.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '2', '3', '4', '6'], setters: [{ id: 's1', eq: 'x:? = _', sets: 'x' }, { id: 's2', eq: 'y:? = _ × x:? − _', sets: 'y' }], lamps: [{ id: 'l1', eq: 'y:? ^ _ = 36' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'x:? + y:? = 9' }],
  },
  {
    id: 'a3-swap', title: 'Change of mind',
    intro: 'A chest stays open, even if you change x afterwards.',
    hint: 'The chest and the lamp don’t need x to be the same number. Open the chest first, with x worth 3.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '2', '3', '4', '5', '6'], setters: [{ id: 's1', eq: '_ − x:? = _', sets: 'x' }], chests: [{ id: 'c1', eq: '_ × x:? + _ = 23', tiles: ['★'] }], lamps: [{ id: 'l1', eq: 'x:? ^ _ = 8' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'x:? × x:? + _ = 10' }],
  },
  {
    id: 'a3-finale', title: 'Power play',
    intro: 'If two different numbers would do, x has no value.',
    hint: 'x ^ 2 = 64 is no good, because x could be 8 or −8. The other powers here are fine. x needs to be 64 for a while, and 4 at the end.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['1', '2', '4', '6', '+', 'x:?'], setters: [{ id: 's1', eq: 'x:? ^ _ = 64', sets: 'x' }] },
      { id: 'b', cell: [1, 1], tiles: ['3', '5', '+'], lamps: [{ id: 'l1', eq: '_ × x:? + _ = 14' }], chests: [{ id: 'c1', eq: '_ _ _ = 67', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: 'x:? ÷ _ = 16' },
      { id: 'd2', a: 'a', b: 'x', eq: '_ _ _ = 9' },
    ],
  },
  {
    id: 'a3-fruit', title: 'Fruit bowl',
    intro: 'A riddle, if you want one. Each kind of fruit has its own price, and each shop has its own prices. Lighting both lamps takes every tile.',
    hint: '',
    start: 'a',
    // An apple is 3 and a pear 5 in the first shop, then 7 and 2. Both lamps: 8 − 2, 4 + 7 and 3 × 3.
    rooms: [
      { id: 'a', cell: [0, 1], clues: ['apple1:3 = 3', 'pear2:10 + apple1:3 = 13'], tiles: ['2', '3', '3', '4', '7', '8', '+', '×', '−'], lamps: [{ id: 'l1', eq: 'pear1:5 + apple2:6 = _ _ _' }] },
      { id: 'b', cell: [1, 1], clues: ['apple1:7 = 7', 'pear2:4 + apple1:7 = 11'], lamps: [{ id: 'l2', eq: 'apple1:7 + pear1:2 = _ _ _' }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: 'pear1:5 + pear1:5 = _ _ _', stays: true },
      { id: 'd2', a: 'a', b: 'x', eq: 'apple1:3 + apple1:3 = _ _ _' },
    ],
  },
];

const THIRD_HUB: LevelPlan = {
  id: 'a3-hub', title: 'Floor 3',
  intro: 'Algebra. First, letters that you work out. Further on, letters that you set.',
  hint: 'The first letter is worth 6, and the second can be set with it. For the last door, think of y squared.',
  start: 'unknowns',
  rooms: [
    { id: 'unknowns', name: 'Unknowns', cell: [0, 1], clues: ['x:6 + x:6 + x:6 = 18'], tiles: ['x:6', '2', '5', '+'], portals: ['at-one', 'at-two'], starChests: [{ id: 'k1', stars: 2, tiles: ['4'] }, { id: 'k2', stars: 2, tiles: ['−'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 2], portals: ['a3-fruit'], bonus: true, glass: true },
    { id: 'switches', name: 'Your choice', cell: [1, 1], tiles: ['3'], setters: [{ id: 's1', eq: 'y:? = _', sets: 'y' }], portals: ['a3-set', 'a3-back', 'a3-chain'], starChests: [{ id: 'k3', stars: 2, tiles: ['2'] }, { id: 'k4', stars: 1, tiles: ['5'] }] },
    { id: 'roof', name: 'Rooftop', cell: [1, 0], tiles: ['2'], portals: ['a3-swap', 'a3-finale'], starChests: [{ id: 'k5', stars: 3, tiles: ['−'] }, { id: 'k6', stars: 2, tiles: ['8'] }] },
    { id: 'stairs', cell: [0, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'unknowns', b: 'switches', eq: '_ _ _ = 8' },
    { id: 'h2', a: 'switches', b: 'roof', eq: '_ × y:? = 24' },
    { id: 'h3', a: 'roof', b: 'stairs', eq: 'y:? ^ _ _ _ = 33', stays: true },
    { id: 'h4', a: 'unknowns', b: 'riddle', eq: '', stars: 10, stays: true },
  ],
};

export const SECONDARY: World = {
  id: 'secondary', name: 'Secondary Tower', dots: true, trophy: 'Golden Secondary Trophy',
  about: 'For after a year of algebra and geometry. Powers and roots, then areas and right triangles, then letters.',
  floors: [
    { hub: arrange(FIRST_HUB), levels: FIRST.map(arrange) },
    { hub: arrange(SECOND_HUB), levels: SECOND.map(arrange) },
    { hub: arrange(THIRD_HUB), levels: THIRD.map(arrange) },
  ],
};
