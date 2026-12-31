Final head for the v0.69.1 adoption: not set yet (the last commit of the version sets this line).

# Adoption list for kit v0.69.1

Status: written 2026-12-31 on `release/v0.69.1` for a version that fixes two things of v0.69.0; the tag follows in a separate task. Each line is a change a game or the website makes when it takes the version. The decisions are in docs/DECISIONS.md; every change of the version is in CHANGELOG.md `[0.69.1]`. A project takes the version in its own pull request with the re-pin (HANDBOOK "Moving to a new kit round or tag", K314).

**At a glance:**

| Change                                      | Bingo       | Cases       | Mini Games                                              | Website     | Party |
| ------------------------------------------- | ----------- | ----------- | ------------------------------------------------------- | ----------- | ----- |
| A list's least height has one value (K342)  | re-pin only | re-pin only | re-pin, then proves Journey 42 and drops any workaround | re-pin only | none  |
| The play test names no branch (K343)        | none        | none        | none                                                    | none        | none  |
| The sonarjs gate's fix is in v0.70.0 (K344) | none        | none        | adds the four other gate jobs now                       | none        | none  |

## A list's least height has one value (K342)

`src/leastRows.ts` read the part's height around a list's scroll box from two whole numbers (`offsetHeight`) and added the rows' end read in fractions. The result was a pixel more or less by where the part's own height fell between two pixels, and that height follows the least heights of the parts beside it, so panels stretched to one height moved each other by a pixel and `data-sk-fit-pending` never cleared. The kit now reads both in the layout's own heights, fractions kept, and rounds up once. Nothing a game must change.

| Project    | What it does                                                                                                                                                                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mini Games | Re-pins and proves it: Guess The Number's result at 1280 x 720 after a bot's guess, `data-sk-least` of `.room-result-more` one value, `data-sk-fit-pending` gone within a second of the last change (Journey 42 on PR 129). Removes a workaround if it has one. |
| Others     | Re-pin only. A list's least height can differ by a pixel from before (it is now the exact one): a game that compares pictures takes them again.                                                                                                                 |

The kit proved the reading in a unit test (`src/leastRows.test.ts`); no layout of the kit's own showcase alternated on v0.69.0, so the page is proven by Mini Games (OPEN 340). If Journey 42 still does not settle, Mini Games writes a Kit finding with its layout (the CSS of the panel, its list and the parts beside it).

## The sonarjs gate follows in v0.70.0 (K344)

The runner printing a tool's own error instead of an empty reason, and the sonarjs gate's memory, are in the version after this one. A game that adds the gates now adds the four other jobs (`knip`, `jscpd`, `depcruise`, `stylelint`) and leaves the sonarjs job out until v0.70.0.

## Tests only

The play test that compares with another branch's run (K343) names a branch that is not the checkout's own, so `verify` passes on `master` too. A game's copy of the test, if it has one, does the same.
