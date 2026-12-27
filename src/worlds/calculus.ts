/**
 * A tower for players who know some calculus, linear algebra and trig. Tiles can be functions of x, and
 * carved frames work on what is put inside them: derivatives, integrals and determinants.
 *
 *   Floor 1: x, sin x and cos x. Derivatives, areas, 2 by 2 determinants, and a forge that differentiates.
 *
 * It is built one floor at a time, so it has no trophy yet. It keeps to the same rules as Primary Tower.
 */
import { arrange, type LevelPlan } from '../game/layout.ts';
import type { World } from '../game/types.ts';

// 2x, 3x², 4x − x², cos x + 4 and 2 sin x, each as one carved tile.
const TWO_X = '#2*x^1', THREE_X2 = '#3*x^2', PARABOLA = '#4*x^1;-1*x^2', COS_4 = '#1*cos^1;4', TWO_SIN = '#2*sin^1';

const FIRST: LevelPlan[] = [
  {
    id: 'c1-slopes', title: 'Slopes',
    intro: 'd/dx takes the derivative of whatever you put in its brackets. x is a tile, like a number.',
    hint: 'Only one of these needs a power. There’s another way to write x².',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['x', 'x', 'x', '2', '3', '^', '×'], lamps: [{ id: 'l1', eq: `d/dx( _ _ _ ) = ${THREE_X2}` }] },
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
      { id: 'a', cell: [0, 0], tiles: ['x', '2', '3', '4', '7', '9', '^', '+'], chests: [{ id: 'c1', eq: 'd/dx( _ _ _ ) = 1', tiles: ['−'] }], lamps: [{ id: 'l1', eq: '_ _ _ = 5' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: `d/dx( _ _ _ + _ ) = ${TWO_X}` }],
  },
  {
    id: 'c1-area', title: 'Under the curve',
    intro: 'An integral is the area under a curve, from the lower limit to the upper one. The two spaces beside the ∫ are the limits, and each takes one number.',
    hint: 'Swapping the limits turns an area negative. The curve sin x has an area of 2 under its first hump.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['0', '0', '1', '2', '3', 'π', 'x', 'sinx', '^'], lamps: [{ id: 'l1', eq: '∫ _ _ _ _ _ dx = −9' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: '∫ _ _ _ dx = 2' }],
  },
  {
    id: 'c1-det', title: 'Rows and columns',
    intro: 'Four numbers between bars are a determinant: top left times bottom right, minus top right times bottom left.',
    hint: 'A determinant is 0 when one row is a multiple of the other. Two rows can be the same.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 0], tiles: ['1', '1', '2', '6', '6'], chests: [{ id: 'c1', eq: 'det( _ _ _ _ ) = 6', tiles: ['2', '4', '5'] }], lamps: [{ id: 'l1', eq: 'det( _ _ _ _ ) = 0' }] },
      { id: 'x', cell: [1, 0], goal: true },
    ],
    doors: [{ id: 'd1', a: 'a', b: 'x', eq: 'det( _ _ _ _ ) = −2' }],
  },
  {
    id: 'c1-trip', title: 'Round trip',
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
    id: 'c1-finale', title: 'All at once',
    intro: 'Derivatives, areas and a determinant, all after the same tiles.',
    hint: 'The door between the rooms can be opened with x × x as well as x ^ 2. For the lamp, count backwards from 3.',
    start: 'a',
    rooms: [
      { id: 'a', cell: [0, 1], tiles: ['x', 'x', 'x', '2', '4', '^', '+'] },
      { id: 'b', cell: [1, 1], tiles: ['0', '3', 'sinx', '×'], lamps: [{ id: 'l1', eq: '∫ _ _ _ dx = −6' }], chests: [{ id: 'c1', eq: `d/dx( _ _ _ _ _ ) = ${COS_4}`, tiles: ['★'] }] },
      { id: 'x', cell: [0, 0], goal: true },
    ],
    doors: [
      { id: 'd1', a: 'a', b: 'b', eq: `d/dx( _ _ _ ) = ${TWO_X}` },
      { id: 'd2', a: 'a', b: 'x', eq: `det( _ _ _ _ ) = ${PARABOLA}` },
    ],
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
  intro: 'Each archway leads to a level. Levels give stars, and stars open the blue chests here.',
  hint: 'The numbers in the vault are the ones the last door wants. Integrating a derivative gives back what you started with: its value at the top limit, minus its value at the bottom one.',
  start: 'gate',
  rooms: [
    { id: 'gate', name: 'Gatehouse', cell: [0, 1], tiles: ['x', '2', '^'], portals: ['c1-slopes', 'c1-constant', 'c1-area'], starChests: [{ id: 'k1', stars: 2, tiles: ['x'] }, { id: 'k2', stars: 1, tiles: ['×'] }] },
    { id: 'riddle', name: 'Bonus riddle', cell: [0, 0], portals: ['c1-graphs'], bonus: true, glass: true },
    { id: 'lab', name: 'Laboratory', cell: [1, 1], tiles: ['+'], portals: ['c1-det', 'c1-trip', 'c1-finale'], vaults: [{ id: 'v1', eq: 'det( [3] [1] [3] [4] ) = _ _ _' }], starChests: [{ id: 'k3', stars: 2, tiles: ['x'] }, { id: 'k4', stars: 3, tiles: ['7'] }] },
    { id: 'stairs', cell: [1, 0], goal: true },
  ],
  doors: [
    { id: 'h1', a: 'gate', b: 'lab', eq: `d/dx( _ _ _ ) = ${TWO_X}` },
    { id: 'h2', a: 'lab', b: 'stairs', eq: '∫ _ _ d/dx( _ _ _ ) dx = 26', stays: true },
    { id: 'h3', a: 'gate', b: 'riddle', eq: '', stars: 8, stays: true },
  ],
};

export const CALCULUS: World = {
  id: 'calculus', name: 'Calculus Tower',
  about: 'For players who know some calculus. One floor so far, with derivatives, areas, determinants and a little trig.',
  floors: [{ hub: arrange(FIRST_HUB), levels: FIRST.map(arrange) }],
};
