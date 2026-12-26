# Block design: Ranking

Status: design only (night chain 2, 2026-12-26). Nothing is built from it. It is step 1 and the plan for steps 2 and 3
of HANDBOOK "Building blocks" (K262, `feat/base-blocks`). Scope and removal list:
[KIT-LIST-2026-12-25.md](../KIT-LIST-2026-12-25.md) (PR #219), "Ranking". The fit and list system is that of
`origin/proto/simple-fit` (K250 to K261); nothing is changed there.

## 1. What it is

A list of ranked rows: rank, name, score, with the viewer's own row marked and held in view, ties sharing a place, and a
list that scrolls inside its slot. It covers standings, live placings, "closest to winning", leaderboards and
registration boards. One block replaces Bingo's `Standings`/`RankRow`, Mini Games' seven ranking components and four
leaderboard pages, and Cases' registration board.

It is not the podium (the top three as steps) and not a table of arbitrary data. The table form exists only because
Mini Games' leaderboards and match standings are tables of equal columns (rank, name, several figures).

### What a project hands it (content only)

| Part        | Type / form                                        | Notes                                                                                             |
| ----------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `rows`      | array of `{ key, place, ...content }`              | In the order the server gave. The block never sorts or ranks                                      |
| `place`     | number \| `null`                                   | The server's place. Equal places show the same number (ties). `null` = no place (out, not placed) |
| `own`       | key of the viewer's row, or none                   | Sets `data-sk-own` on that row; the kit's sticky rule does the rest                               |
| `renderRow` | `(row, ctx) => ReactNode`                          | The row's content after the place: name, bust, score, chips. Games already have this (`RankLine`) |
| `columns`   | optional array of `{ id, head, align }`            | Table form: heads and number alignment; cells are the row's                                       |
| `groups`    | optional array of `{ label, keys }`                | Bingo's grouped rows ("Still in" / "out in cut"), a divider between                               |
| `marks`     | per row: `moved`, `out`, `medal` (1 to 3 by place) | Booleans the project decides; the block only draws them                                           |
| `leastRows` | number (default 3)                                 | The rows the fit keeps whole; passed to `ScrollBox`                                               |
| `caption`   | node                                               | The list's heading (`sk-caption`), or the surrounding Panel's title                               |
| `more`      | `{ shown, total, onMore }` (optional)              | "Show more" for pages of 50; the words are the project's                                          |
| state       | `LoadState` kinds for the empty/failed case        | `empty` and `unavailable` sentences are the project's                                             |

### Markup it renders

```html
<ol
  class="sk-ranking sk-scroll-box"
  data-sk-block="ranking"
  data-sk-form="list|table"
  aria-label="…"
>
  <li
    class="sk-rank-row"
    data-sk-row
    data-sk-place="3"
    data-sk-own
    data-sk-out
    data-sk-moved
    data-sk-medal="2"
  >
    <span class="sk-rank-place">3</span><span class="sk-rank-body">…renderRow…</span>
  </li>
  <li class="sk-rank-divider" role="separator" aria-label="…"></li>
</ol>
```

The table form renders `<table>` with `<tbody><tr data-sk-row …>` (same attributes, `<th scope="row">` for the place).
`data-sk-row` is the mark `leastRows` already reads. The row's own place text has no badge beside names (Bingo's
`noNameBadges` rule stays a test).

### CSS it owns (`css/blocks.css`, `sk-` prefixed)

`.sk-ranking` (list, `margin: 0; padding: 0; list-style: none`), `.sk-rank-row` (a grid `auto minmax(0, 1fr) auto`; place
column with tabular figures; the name cell `min-width: 0` with `text-overflow: ellipsis`), odd-row tint, own-row ground
(zero-specificity default, as K256 made it, so a game's highlight wins), `[data-sk-out]` dimmed, `[data-sk-moved]` mark,
`[data-sk-medal]` ring from three tokens, `.sk-rank-divider`, the table form's column rules, the phone form
(figures under the name) by a container query on `.sk-ranking`.

### Tokens

Existing: `--sk-own-gap`, `--sk-own-top` (table head height, K261), `--sk-list-ground`, `--sk-list-shadow-height`,
`--sk-color-*`, `--sk-space-*`, plain-list row height (36 px) from `sk-plain-list`. Proposed new: `--sk-medal-1`,
`--sk-medal-2`, `--sk-medal-3` (gold, silver, bronze; light and dark pair each), `--sk-rank-moved` (the up mark). A game
that wants its own colour sets the token, not a rule.

## 2. How it sits on the fit/list system and the base blocks

- **The list is a `ScrollBox`** (reused whole): scroll, foot shadow, thin scrollbar and the sticky own row are
  `css/scroll-box.css` on `proto/simple-fit`. The block adds no `overflow`, no shadow, no sticky rule, and **no pinned
  copy**: K261 removed `data-sk-own-pin` and `useOwnPin`, so there is one row, the one in the list. This removes
  `tbody tr:not([data-sk-own-pin])` from Mini Games' e2e (S13-4).
- **Least rows** (`useLeastRows`, `src/leastRows.ts`): `leastRows` goes to the box. The fit counts the list with that
  many rows (K256 to K258); a screen grows above scale 1 only while every row shows. The block computes no floor, so
  Bingo's `useLeastRows` use, `--name-floor`/`--note-floor` and the letter-count guess (`noteFloor`, RankRow:33-43)
  have no counterpart: the row grid with `min-width: 0` and the ellipsis does it by CSS.
- **Own row in a table**: `tr[data-sk-own]` is held flush (`--sk-own-gap: 0px`, K261) and the head's height is
  `--sk-own-top`. The table form sets `--sk-own-top` from its sticky head by CSS (the head's own height token), not by
  script.
- **`LoadState`/`useLoad`** (K262): empty, loading, failed and unavailable states stand where the rows would; the block
  renders `LoadState` instead of an empty list when given `rows: undefined` or a state.
- **Panel** (this series): a ranking in a card is `Panel` around `Ranking`; the Panel's body is the scroll box, so the
  Ranking takes `scroll={false}` there and does not nest two scroll boxes (Q2).
- **`probeBlocks`**: `data-sk-block="ranking"`, minimum space below.
- **`useScrollTabStop`**: the box is a named tab stop when it scrolls, as `ScrollBox` requires.

Not used: `useOwnPin`, `useWholeItems`, "More below" (removed on `proto/simple-fit`), the result frame's `placings`
(a Ranking can be given to it as `placings`; the frame keeps its own floor, `usePlacingsFloor`).

## 3. What replaces each row of the removal list

### Bingo (18 files counted, 2,979 lines; about 512 CSS lines in scope)

| Row                                                                                                                                                                                   | Replaced by                                                                                   | The project still gives                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| components/Standings.tsx (200)                                                                                                                                                        | `Ranking` with `groups`, `leastRows=3`, `own`; scroll named tab stop is the box's             | rows, group labels, texts ("Still in")             |
| components/RankRow.tsx (170)                                                                                                                                                          | `renderRow` + `marks` (medal, out, moved) + the block's row                                   | name link/button/plain, points note, season marks  |
| components/useRankMoves.ts (42)                                                                                                                                                       | none; the project still decides `moved`. The hook is deleted only if the server sends it (Q4) | the "moved up" decision                            |
| league/LeaderboardPage.tsx (201)                                                                                                                                                      | `Ranking form="table"` with `more` and neighbours as rows                                     | league columns, counting rule, equal-rank rule     |
| components/results.css 42-234 (~193)                                                                                                                                                  | the block's CSS (rows, medal, own, moved, out, divider, phone)                                | the colours of own/out/moved/medal via tokens      |
| components/matchSide.css 238-273 (~36)                                                                                                                                                | the block's CSS                                                                               | nothing                                            |
| game/widePanels.css 176-250 (~75), wideBase.css (~91), arenaStatus.css 178-215 (~38)                                                                                                  | the block's row grid; the wide forms are the container query                                  | the wide column layout                             |
| league/league.css 43-121 (~79)                                                                                                                                                        | table form                                                                                    | nothing                                            |
| tests: results.test, clarity.test (245-277), pinnedCopyRow.test, narrowNames.test, leastRows.test, slideRows.test, noNameBadges (90-110), ownerStatusFloors, league.test (board part) | the kit's block tests (section 6); each CSS-text lock goes with the CSS it locked             | content tests: order, ties as given, the sentences |

Must stay: `standingsOrder.ts` and its test (same cut as the server), `CountUp.tsx`, season marks and figure busts, the
texts, league columns, profile hrefs and the follow choice, the colours. `slideRows.test.ts` (a row that moves up
slides over the rows it passes) is replaced only if the block builds the move (Q4, proposed: it does not).

### Mini Games (whole 15 files 1,789 lines; part 16 files 2,542; e2e 10 files touched)

| Row                                                                                                                            | Replaced by                                                                                       | The project still gives              |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------ |
| MatchStandings.tsx (119)                                                                                                       | `Ranking form="table"`, `columns` rank, bust, name, points, wins; own row in place                | rows, "(you)" word                   |
| RoundStandings.tsx (146)                                                                                                       | `Ranking` list form, two columns by container query; phone opens on own row because own is sticky | heading, "+1/0/—" and totals         |
| ResultParts.tsx placings (251)                                                                                                 | `Ranking` table with `columns`; top three then "All placings (N)" is `more`                       | column words, grouping words         |
| ClosestToWinning.tsx (110) + closest.css (107)                                                                                 | `Ranking` with `columns={2}` (ten rows, two columns of five) and `renderRow` (dot, name, guess)   | each row's wording, "found it" tint  |
| SceneRanking.tsx (115), SceneFrame standings part (lines 43-103)                                                               | `Ranking` dense; the flash on change stays the game's (Q5)                                        | row content, caption                 |
| games/mind-games Standings.tsx (91) + standings.css (116)                                                                      | `Ranking` list form, `own`; no pinned copy                                                        | rows, "you" word                     |
| boards/PlayerBoard (154), TeamBoard (67), LeaderboardPage part, boards.css part                                                | `Ranking form="table"` with `more`                                                                | columns, texts, pickers, empty state |
| RoundSide Others/Players rows, players.css part                                                                                | `Ranking` rows (shared with Panel: the panel shell goes to Panel)                                 | marker, guesses, "solved" text       |
| result.css, resultOwn.css, roomResultTables.css, roomResultSide.css, resultClosest.css, sceneFrame.css, phoneScene.css (parts) | the block's CSS                                                                                   | nothing                              |
| tests: placings, pinnedOwn, standings, closest, leaderboard (whole); ownResult, result, sceneFrame, summary (parts)            | block tests; `pinnedOwn.test` is deleted with the pin                                             | fixtures and the game's words        |

Row renderers that stay: the four `RankLine.tsx` (350 lines) become `renderRow`. bomb-defusal's `bunkerRank.css` (142)
shrinks to colours once the row has two slots (S14-10): the row grid has a `place`, `body` and a trailing `figure` slot,
so no `order` or `::after` is needed.

### Cases (2 files whole, 305 lines; about 225 partial)

The honest scope: Cases has no placing list. `RegistrationBoard.tsx` (214) and its test (91) map to a Ranking only if
the block accepts rows that are cells in a grid (Q3). Proposed: it does **not** take grid cells; Cases keeps its board,
and the block's scope for Cases is the roster list (`FocusBar` Players, `AllCases`) only. Those are small and change
only if a game wants it.

### The website

0 files. The first adopter would be a game.

## 4. What it deliberately does not do

- It does not sort, rank or break ties: the server's order and places are shown as given (Bingo's `standingsOrder` and
  the servers' tie rules stay).
- No pinned copy and no second row (K261). No own-row logic beyond `data-sk-own`.
- No size guessing: no `--name-floor` or letter counts; no `noteFloor`.
- No animation of moves (slide, count-up, flash); `moved` is a mark. Animations are a game's, on top.
- No paging, fetching or "neighbours" logic: the project passes the rows to show and a `more`.
- No names, links, colours of its own: `renderRow` is the project's.
- No grid-of-cards form (Cases' board), no bars (the website's poll results; a different block).

## 5. Open questions, each with a proposed answer

1. **List and table, one block or two?** Proposed: one block, `form="list" | "table"`, same row marks and tokens; two
   markups are the only difference (a table is what Mini Games' leaderboards need for column alignment).
2. **Scroll box of its own or the Panel's?** Proposed: `Ranking` is a `ScrollBox` by default (`scroll` true); inside a
   Panel the project sets `scroll={false}` and the Panel's body scrolls. Never two nested.
3. **Cases' registration board.** Proposed: not covered (see 3); asked only if the owner wants it.
4. **"Moved up" and row slide.** Proposed: the block draws the mark from `marks.moved`; the project computes it
   (`useRankMoves` stays, or goes if the server sends it). The slide is not built.
5. **The row flash** (SceneRanking, "flashes once when its signature changes"). Proposed: not in the block; a game
   keyframe on `[data-sk-row]` it sets itself.
6. **Two columns** (RoundStandings, ClosestToWinning). Proposed: `columns={2}` by container query, down-first order,
   one column below the container's `sk-` minimum width; a measured row count is not needed.
7. **Medal colours.** Proposed: three tokens with light/dark pairs; the games' own gold is a token override.
8. **`leastRows` default.** Proposed: 3 (what Bingo and the kit's `--sk-places-min` already use).
9. **Equal places.** Proposed: the project passes the same `place`; the block shows it and never renumbers.

## 6. What will prove it (not run here)

- **Usage note** in HANDBOOK "Building blocks" (For, The project gives, Watch for, Minimum space).
- **Minimum space:** `leastRows` rows whole plus, when the viewer's row is held, that row; 36 px per row (plain-list
  row height), 44 px where a row is a button; the sweep (`shortBlocks`) finds a list with fewer rows whole than that.
- **Unit tests** (`src/react/Ranking.test.tsx`): order as given; equal places show one number; `own` sets
  `data-sk-own` on exactly one row and no copy exists; `null` place shows no number; `marks` set the data attributes;
  `groups` insert a divider with a label; `more` calls back; an empty `rows` renders `LoadState empty`; the table form
  has `<th scope="row">` and heads; `leastRows` reaches the box; no `data-sk-own-pin` anywhere. CSS tests in
  `tests/blocks-css.test.ts`: every class `sk-`; no `!important`; own-row ground has zero specificity.
- **Showcase** (`?screen=blocks`): ten rows; 160 rows (scrolls, foot shadow, own row held at both edges); ties; a
  grouped list with "out" rows and a divider; moved and medal marks; the table form with a held head; two columns; a
  long name (ellipsis, no clipped root, `clippedFits`); light and dark; 390 px and 1280 px.
- **Pictures** by the author at full size, each of the above; the own row at the top edge, the bottom edge and in view.
- **Sweep:** `shortBlocks` and the existing own-row probes; axe for the named scroll region and table semantics.
- **Adoption proof** (step 4): the deleted files and CSS-text lock tests of section 3 are gone in the same change; the
  project's screen pictures before/after are the same except where the block's look was agreed.
