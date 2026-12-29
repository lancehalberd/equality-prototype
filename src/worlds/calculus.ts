/**
 * A tower for players who know some calculus, linear algebra and trig. Tiles can be functions of x, and
 * carved frames work on what is put inside them: derivatives, integrals and determinants. It keeps to the
 * same rules as Primary Tower. Each floor starts with a room for each idea, and mixes them later.
 *
 *   Floor 1: derivatives, integrals and determinants of numbers, with parts of them filled in. No trig yet.
 *   Floor 2: sin and cos, of x and of angles, integrals from scratch, determinants of functions, and forges for both.
 *   Floor 3: eˣ and ln x, and a letter k that the player sets.
 */
import { arrange, type LevelPlan } from '../game/layout.ts';
import type { World } from '../game/types.ts';

// 2x, 3x², 12x², 3 cos x, 2 sin x, −2 sin x and 2 cos x, each as one carved tile.
const TWO_X = '#2*x^1', THREE_X2 = '#3*x^2', TWELVE_X2 = '#12*x^2', THREE_COS = '#3*cos^1';
const TWO_SIN = '#2*sin^1', MINUS_TWO_SIN = '#-2*sin^1', TWO_COS = '#2*cos^1';

const FIRST: LevelPlan[] = [
  {
    id: 'c1-slopes', title: 'Slopes',
    intro: 'd/dx takes the derivative of whatever you put in its brackets. x is a tile, like a number.',
    hint: 'Only one of these has to use a power. There’s more than one way to write x², and more than one way to write 2x.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['x', 'x', 'x', 'x', '2', '3', '^', '^', '×', '+'], lamps: [{ id: 'l1', eq: `d/dx( _ _ _ ) = ${THREE_X2}` }, { id: 'l2', eq: 'd/dx( _ _ _ ) = 2' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: `d/dx( _ _ _ ) = ${TWO_X}` }],
  },
  {
    id: 'c1-constant', title: 'Plus a constant',
    intro: 'Adding a number to a curve moves it up or down, but doesn’t change its slope.',
    hint: 'The door needs the 2, so the lamp has to do without it. The door’s last number can be anything the lamp doesn’t want.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['x', '2', '3', '4', '7', '9', '^', '+'], chests: [{ id: 'c1', eq: 'd/dx( _ + _ ) = 1', tiles: ['−'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 5' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: `d/dx( _ _ _ + _ ) = ${TWO_X}` }],
  },
  {
    id: 'c1-range', title: 'Between the limits',
    intro: '∫ is the area under a curve between two limits. The upper space is where it ends, and the lower one is where it starts.',
    hint: 'Integrating 2x gives x², so the door wants two squares that are 16 apart. Going backwards, from a bigger number to a smaller one, makes the area negative.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['0', '0', '3', '3', '4', '4', '5'], lamps: [{ id: 'l1', eq: `∫ _ _ ${THREE_X2} dx = 37` }, { id: 'l2', eq: `∫ _ _ ${TWO_X} dx = −9` }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: `∫ _ _ ${TWO_X} dx = 16` }],
  },
  {
    id: 'c1-within', title: 'What goes inside',
    intro: 'This time the limits are set, and you choose what to integrate. It can have an x in it, or be just a number. The vault gives up its curve for anything of the same area.',
    hint: 'The vault’s area is 4. Trade 1 + 3 for what’s in it, then buy those back with a line that slopes down. The area under a level line is a rectangle, and the lamp can be done that way.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '3', '3', 'x', '+', '−'], vaults: [{ id: 'v1', eq: '∫ 0 2 [2] [×] [x] dx = _ _ _' }], lamps: [{ id: 'l1', eq: '∫ 0 1 _ _ _ dx = 6' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '∫ 0 2 _ _ _ dx = 4' }],
  },
  {
    id: 'c1-corners', title: 'Two corners',
    intro: 'Four numbers between bars are a determinant: top left times bottom right, minus top right times bottom left.',
    hint: 'For the door, your two numbers have to multiply to 12. For the lamp, to 6. There are two ways to do each.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '2', '3', '4', '6'], lamps: [{ id: 'l1', eq: 'det( 5 _ _ 1 ) = −1' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'det( _ 4 1 _ ) = 8' }],
  },
  {
    id: 'c1-det', title: 'Rows and columns',
    intro: 'Now all four numbers are up to you.',
    hint: 'A determinant is 0 when one row is a multiple of the other. Two rows can be the same.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '1', '2', '6', '6'], chests: [{ id: 'c1', eq: 'det( _ _ _ _ ) = 6', tiles: ['2', '4', '5'] }], lamps: [{ id: 'l1', eq: 'det( _ _ _ _ ) = 0' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'det( _ _ _ _ ) = −2' }],
  },
  {
    id: 'c1-graphs', title: 'Reading graphs', intro: 'A riddle, if you want one. The same line can be worth two different things. There are enough tiles for everything here, but only just.', hint: '',
    start: 'a',
    // A marked slope is worth rise over run, and a shaded part its area. Both lamps: 9 ÷ 2, 4 − 6 and 1 + 7.
    rooms: [
      {
        id: 'a', cell: [0, 0], clues: ['slope2:2 = 2', 'area3x2:6 = 6', 'slope1:1 + fall1:−1 = 0'], tiles: ['1', '2', '4', '6', '7', '9', '+', '−', '÷'],
        lamps: [{ id: 'l1', eq: 'ramp3:9/2 = _ _ _' }, { id: 'l2', eq: 'top:0 + fall2:−2 = _ _ _' }],
      },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'slope2:2 + area3x2:6 = _ _ _' }],
  },
];

const FIRST_HUB: LevelPlan = {
  id: 'c1-hub', title: 'Floor 1',
  intro: 'One room each for derivatives, integrals and matrices. Levels give stars, and stars open the blue chests here.',
  hint: 'The integral of a derivative gives back what you started with: its value at the top limit, minus its value at the bottom one. The last door can be done without a power.',
  start: 'slopes',
  rooms: [
    { id: 'slopes', name: 'Derivatives', cell: [0, 1], tiles: ['x', '3', '×'], portals: ['c1-slopes', 'c1-constant'], starChests: [{ id: 'k1', stars: 2, tiles: ['x'] }, { id: 'k2', stars: 1, tiles: ['^'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 2], portals: ['c1-graphs'], bonus: true, glass: true },
    { id: 'areas', name: 'Integrals', cell: [1, 1], tiles: ['0', '5'], portals: ['c1-range', 'c1-within'], starChests: [{ id: 'k3', stars: 2, tiles: ['4'] }, { id: 'k4', stars: 1, tiles: ['2'] }] },
    { id: 'grids', name: 'Matrices', cell: [1, 0], tiles: ['+', 'x'], portals: ['c1-corners', 'c1-det'], starChests: [{ id: 'k5', stars: 2, tiles: ['3'] }, { id: 'k6', stars: 1, tiles: ['1'] }] },
    { id: 'stairs', cell: [0, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'slopes', b: 'areas', eq: 'd/dx( _ _ _ ) = 3' },
    { id: 'h2', a: 'areas', b: 'grids', eq: '∫ _ _ _ dx = 10' },
    { id: 'h3', a: 'grids', b: 'stairs', eq: '∫ 0 _ d/dx( _ _ _ ) dx = 8', stays: true },
    { id: 'h4', a: 'slopes', b: 'riddle', eq: '', stars: 8, stays: true },
  ],
};

const SECOND: LevelPlan[] = [
  {
    id: 'c2-angles', title: 'Special angles',
    intro: 'Here the spaces are inside the sine and cosine. Angles are in radians, so π is half a turn.',
    hint: 'The cosine of π ÷ 6 is √3 ÷ 2, and that takes both ÷ tiles. So look for an angle to use in the door that doesn’t need one.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['0', '2', '3', '6', '6', 'π', 'π', '÷', '÷', '√'], chests: [{ id: 'c1', eq: 'sin( _ _ _ ) = cos( _ _ _ )', tiles: ['★'] }], lamps: [{ id: 'l1', eq: 'cos( _ _ _ ) = _ _ ÷ _' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '_ × sin( _ _ _ ) = _' }],
  },
  {
    id: 'c2-waves', title: 'Waves',
    intro: '',
    hint: 'The lamp with open spaces on both sides can take the × and both 2s. How else can you double a wave? The derivative of cos x is −sin x.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '2', 'x', 'sinx', 'sinx', 'cosx', 'cosx', '+', '+', '×'], lamps: [{ id: 'l1', eq: `d/dx( _ _ _ ) = ${MINUS_TWO_SIN}` }, { id: 'l2', eq: 'd/dx( _ _ _ ) = _ _' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: `d/dx( _ _ _ ) = ${TWO_COS}` }],
  },
  {
    id: 'c2-half', title: 'Half a turn',
    intro: '',
    hint: 'A cosine of an angle is only a number, so the door wants something with a constant slope. Which slopes can you make without a ÷?',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['2', '3', '4', '6', 'x', 'x', 'π', 'π', '÷', '÷', '−'], chests: [{ id: 'c1', eq: 'cos( _ _ _ ) × _ = 2', tiles: ['★'] }], lamps: [{ id: 'l1', eq: 'sin( _ _ _ ) = _ ÷ _' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'd/dx( _ _ _ ) = cos( _ _ _ )' }],
  },
  {
    id: 'c2-trip', title: 'Round trip',
    intro: 'This forge differentiates what you put in it, and gives you the answer as a single tile. What you used stays locked in until you bring one back.',
    hint: 'Everything here wants sin x, and you only have one. What has sin x as its derivative?',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['sinx', 'cosx', '+', '−'], forges: [{ id: 'f1', eq: 'd/dx( _ _ ) = _' }], chests: [{ id: 'c1', eq: `_ _ _ = ${TWO_SIN}`, tiles: ['★'] }], lamps: [{ id: 'l1', eq: '∫ 0 π _ dx = 2' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'd/dx( _ ) = cosx' }],
  },
  {
    id: 'c2-build', title: 'From scratch',
    intro: 'Now the limits and the inside are both up to you.',
    hint: 'The area under a level line is a rectangle, and that’s the way through the door. Save the x’s: x + x from 1 to 4 is one of the lamps.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['0', '1', '3', '4', '4', '5', '6', 'x', 'x', 'x', '+'], lamps: [{ id: 'l1', eq: '∫ _ _ _ dx = 8' }, { id: 'l2', eq: '∫ _ _ _ _ _ dx = 15' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '∫ _ _ _ dx = 12' }],
  },
  {
    id: 'c2-area', title: 'Under the curve',
    intro: 'This forge turns an area into a number.',
    hint: 'Swapping the limits turns an area negative. The curve sin x has an area of 2 under its first hump. Forge that for the chest, then use it on the door.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['0', '2', '4', 'x', 'sinx', 'π', '×'], forges: [{ id: 'f1', eq: '∫ _ _ _ dx = _' }], lamps: [{ id: 'l1', eq: '∫ _ _ _ dx = −6' }], chests: [{ id: 'c1', eq: '∫ _ _ _ _ _ dx = 12', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '∫ _ _ _ dx = 2' }],
  },
  {
    id: 'c2-turn', title: 'Rotation chest',
    intro: 'This forge makes a determinant into a single tile, and holds what it used until you bring that tile back.',
    hint: 'cos² x + sin² x is 1, but a determinant takes away. So first forge something with a minus in it. The lamp needs a different tile from the same forge.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['0', '1', '2', '3', 'sinx', 'sinx', 'cosx', 'cosx'], forges: [{ id: 'f1', eq: 'det( _ _ _ _ ) = _' }], chests: [{ id: 'c1', eq: 'det( _ _ _ _ ) = 1', tiles: ['★'] }], lamps: [{ id: 'l1', eq: '∫ 0 π _ dx = 6' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'd/dx( _ ) = cosx' }],
  },
  {
    id: 'c2-finale', title: 'All at once',
    intro: '',
    hint: 'With x in one corner, a determinant makes a line, and you can choose its slope and where it starts. The last door doesn’t need x at all.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['0', '1', '3', '4', 'x', 'sinx', '×'] },
      { id: 'b', cell: [1, 1], tiles: ['2', '3', 'cosx'], lamps: [{ id: 'l1', eq: '∫ 0 _ det( _ _ _ _ ) dx = 8' }], chests: [{ id: 'c1', eq: 'd/dx( det( _ _ _ _ ) ) = −3', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: `d/dx( _ _ _ ) = ${THREE_COS}` },
      { id: 'd2', a: 'a', b: 'x', eq: '∫ _ _ _ dx = 6' },
    ],
  },
  {
    id: 'c2-dials', title: 'Dials',
    intro: 'A riddle, if you want one. The wall shows you what to look at on a dial. Lighting both lamps takes every tile.',
    hint: '',
    start: 'a',
    // A dial is worth the height of its tip: the sine. Both lamps: 6 ÷ 4, −1 ÷ 2 and 1 + 1.
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['turn90:1 = 1', 'turn30:1/2 + turn150:1/2 = turn90:1'], tiles: ['1', '1', '2', '4', '6', '−1', '+', '÷', '÷'], lamps: [{ id: 'l1', eq: 'turn90:1 + turn30:1/2 = _ _ _' }, { id: 'l2', eq: 'turn210:−1/2 = _ _ _' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'turn90:1 + turn90:1 = _ _ _' }],
  },
];

const SECOND_HUB: LevelPlan = {
  id: 'c2-hub', title: 'Floor 2',
  intro: 'Sines and cosines, then whole integrals, and then everything together.',
  hint: 'sin x has an area of 2 under its first hump, or −2 going backwards, but there are plainer ways. The stairs want two squares that are 12 apart.',
  start: 'waves',
  rooms: [
    { id: 'waves', name: 'Trig', cell: [0, 1], tiles: ['x', 'sinx', 'cosx'], portals: ['c2-angles', 'c2-waves', 'c2-half', 'c2-trip'], starChests: [{ id: 'k1', stars: 2, tiles: ['−'] }, { id: 'k2', stars: 3, tiles: ['sinx'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 2], portals: ['c2-dials'], bonus: true, glass: true },
    { id: 'areas', name: 'Integrals', cell: [1, 1], tiles: ['0', '4'], portals: ['c2-build', 'c2-area'], starChests: [{ id: 'k3', stars: 2, tiles: ['2'] }, { id: 'k4', stars: 2, tiles: ['π'] }] },
    { id: 'roof', name: 'Rooftop', cell: [1, 0], tiles: ['^'], portals: ['c2-turn', 'c2-finale'], starChests: [{ id: 'k5', stars: 3, tiles: ['×'] }, { id: 'k6', stars: 2, tiles: ['2'] }] },
    { id: 'stairs', cell: [0, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'waves', b: 'areas', eq: 'd/dx( _ _ ) = _' },
    { id: 'h2', a: 'areas', b: 'roof', eq: '∫ _ _ _ dx = −2' },
    { id: 'h3', a: 'roof', b: 'stairs', eq: '∫ _ _ d/dx( _ _ _ ) dx = 12', stays: true },
    { id: 'h4', a: 'waves', b: 'riddle', eq: '', stars: 13, stays: true },
  ],
};

const THIRD: LevelPlan[] = [
  {
    id: 'c3-own', title: 'Its own slope',
    intro: 'eˣ is its own derivative.',
    hint: 'The last space of the door can take any number, since a constant has no slope. Pick the one nothing else needs. For the lamp, integrating eˣ gives eˣ again.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['0', '1', '2', '3', 'e', 'e', 'x', 'x', 'x'], lamps: [{ id: 'l1', eq: '∫ _ _ _ ^ _ dx = e − 1' }, { id: 'l2', eq: `d/dx( _ ^ _ ) = ${TWO_X}` }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'd/dx( _ ^ _ + _ ) = e ^ x' }],
  },
  {
    id: 'c3-powers', title: 'Powers of e',
    intro: 'Multiplying powers of e adds their exponents, and a square root halves them.',
    hint: 'The door only needs one number that is double another. The vault needs two that add up to 8, and 0 and 8 are the ones nothing else wants. For the lamp, e can be a limit.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['0', '1', '2', '3', '4', '6', '8'], vaults: [{ id: 'v1', eq: '[e] × e ^ 7 = e ^ _ × e ^ _' }], lamps: [{ id: 'l1', eq: '∫ _ _ _ dx = 2 × e − 2' }], chests: [{ id: 'c1', eq: '√ ( _ ^ _ ) = e ^ _', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '√ ( e ^ _ ) = e ^ _' }],
  },
  {
    id: 'c3-ln', title: 'Natural log',
    intro: 'ln x has 1 ÷ x as its derivative.',
    hint: 'That makes ln e the area under 1 ÷ x from 1 to e, which is 1. Multiply the curve by 3 and the area is 3. For the chest, forge a limit.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '1', '3', '3', 'e', 'e', 'lnx', '+'], forges: [{ id: 'f1', eq: '_ _ _ = _' }], lamps: [{ id: 'l1', eq: '∫ _ _ _ dx = 1' }], chests: [{ id: 'c1', eq: '∫ _ _ _ dx = 9', tiles: ['★'] }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '∫ _ _ _ ÷ x dx = _' }],
  },
  {
    id: 'c3-tune', title: 'Fine tuning',
    intro: 'You decide what k is worth. The green panel sets it for the whole level, and a k is red while it has no value.',
    hint: 'The chest stays open, even if you change k afterwards. So it can have a k of its own.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['0', '1', '2', '3', '4', '5'], setters: [{ id: 's1', eq: 'k:? = _', sets: 'k' }], chests: [{ id: 'c1', eq: '∫ 0 k:? _ dx = 10', tiles: ['★'] }], lamps: [{ id: 'l1', eq: `d/dx( k:? × x ^ _ ) = ${TWELVE_X2}` }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: `∫ _ k:? ${TWO_X} dx = 16` }],
  },
  {
    id: 'c3-flat', title: 'Falling flat',
    intro: 'A determinant of 0 squashes everything flat. Any equation can set k, as long as k can only be one number.',
    hint: 'The lamp needs k squared to be your two numbers multiplied together. The chest needs a different k, so do that one first.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '1', '2', '4', '8', '9'], setters: [{ id: 's1', eq: '_ × k:? = _', sets: 'k' }], chests: [{ id: 'c1', eq: 'det( _ k:? _ k:? ) = 20', tiles: ['★'] }], lamps: [{ id: 'l1', eq: 'det( k:? _ _ k:? ) = 0' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'det( k:? _ 1 _ ) = 10' }],
  },
  {
    id: 'c3-mix', title: 'Moving limits',
    intro: 'A chest stays open, even if you change k afterwards.',
    hint: 'k ^ 3 = 8 makes k 2, and k ^ 1 = 8 makes it 8. The chest needs one and the lamp the other.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '2', '3', '4', '5', 'x', 'x', 'k:?'], setters: [{ id: 's1', eq: 'k:? ^ _ = 8', sets: 'k' }], chests: [{ id: 'c1', eq: 'd/dx( _ × _ ) = _', tiles: ['×', '★'] }], lamps: [{ id: 'l1', eq: '∫ 0 k:? _ _ _ dx = 48' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '∫ _ _ k:? dx = 8' }],
  },
  {
    id: 'c3-finale', title: 'Everything moves',
    intro: '',
    hint: 'No single k is right for everything, so ask what each equation needs k to be. The first door can be opened with more than one k, and the last one can too.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['1', '2', '4', '6', 'x'], setters: [{ id: 's1', eq: 'det( 1 k:? _ _ ) = 2', sets: 'k' }] },
      { id: 'b', cell: [1, 1], tiles: ['3', '3', 'x'], lamps: [{ id: 'l1', eq: 'det( k:? _ _ k:? ) = 10' }], chests: [{ id: 'c1', eq: '∫ 0 k:? _ dx = 2', tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: '∫ 0 k:? _ dx = 4' },
      { id: 'd2', a: 'a', b: 'x', eq: 'd/dx( _ × _ ) = k:?' },
    ],
  },
  {
    id: 'c3-stretch', title: 'Stretch and flip',
    intro: 'A riddle, if you want one. Each picture shows what a matrix does to a small square. Lighting both lamps takes every tile.',
    hint: '',
    start: 'a',
    // Each is worth its determinant: its area, negative when it is mirrored. Both lamps: 8 ÷ 2, 1 − 3 and 9 − 8.
    rooms: [
      { id: 'a', cell: [0, 0], clues: ['wide2:2 = 2', 'flip1:−1 = −1'], tiles: ['1', '2', '3', '8', '8', '9', '−', '−', '÷'], lamps: [{ id: 'l1', eq: 'wide2:2 + lean2:2 = _ _ _' }, { id: 'l2', eq: 'flip2:−2 = _ _ _' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'wide2:2 + flip1:−1 = _ _ _' }],
  },
];

const THIRD_HUB: LevelPlan = {
  id: 'c3-hub', title: 'Floor 3',
  intro: 'eˣ and ln x, then a letter that you set, and then everything together.',
  hint: 'The last door is gold, so it stays open once it’s been true for a moment. k can go back to what it was after that.',
  start: 'growth',
  rooms: [
    { id: 'growth', name: 'eˣ and ln x', cell: [0, 1], tiles: ['e', 'x', 'x', '4'], portals: ['c3-own', 'c3-powers', 'c3-ln'], starChests: [{ id: 'k1', stars: 2, tiles: ['6'] }, { id: 'k2', stars: 1, tiles: ['^'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 2], portals: ['c3-stretch'], bonus: true, glass: true },
    { id: 'knobs', name: 'Your choice', cell: [1, 1], tiles: ['5', '6'], setters: [{ id: 's1', eq: 'k:? = _', sets: 'k' }], portals: ['c3-tune', 'c3-flat'], starChests: [{ id: 'k3', stars: 2, tiles: ['9'] }, { id: 'k4', stars: 1, tiles: ['6'] }] },
    { id: 'roof', name: 'Rooftop', cell: [1, 0], tiles: ['5', '+'], portals: ['c3-mix', 'c3-finale'], starChests: [{ id: 'k5', stars: 3, tiles: ['x'] }, { id: 'k6', stars: 2, tiles: ['4'] }] },
    { id: 'stairs', cell: [0, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'growth', b: 'knobs', eq: 'd/dx( _ ^ _ ) = e ^ _' },
    { id: 'h2', a: 'knobs', b: 'roof', eq: 'det( k:? _ _ k:? ) = 1' },
    { id: 'h3', a: 'roof', b: 'stairs', eq: '∫ 0 k:? _ _ _ dx = 8', stays: true },
    { id: 'h4', a: 'growth', b: 'riddle', eq: '', stars: 12, stays: true },
  ],
};

export const CALCULUS: World = {
  id: 'calculus', name: 'Calculus Tower', dots: true, trophy: 'Golden Calculus Trophy',
  about: 'For players who know some calculus. Derivatives, integrals and determinants, then trig, then eˣ and ln x.',
  floors: [
    { hub: arrange(FIRST_HUB), levels: FIRST.map(arrange) },
    { hub: arrange(SECOND_HUB), levels: SECOND.map(arrange) },
    { hub: arrange(THIRD_HUB), levels: THIRD.map(arrange) },
  ],
};
