# Both Sides (working title)

A math puzzle game prototype. Collect numbers and operators, and place them in
equations to open doors and vaults.

Play it at https://lancehalberd.github.io/equality-prototype/. Every push to `main` rebuilds and
redeploys the site through `.github/workflows/pages.yml`.

Needs Node 22.18 or newer.

    npm install
    npm run dev      play at http://localhost:5173, rebuilt when you save
    npm run build    type-check and write dist/index.html, one file you can open or host
    npm test         math, rules, and a check that every level can be solved
    npm run solve    print a shortest solution for every level (add a world or level id for just that one)
    npm run find     the puzzle finder: search for good levels from a template

## Where things are

- `src/worlds/`: the worlds, each made of floors, and each floor a hub and its levels. Start here to make a level.
  `tower.ts` is the main game, and `secondary.ts` a harder tower on roots, geometry and algebra.
  `calculus.ts` is one for players who know some calculus.
- `src/game/layout.ts`: turns rooms on a grid into sizes and positions.
- `src/game/analyse.ts`: measures a puzzle: length, unused parts, spare tiles.
- `scripts/templates.ts`: outlines the puzzle finder fills in.
- `src/game/rules.ts`: picking up, placing, taking back, vault locking.
- `src/game/stars.ts`: counting the stars a level gives.
- `src/game/access.ts`: where the player stands and what they can reach.
- `src/game/solver.ts`: finds a shortest solution.
- `src/math/`: exact values (fractions, radicals, π, e) and reading a row of tiles.
- `src/ui/pictures.ts`: the pictures used in riddles.
- `src/ui/`: drawing, input, saved progress.

## Writing a level

What makes a level good is in [docs/level-design.md](docs/level-design.md). This is about how to write one down.

Equations are text, one token per space:

    _ _ 3 = 21                 two blanks, then a carved 3
    [12] = _ + _               a vault that starts out holding a 12
    [π] × 9 = π × _ ^ _        carved and held tiles can be mixed

    3 < _ _ _ < 4              a pinch, for doors and chests

Rooms are given as grid cells (`cell: [column, row]`) and `arrange` works
out the rest. Doors join cells that are next to each other.

A door belongs to rooms `a` and `b`. Its equation is changed from room `a`.
With `stays: true` it opens for good once solved and returns the tiles. With `twoWay: true`
it can be changed from both rooms; use that only where it matters, and `npm run solve`
prints how long the level would be without it.

A chest (`chests: [{ id, eq, tiles }]` in a room) does the job of a dead-end room behind a
door: solving it gives its tiles and returns the ones used. `hidden: true` shows "?" instead
of the contents.

A lamp (`lamps: [{ id, eq }]` in a room) holds a star that counts only if its equation is true
when the player reaches the exit, so its tiles have to stay there. `★` among a room's or
chest's tiles is a star to pick up. A level without a `reward` gives stars: one for
finishing, plus these. In a hub, `starChests: [{ id, stars, tiles }]` sell tiles for stars,
for good, so a test checks that the levels in reach always have a quarter more stars than the
chests in reach cost. `npm run solve` shows the fewest steps for each number of stars.

A forge (`forges: [{ id, eq: '_ _ _ = _' }]` in a room) turns what's on its left into one tile on
the right. While the player has that tile, the ones that made it are locked in, until a tile of
the same value comes back. It makes any value exactly, including negative numbers, fractions and
roots, so design puzzles that never need an odd one: a test compares the shortest solutions with
and without them. It needs at least one operator and doesn't take pictures. The solver counts
forging a tile, or giving it back, as one step.

A room's loose tiles go to the player as soon as it opens.

A picture is written `name:value`, such as `spider:8` or `pie3of8:3/8`. Players see only the
picture (`src/ui/pictures.ts`), and any equation holding one hides its value. The same picture
can have different values in different rooms. `clues` on a room are solved equations carved on
the wall that show how to read them. `riddle: true` on a chest hides all feedback. Riddle
chests may only hold stars. A lamp can hold a riddle's star too. The way out of a riddle level is an easy riddle itself, using only pictures
whose value is carved on the wall by itself. Every other equation there needs a picture too. So those levels
must be optional: a test checks that the hub has enough stars without them.

Nothing in a level moves unless the screen changes shape. `spotsIn` in `layout.ts` gives everything
in a room a box that depends only on the level, and spaces are all one size, so filling, solving
and emptying things changes nothing around them. Equations stack in rows (`_ _ _` over `= 10`) on
doors between rooms side by side, and wherever a room is too narrow for one line.

A letter is written like a picture, `x:4` or `y:−3`, and is worth the same everywhere in its level. The `clues` give
enough to work it out. Its value stays secret until the player opens a chest that asks for it and holds it:
`{ id: 'c1', eq: 'x:4 = _ _ _', tiles: ['x:4'] }`. Clues about letters don't make a level a riddle, so it has hints and can be
required. Letters don't go in a forge. Levels with a letter or a function of x in them don't offer decimals (`hasVariables` in `stars.ts`).

A letter the player sets is written `x:?`, as a tile or carved. One room has the panel that sets it:
`setters: [{ id: 's1', eq: '_ × x:? = 12', sets: 'x' }]`. It changes every x in the level at once, so doors and lamps can open or
shut, but a chest that was opened stays open. The letter needs exactly one value. While it has none, or could be two different
numbers, it's red and nothing with it in is true. A setter can use another one's letter. Keep these letters out of vaults and forges.

A negative number such as `−3` is one tile, so `−3 ^ 2` is 9. Use the real minus sign, −, not a hyphen.

`narrow: true` (or a width) on a room stacks its contents, so that a phone can show all of it.

Use `stays: true` for any door whose tiles nothing else wants. Making the player take them
back by hand is only worth it when a lamp, a vault or another plain door competes for them.

Rooms stand in one column on upright screens, with the finish at the top. If the doors branch
so that they can't, give the level an `upright` grid, as the hubs do.

Players can leave spaces blank, so a door like `_ _ _ = 5` opens with just a 5. To force
an operator, carve it: `_ + _ = 5`. Give a room `glass: true` to show what is
inside before the player gets there. Set `surprise: true` on a level to hide its reward.

The way back to the hub is on the left wall of the start room. If something is there,
set `entrance: 'right'` on the level.

Run `npm run solve` after a change. It lists the shortest route, which is a quick
way to spot shortcuts you did not intend.

## Functions of x

`x`, `sinx`, `cosx` and `lnx` are tiles that depend on x, and an equation with them has to hold for every x. Anything else is
written as its exact value, so `#3*x^2` is a carved 3x² and `#4*x^1;-1*x^2` is 4x − x². e can be raised to an x. Sums of
products of powers of these are exact; something like 1 ÷ (1 + x) is refused.

Carved frames work on what's inside them:

    d/dx( _ _ _ ) = #2*x^1         a derivative
    sin( _ _ _ ) = 1 ÷ 2           the sine of an angle in radians, or cos( _ ); π ÷ 6 and the like are exact
    ∫ _ _ _ _ _ dx = 9             an integral. The first two are the lower and upper limits
    det( _ _ _ _ ) = 6             a 2 by 2 determinant, row by row
    rect( _ _ ) tri( _ _ )         the area of a rectangle or right triangle, from its height and width
    disc( _ )                      the area of a circle, from its radius
    hyp( _ _ )                     the longest side of a right triangle, from the other two

Limits and entries take one number each and can't be left blank. A forge can have a frame on its left, and then a
single tile is enough to work on.

## Floors

A world is a list of `floors`, each a hub with its own levels, tiles and stars. Reaching the `goal`
room of a hub opens the next floor for good. Give that room's door `stays: true`. Worlds with more than one
floor get a floor switcher, and stairs down in place of the way out of the start room.

The `goal` room of the last hub holds the world's `trophy`. Reaching it opens the congratulations page, and the trophy then
shows beside the world in the Worlds list. A new world needs a picture in `src/ui/trophies/`, listed in `src/ui/trophies.ts`.

A floor with `trial: true` holds ideas being tried out. It is always open, is called "Trials", and is free of the rules below.
A world with `dots: true` shows × as a dot, so that it can't be mistaken for an x. Only the drawing changes: write × in its levels.

Leave out a world's `trophy` until its last floor is built, and the last room says there is more to come.

The towers keep to these rules, and tests check them: each floor adds operators to the one below, has
one riddle level, and can be finished without that riddle and any other two levels (any other one on Primary Tower's floor 1).
The riddle has a room to itself off the first room, marked `bonus: true` for a look of its own, behind a door with more
spaces than any other or one that opens at a number of stars: `eq: '', stars: 8, stays: true`. That counts every star won
on the floor, spent or not, and uses none up. A level has at most one chest with a star in it. Use other chests freely, and before adding a room that
would only act as one.

## Finding puzzles

    npm run find -- refill 30 2

fills the `refill` template with random tiles for 30 seconds (seed 2), solves every result, and
prints the best few: long shortest solution, nothing unused, few spare tiles, one way to finish.
It finds candidates. Choosing the good ones is still up to you: see [docs/level-design.md](docs/level-design.md), and `npm run review`.

## Words for agents and screen readers

The game shows no running commentary. What just happened, and what a held tile can do next, is still
written to `#status` on every move, hidden from view but present in the page's text and accessibility tree.
An agent that reads the page gets it; an agent that only looks at screenshots sees what a player sees.
Pass `true` as the second argument of `draw` to show a note to players too. Only hints that were asked for
and reasons for a refused move do.
