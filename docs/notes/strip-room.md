Decided 2026-12-12: B now; C, D, E and the pinned-row slot not now.

# The strip's room, and a pinned row (a measurement, 2026-12-12)

A measurement note, not a decision: no code of the kit changed, no release. The owner decides. It answers
Mini Games' findings after v0.60.4 (`fix/scene-faults` at `b3d4fcb`) and the two questions that came with
them. Kit at `v0.60.4` (merge `ec3fdd6`).

## How it was measured

- Scratch clones, deleted afterwards: Mini Games at `fix/scene-faults` `b3d4fcb`, Bingo at `fix/kit-0.57.1`
  `b3e113e` (both pin `#v0.60.4`). Neither was pushed to. The games' own ports and databases were moved
  to scratch ones (the owner's own test servers keep running).
- The kit's own compare capture (`@seasonal/kit/testing`) opened each result screen at the three sizes
  1279x663 at 150 %, 1280x630 at 150 % and 1024x600 at 150 %, waited for the screen to settle, and a script in
  the page counted, per visible `.sk-scroll-box`: the rows that lie whole inside its visible part at scroll
  position 0, whether a row crosses its bottom edge ("cut"), plus the fit scale (`data-sk-fit-scale` of the
  fit root) and the page's scroll (the document's and every fit root's `scrollHeight - clientHeight`).
- Rows are the leaf `li`, `tbody tr` and `[role=row]` of the box; a `position: sticky` row (Mini's pinned own
  row) is left out of both counts. The head of a Mini panel lies inside the scrolling body and takes room
  there, so "0 whole rows" means the head and part of a row. A row that crosses the bottom edge by under a
  pixel counts as cut (it did once, below).
- One run per option and game. The screens: Mini Games, the result room of Guess The Number, Safecracker,
  Bomb Defusal, Seasonal Target and Mind Games; Bingo, a royale match played to its end by the server
  (12 players, fast test profile), the player's final placement. **Bingo's chat dock was not measured**
  (the stand-in website's docked layout): the page is Bingo's standalone one. There the game's own override
  (`dock.css:70`, `--sk-scroll-fade-height: 0px` outside the dock) is on, so "A0" below is Bingo as it is
  and "A" is Bingo with the kit's strip, which is what the dock gets.
- The strip, today: `--sk-scroll-fade-height: calc(var(--sk-space-3) * 1.5)` = 2.25rem = 36 px at a 16 px
  root; it follows the fit's root font, so 48 px at a fit scale of 1.34. The words are `--sk-font-size-small`
  (0.875rem, 14 px) at `line-height: 1`, centred in the strip.
- The strip's height is a registered property that only the box itself has. A floor written on an ancestor
  (a grid row, a `min-height`) reads `0px` from it. That is why Bingo's hook measures it with a probe element
  inside the list (`useWholeRows.ts:21`), why Mini's `sceneFrame.css:152` works (it is on the box) and why
  option C below has to write the strip as a literal.

## Question 1: the strip takes its height from every box

### The options, as computed

| Option | What was changed                                                                                                                                                     | Strip                                             |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| A      | Nothing (v0.60.4). Bingo also "A0": its own override, no strip outside the dock                                                                                      | 2.25rem = 36 px                                   |
| B      | The kit's value: `calc(var(--sk-font-size-small) + var(--sk-space-1))` = 0.875rem + 0.5rem = 1.375rem                                                                | 22 px (the words' 14 px and 4 px above and below) |
| C      | The games' floors count the strip, at today's 36 px. Bingo: `useWholeRows` already does, so C is A. Mini: the four floors below, written with the strip as a literal | 36 px                                             |
| D      | B and C together. Mini's four floors count 22 px; Bingo is B                                                                                                         | 22 px                                             |
| E      | One kit helper (below), behaving as D, as the owner asked                                                                                                            | 22 px                                             |

Mini's four floors, the ones that decide how much room the result room's lists keep: `resultOwn.css:26`
`minmax(150px, 1fr)` (Mind Games' and the round result's standings row), `roomResult.css:253` and
`roomResultBoard.css:21` `--room-floor: calc(8.5rem + 5rem * var(--fit, 1))` and `roomResultBoard.css:22`
`--room-floor-lower: calc(6.5rem + 4rem * var(--fit, 1))`. Each got `+ <strip>`. Mini's
`sceneFrame.css:152` already counts the strip (it is on the box). GTN's `useRowsFloor.ts` (the "Just in"
section of the round, not the result room) was not touched.

### Mini Games: whole rows and fit scale

Page scroll is 0 px for every cell of every option: the fit absorbs the difference as a smaller scale.

| screen @ size                      | A: fit scale / page scroll px | B: fit scale / page scroll px | C: fit scale / page scroll px | D: fit scale / page scroll px |
| ---------------------------------- | ----------------------------- | ----------------------------- | ----------------------------- | ----------------------------- |
| guess-the-number result @ 1279x663 | 0.99 / 0                      | 0.99 / 0                      | 0.85 / 0                      | 0.9 / 0                       |
| guess-the-number result @ 1280x630 | 0.86 / 0                      | 0.86 / 0                      | 0.68 / 0                      | 0.76 / 0                      |
| guess-the-number result @ 1024x600 | 0.73 / 0                      | 0.73 / 0                      | 0.6 / 0                       | 0.6 / 0                       |
| safecracker result @ 1279x663      | 0.93 / 0                      | 0.93 / 0                      | 0.8 / 0                       | 0.85 / 0                      |
| safecracker result @ 1280x630      | 0.81 / 0                      | 0.81 / 0                      | 0.67 / 0                      | 0.72 / 0                      |
| safecracker result @ 1024x600      | 0.69 / 0                      | 0.69 / 0                      | 0.6 / 0                       | 0.61 / 0                      |
| bomb-defusal result @ 1279x663     | 0.9 / 0                       | 0.9 / 0                       | 0.77 / 0                      | 0.82 / 0                      |
| bomb-defusal result @ 1280x630     | 0.78 / 0                      | 0.78 / 0                      | 0.65 / 0                      | 0.7 / 0                       |
| bomb-defusal result @ 1024x600     | 0.67 / 0                      | 0.67 / 0                      | 0.6 / 0                       | 0.6 / 0                       |
| seasonal-target result @ 1279x663  | 0.76 / 0                      | 0.76 / 0                      | 0.69 / 0                      | 0.72 / 0                      |
| seasonal-target result @ 1280x630  | 0.7 / 0                       | 0.7 / 0                       | 0.63 / 0                      | 0.66 / 0                      |
| seasonal-target result @ 1024x600  | 0.64 / 0                      | 0.64 / 0                      | 0.6 / 0                       | 0.6 / 0                       |
| mind-games result @ 1279x663       | 1.09 / 0                      | 1.09 / 0                      | 1.09 / 0                      | 1.09 / 0                      |
| mind-games result @ 1280x630       | 1.05 / 0                      | 1.05 / 0                      | 1.05 / 0                      | 1.05 / 0                      |
| mind-games result @ 1024x600       | 0.75 / 0                      | 0.75 / 0                      | 0.75 / 0                      | 0.75 / 0                      |

| screen @ size, box                                                  | A: whole rows of all (cut?) | B: whole rows of all (cut?) | C: whole rows of all (cut?) | D: whole rows of all (cut?) |
| ------------------------------------------------------------------- | --------------------------- | --------------------------- | --------------------------- | --------------------------- |
| guess-the-number result @ 1279x663, Placings                        | 1 of 3 cut                  | 2 of 3 cut                  | 3 of 3 (no scroll)          | 2 of 3 cut                  |
| guess-the-number result @ 1279x663, Closest to winning              | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  |
| guess-the-number result @ 1279x663, Next round                      | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  |
| guess-the-number result @ 1279x663, Match standings and team result | 3 of 12 cut                 | 4 of 12 cut                 | 5 of 12 cut                 | 6 of 12 cut                 |
| guess-the-number result @ 1280x630, Placings                        | 1 of 3 cut                  | 2 of 3 cut                  | 2 of 3 cut                  | 2 of 3 cut                  |
| guess-the-number result @ 1280x630, Closest to winning              | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  |
| guess-the-number result @ 1280x630, Next round                      | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  |
| guess-the-number result @ 1280x630, Match standings and team result | 3 of 12 cut                 | 4 of 12 cut                 | 4 of 12 cut                 | 5 of 12 cut                 |
| guess-the-number result @ 1024x600, Placings                        | 1 of 3 cut                  | 1 of 3 cut                  | 1 of 3 cut                  | 1 of 3 cut                  |
| guess-the-number result @ 1024x600, Closest to winning              | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  |
| guess-the-number result @ 1024x600, Next round                      | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  |
| guess-the-number result @ 1024x600, Match standings and team result | 2 of 12 cut                 | 3 of 12 cut                 | 3 of 12 cut                 | 5 of 12 cut                 |
| safecracker result @ 1279x663, Placings                             | 1 of 3 cut                  | 2 of 3 cut                  | 2 of 3 cut                  | 2 of 3 cut                  |
| safecracker result @ 1279x663, Closest to winning                   | 4 of 8 cut                  | 4 of 8 cut                  | 4 of 8 cut                  | 4 of 8 cut                  |
| safecracker result @ 1279x663, Next round                           | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  |
| safecracker result @ 1279x663, Match standings and team result      | 3 of 12 cut                 | 4 of 12 cut                 | 4 of 12 cut                 | 6 of 12 cut                 |
| safecracker result @ 1280x630, Placings                             | 1 of 3 cut                  | 2 of 3 cut                  | 3 of 3 (no scroll)          | 2 of 3 cut                  |
| safecracker result @ 1280x630, Closest to winning                   | 4 of 8 cut                  | 4 of 8 cut                  | 4 of 8 cut                  | 4 of 8 cut                  |
| safecracker result @ 1280x630, Next round                           | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  |
| safecracker result @ 1280x630, Match standings and team result      | 3 of 12 cut                 | 4 of 12 cut                 | 4 of 12 cut                 | 5 of 12 cut                 |
| safecracker result @ 1024x600, Placings                             | 1 of 3 cut                  | 1 of 3 cut                  | 1 of 3 cut                  | 1 of 3 cut                  |
| safecracker result @ 1024x600, Closest to winning                   | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  |
| safecracker result @ 1024x600, Next round                           | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9                      | 0 of 9 cut                  |
| safecracker result @ 1024x600, Match standings and team result      | 2 of 12 cut                 | 3 of 12 cut                 | 3 of 12 cut                 | 5 of 12 cut                 |
| bomb-defusal result @ 1279x663, Placings                            | 1 of 3 cut                  | 2 of 3 cut                  | 2 of 3 cut                  | 2 of 3 cut                  |
| bomb-defusal result @ 1279x663, Closest to winning                  | 4 of 8 cut                  | 4 of 8 cut                  | 4 of 8 cut                  | 4 of 8 cut                  |
| bomb-defusal result @ 1279x663, Next round                          | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  |
| bomb-defusal result @ 1279x663, Match standings and team result     | 3 of 12 cut                 | 4 of 12 cut                 | 4 of 12 cut                 | 6 of 12                     |
| bomb-defusal result @ 1280x630, Placings                            | 1 of 3 cut                  | 2 of 3 cut                  | 2 of 3 cut                  | 2 of 3 cut                  |
| bomb-defusal result @ 1280x630, Closest to winning                  | 4 of 8 cut                  | 4 of 8 cut                  | 4 of 8 cut                  | 4 of 8 cut                  |
| bomb-defusal result @ 1280x630, Next round                          | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  |
| bomb-defusal result @ 1280x630, Match standings and team result     | 3 of 12 cut                 | 4 of 12 cut                 | 4 of 12 cut                 | 5 of 12 cut                 |
| bomb-defusal result @ 1024x600, Placings                            | 1 of 3 cut                  | 1 of 3 cut                  | 1 of 3 cut                  | 1 of 3 cut                  |
| bomb-defusal result @ 1024x600, Closest to winning                  | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  | 2 of 8 cut                  |
| bomb-defusal result @ 1024x600, Next round                          | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  | 0 of 9 cut                  |
| bomb-defusal result @ 1024x600, Match standings and team result     | 2 of 12 cut                 | 3 of 12 cut                 | 3 of 12 cut                 | 5 of 12 cut                 |
| seasonal-target result @ 1279x663, Placings                         | 3 of 3 (no scroll)          | 3 of 3 (no scroll)          | 3 of 3 (no scroll)          | 3 of 3 (no scroll)          |
| seasonal-target result @ 1279x663, Closest to winning               | 4 of 9                      | 4 of 9 cut                  | 5 of 9                      | 5 of 9                      |
| seasonal-target result @ 1279x663, Next round                       | 2 of 10 cut                 | 2 of 10 cut                 | 2 of 10                     | 3 of 10 cut                 |
| seasonal-target result @ 1279x663, Match standings and team result  | 1 of 12 cut                 | 2 of 12 cut                 | 3 of 12 cut                 | 4 of 12 cut                 |
| seasonal-target result @ 1280x630, Placings                         | 3 of 3 (no scroll)          | 3 of 3 (no scroll)          | 3 of 3 (no scroll)          | 3 of 3 (no scroll)          |
| seasonal-target result @ 1280x630, Closest to winning               | 3 of 9 cut                  | 4 of 9 cut                  | 5 of 9                      | 5 of 9                      |
| seasonal-target result @ 1280x630, Next round                       | 2 of 10                     | 2 of 10 cut                 | 2 of 10                     | 3 of 10                     |
| seasonal-target result @ 1280x630, Match standings and team result  | 1 of 12 cut                 | 2 of 12 cut                 | 2 of 12 cut                 | 3 of 12 cut                 |
| seasonal-target result @ 1024x600, Placings                         | 3 of 3 (no scroll)          | 3 of 3 (no scroll)          | 3 of 3 (no scroll)          | 3 of 3 (no scroll)          |
| seasonal-target result @ 1024x600, Closest to winning               | 3 of 9 cut                  | 4 of 9 cut                  | 4 of 9 cut                  | 5 of 9                      |
| seasonal-target result @ 1024x600, Next round                       | 2 of 10                     | 2 of 10                     | 0 of 10 cut                 | 3 of 10                     |
| seasonal-target result @ 1024x600, Match standings and team result  | 1 of 12 cut                 | 2 of 12 cut                 | 2 of 12 cut                 | 3 of 12 cut                 |
| mind-games result @ 1279x663, Standings                             | 0 of 3 cut                  | 2 of 3 cut                  | 0 of 3 cut                  | 2 of 3 cut                  |
| mind-games result @ 1279x663, Pre-picks                             | 1 of 9 cut                  | 1 of 9 cut                  | 1 of 9 cut                  | 1 of 9 cut                  |
| mind-games result @ 1280x630, Standings after round 1               | 2 of 3 cut (no scroll)      | 2 of 3 cut (no scroll)      | 2 of 3 cut (no scroll)      | 2 of 3 cut (no scroll)      |
| mind-games result @ 1280x630, Pre-picks                             | 1 of 9 cut                  | 1 of 9 cut                  | 1 of 9 cut                  | 1 of 9 cut                  |
| mind-games result @ 1024x600, Standings                             | 0 of 3                      | 0 of 3 cut                  | 0 of 3                      | 0 of 3 cut                  |
| mind-games result @ 1024x600, Pre-picks                             | 1 of 9 cut                  | 2 of 9 cut                  | 1 of 9 cut                  | 2 of 9 cut                  |

Reading the Mini table (numbers only):

- At 1279x663, Guess The Number: Placings 1 (A), 2 (B), 3 and no scroll (C), 2 (D) whole rows; the standings
  3, 4, 5, 6; Closest to winning stays at 2 in every option; "Next round" stays at 0 whole rows of 9 in every
  option (its box is short by Mini's own layout, `roomResultSide.css:44-70`, not by the strip).
- C and D lower the fit scale, because the floors are fixed parts of the fit: GTN 1279x663 0.99 (A and B), 0.85
  (C), 0.90 (D); 1280x630 0.86, 0.86, 0.68, 0.76; 1024x600 0.73, 0.73, 0.60, 0.60 (0.60 is the fit's floor).
  Seasonal Target 1279x663: 0.76, 0.76, 0.69, 0.72.
- Mind Games is not moved by C or D: the standings' row is `1fr` and the floor does not bind; the box's height
  comes from what the fit leaves. B moves it: "Standings" at 1279x663 0 whole rows (A, C) to 2 (B, D), at
  1024x600 0 whole rows and a cut row (B, D). "Standings after round 1" at 1280x630 does not scroll, so no strip
  is there in any option; its "cut" is a row over the edge by under 1 px with a pinned row under it.
- Seasonal Target is the one game where the lists are not squeezed (Placings 3 of 3 whole, no scroll).

### Bingo: whole rows and fit scale (the player's final placement)

| screen @ size                 | A0: fit scale / page scroll px | A: fit scale / page scroll px | B: fit scale / page scroll px |
| ----------------------------- | ------------------------------ | ----------------------------- | ----------------------------- |
| live-player-result @ 1279x663 | 0.99 / 0                       | 0.99 / 0                      | 0.99 / 0                      |
| live-player-result @ 1280x630 | 1.34 / 0                       | 1.34 / 0                      | 1.28 / 0                      |
| live-player-result @ 1024x600 | 0.6 / 0                        | 0.6 / 0                       | 0.6 / 0                       |

| screen @ size, box                             | A0: whole rows of all (cut?) | A: whole rows of all (cut?) | B: whole rows of all (cut?) |
| ---------------------------------------------- | ---------------------------- | --------------------------- | --------------------------- |
| live-player-result @ 1279x663, Final placement | 13 of 13 (no scroll)         | 13 of 13 (no scroll)        | 13 of 13 (no scroll)        |
| live-player-result @ 1280x630, Final placement | 9 of 13                      | 7 of 13                     | 9 of 13                     |
| live-player-result @ 1024x600, Final placement | 13 of 13 (no scroll)         | 13 of 13 (no scroll)        | 13 of 13 (no scroll)        |

- The list scrolls only at 1280x630. There: no strip (Bingo's override) 9 of 13 whole rows at scale 1.34;
  with the kit's strip 7 of 13 (the box 330 px outer, the strip 48 px at that scale; `useWholeRows` cuts back to
  the last whole row and adds the strip); with 22 px 9 of 13 at scale 1.28, the strip 24 px.
- At 1279x663 and 1024x600 the whole list fits, so there is no strip and nothing is lost in any option.
- C is A: the hook already counts the strip. D is B; E is D.
- The standalone quick-test result page (`#/quicktest`, a document that scrolls as a whole, 1621 to 1760 px)
  has no scrolling list at these sizes and is not affected by any option.

### What changes for each game, per option

| Option | Kit                                                                                                                           | Mini Games                                                                                                                     | Bingo                                                             | Mind Games                 |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- | -------------------------- |
| A      | none                                                                                                                          | the losses above stay                                                                                                          | the dock gets the strip; outside it Bingo's override keeps it off | 0 whole rows at 1279x663   |
| B      | one value in `css/scroll-box.css` (and its comment, ADOPTION, CHANGELOG as a minor: "a changed value a game sees", RELEASING) | no code; rows come back by 1 in most lists (the Mini table), no change in "Closest to winning" and "Next round"                | no code; 9 of 13 again at 1280x630                                | 2 of 3 at 1279x663         |
| C      | none                                                                                                                          | four floors count the strip as a literal (the property is not readable there), the fit scale falls (GTN 1279x663 0.99 to 0.85) | none                                                              | none (floor does not bind) |
| D      | as B                                                                                                                          | as C with 22 px; scale 0.90 at GTN 1279x663                                                                                    | as B                                                              | as B                       |
| E      | the helper below                                                                                                              | the floors use the helper or the token                                                                                         | `useWholeRows.ts` and its call sites are replaced                 | as D                       |

### Risk, per option (what else the change touches)

- **B** changes a value every game sees, so it is a minor version and a change of every fit's input: the
  floors the fit counts and every scroll box's inner height move by 14 px (a bigger fit scale where a floor
  does not bind). The sizes the kit froze (K168) are not touched, the strip is not one of them, but
  the showcase specs and tests that name the strip's height (`showcase/scroll-box.spec.ts`, `showcase/looks.spec.ts`,
  `tests/plain-css.test.ts`) are re-checked for 22 px, and the probe's `signWords` (the words' 14 px must stay inside the strip)
  stays met. At a root font of 32 px both scale together. The words keep 4 px above and below
  at 16 px; that is the least room they need to read as a line of their own (not measured by eye here).
- **C** is only in the games: Mini's four floors are a literal copy of the strip, so a later change of the
  kit's value is silently wrong (that is the argument for a token in E). The fit scale drops by 0.04 to 0.18
  in the table; at 1024x600 every Mini game is at the fit's floor of 0.60 (or 0.61) in C and D: the fit has nothing left to give
  there. The page scroll stays 0 px in every cell.
- **D** has both risks; it is the option that gives the most whole rows at a scale between A's and C's.
- **E** is the same as D in effect (computed so) and adds a kit export (a minor, a thing games must adopt, a
  retirement of two own helpers).

### E: one kit helper for whole-row floors that counts the strip

Described, not built.

- **API.** In `@seasonal/kit/react`: `useWholeRows(box, { rows?: string, floor?: number })`, the generalised
  form of Bingo's hook: it cuts the box's `max-height` to the last whole row plus the strip and the pin
  (below), measures the strip and the rows itself and writes in the next frame (outside the observer's
  delivery, as Bingo's does). With `floor: n` it does not cut but writes the least height of the box's first
  `n` rows, head and strip included, to a custom property on the box's parent
  (`--sk-scroll-floor`), which a game's fixed floor part (`.room-result-floor`, `data-sk-fit-fixed`) takes as
  its height. In CSS: the strip's height published on `:root` as `--sk-scroll-strip` (a second registered
  property, the same value as the box's), so a plain `calc()` floor can add it, which is all Mini's
  `resultOwn.css` and `roomResult*.css` need.
- **Where the fit sees it.** Cut mode: not at all (a scroll box is not hidden content, K168; the cut only
  changes the box's own height). Floor mode: through the game's fixed part, as Mini's floor parts already do;
  the fit counts the floor and lowers the scale as C and D do.
- **Work (an estimate, in days of one developer with tests and the showcase spec).** Kit 2: the hook moved
  from Bingo with its tests, the root property, a showcase spec at three sizes, `probe` aware of the cut,
  HANDBOOK, ADOPTION, CHANGELOG. Bingo 0.5: delete `useWholeRows.ts` (about 90 lines) and use the export in its
  four components. Mini 1.5: replace the four literal floors and `useRowsFloor.ts` (about 60 lines) and re-check
  the five result rooms at the three sizes. About 4 days all told, plus B's 0.5 if B is taken with it.
- **Risk.** The hook measures rows by a selector: Mini's rows are `li`, `tr` and a mix of heads and figures,
  Bingo's are `.rank-row` and group headings that may not end a cut (`isHeading`), so the helper needs
  the selector and the "no heading last" rule as options; a measured floor is also a new source of
  "ResizeObserver loop" notices unless it writes in a frame (the same lesson as v0.60.4).

## Question 2: a kit slot for a pinned row

Today. Mini pins the viewer's row with `position: sticky; bottom: 0` inside the kit's scroll box
(`resultOwn.css:126`, in the standings panel): it lies over the rows above it, and at the foot of a box with a
strip it covers about 17 of the 26 px of the row above (the owner's measure; not re-measured here). Bingo
pins it as a second `<ol>` under the list (`Standings.tsx:110-135`, `useOwnRowOutOfView`): it takes 39 px from
the list, so after a window grew the list scrolls only because the pin is on (413 px of rows in 380 px) and the
pin stays (421 px without it).

The sketch (nothing built):

- **API.** `<ScrollBox pin={<Row own />} pinEdge="bottom">` (`'top'` or `'bottom'`, default `'bottom'`), and
  the in-list copy marked `data-sk-pin-source` (a row the game already renders). The kit wraps the box in a
  frame, `.sk-scroll-frame`, a grid of `auto minmax(0, 1fr) auto` rows: the pin is its own cell, so it takes
  its own space like the strip does and covers nothing. A `top` pin is the place of a sticky head
  (`.round-standings-head`, Mini).
- **When it shows.** The kit's `watchMore` gets one more mark, `data-sk-pin="shown"`, set from the one
  IntersectionObserver it has since v0.60.4 (`data-sk-edge`) on the source row (Bingo's rule: shown while less
  than 99 % of the row is in view). "Scrolls" is decided with the pin released, as it is with the strip
  (K170): the box has the room of the pin's cell back when it is judged, so Bingo's 380 px against 421 px
  loop (the pin keeping itself on after a resize) cannot occur.
- **The strip and the pin together.** The box's border strip lies between the list and the pin, so "More below"
  stands above the pinned row and never over it. The frame publishes `--sk-scroll-pin-height` on itself, which
  option E's floors count with the strip.
- **Accessibility.** The pinned copy is a second row for a screen reader. The kit sets `aria-hidden="true"` on
  the pin and keeps the source in the list; a pin with a link (Bingo's follow and profile links) is still
  reachable, so the pin is also `inert` unless the game asks otherwise. Open: whether the pin should be
  focusable.
- **Bingo.** `useOwnRowOutOfView` (about 55 lines), the `rank-pinned` list and its CSS go; the standings pass
  `pin={row(own, true)}`. **Mini.** The `position: sticky` rule (`resultOwn.css:126`) goes; the standings panel
  passes the own row as the pin (the pin is a copy, the source row keeps its place) and its head as a `top`
  pin; the covered row disappears.
- **Work (estimate).** Kit 2.5 days: the frame and its CSS, the mark, the "scrolls with the pin released" rule
  in `watchMore`, the probe (`signOverlaps` must see a pin as the box's own, not a cover), tests, a showcase
  spec at three sizes, docs, a minor release. Bingo 0.5, Mini 1. About 4 days.
- **Risk.** A frame around every `ScrollBox` is a new element in every game's DOM and layout (a game's
  `flex: 1` on the box must move to the frame; offered only when `pin` is used, so an unpinned box is as it
  is). Two rows with one name for a reader; the focus order; the fit sees the pin as part of the box, which
  is right (it takes room, a pinned row is not optional content).

## What was not measured

- Bingo in the chat dock (website mode); the dock takes up to 100 px of the result page's height
  (`dock.css:63`), so the dock's list has less room than the standalone page measured here.
- Mini's phone view, and the sizes outside the three.
- Anything by eye: the numbers say how many rows are whole, not whether 22 px reads as well as 36 px.
- A second run of any option; the one place the counts may move between runs is the "Next round" box, whose
  state follows the match's clock. Its "0 of 9 whole" came out in all four options.
