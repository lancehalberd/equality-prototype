# What makes a good level

These are preferences, not rules. The rules that every tower must keep are in the [README](../README.md#floors),
and the tests check them. Read this before making or changing a level, and add to it when a playtest teaches something new.

## A level is a puzzle, not an example

- Teaching something is fine, but there has to be a challenge beyond the equations that teach it.
- Give the player real decisions. Most equations should have more than one answer, and the equations should compete for the
  same tiles, so that the first way out you find often costs you a star.
- Mixing subjects isn't enough to make a level. Each one needs a reason to be there. A determinant that builds the line you
  then integrate has a job. One that only sits next to an integral feels forced.
- One answer for each equation can still work, when the challenge is the order: closing a door behind you, using a forge twice, or
  setting x to one value for a chest and another for the door.
- **Never determined all the way through.** When testing a level, do the steps with only one answer first, and keep going until every
  equation left has a choice. If that finishes the level with every star, there was nothing to decide, and it needs another
  look. The same goes for a floor and its stairs. A first step with only one answer is fine, especially on a first floor, as long as
  the rest isn't settled by it: Slopes (`c1-slopes`) and Between the limits (`c1-range`) both start that way.
- **At least one choice has to be able to go wrong.** If every choice still leads to all the stars, it isn't really a choice. The usual
  way to get this is two equations with two answers each, where one pair of answers wants the same tile. To the power
  of (`a1-power`) and Floor plans (`a2-plans`) are small examples.
  `src/game/determined.ts` checks both of these, and a test applies them to every tower. Chests and gold doors count as single-answer
  steps, because they give their tiles back whichever answer you find. Riddle levels are left out: there the work is reading the pictures.
- Leaving with one star should be easy. Each further star should take a better plan.
- **The easy way out has to use what the level is about.** A level about square roots shouldn't open for 6 + 2. The subject can be a tile
  (`√`, `^`, `x`), something carved on the door itself (an area, an integral), or a mechanic the level teaches (a vault, a forge).
  To check, take the subject away and see whether the level can still be finished. The `THEMES` list in `test/game.test.ts` does that, so add new
  levels to it. Finales, which mix several subjects, are left out. In riddles, the pictures are the subject.

Good examples: Rotation chest (`c2-turn`), where the forge is needed twice and the door wants the same tiles,
and Change of mind (`a3-swap`), where no single x is right for everything.

## Don't repeat a puzzle

- No two puzzles should be identical.
- The same equation can come back if the tiles you have for it are different in an interesting way. It can even come back with the
  same tiles if the limits on them are different enough, such as free tiles in one level and tiles that have to come out of
  a forge in another.
- Using a different equation is usually the easiest fix.
- This matters most for equations with some detail to them, such as a derivative, an integral or a very large sum. Those are
  remembered. Nobody notices a second `_ _ _ = 8`.
- Hub doors count too. A door that repeats an equation from one of its own levels is easy to notice.

## Vary the shape

- One room with two lamps and a door gets dull when it comes up often. The same goes for any other plain shape, such as two rooms with a
  lamp and a chest behind the first door. Don't put two alike in the same hub room.
- When some have to stay, keep the plain ones on the lower floors, or as the first level of a new subject.
- Other shapes to reach for: a forge or two, vaults that pay for each other, a door that works from both sides (`t3-through`, `a1-carry`),
  or a tight inequality on the way out (`t3-squeeze`). Forges are used less than they could be.
- In riddles, a picture can mean something different in each room, as long as each room's wall says so (`a2-paper`, `a3-fruit`).

## Smaller things

- No obvious extra steps. If only one thing can be done next and it takes no thought, cut it.
- Don't give an equation more spaces than it needs, unless the extra ones serve the puzzle. On a door or lamp, a longer answer can
  tie up tiles. On a chest it can't, because chests give their tiles back.
- Start each new idea gently, in an area of its own, and combine ideas later on. For integrals that meant filling in only the
  limits, then only the inside, and then the whole thing.
- Skip an introduction that says nothing the player needs.

## Checking

    npm run review -- calculus

counts the answers to each equation and the steps for each number of stars, points out levels with few choices, a short plan or nothing to decide, and
lists memorable equations that are used more than once. Treat what it finds as a reason to look again, not as a fault.
`npm run solve -- c2-turn` prints a level's shortest solutions.
