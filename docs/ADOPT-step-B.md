# Adopting step B (a preview, K371)

**Status: a preview on the branch `proto/step-b`. It is not merged and not released; nothing here is to be
taken before the owner has looked at the four screens and decided** (BACKLOG 370, OPEN 370). Step B sits on
top of step A (v0.70.0): a game takes it on one branch of its own, after it has taken step A.

The decision of 2026-12-30: a page that is not the game screen is a normal page that scrolls as a whole. The
fit code that only those pages needed is gone. The game screen (the running game itself) keeps its fit.

## What a game changes, per page

| Page       | Before (step A)                                                                                                                                                                                   | After (step B)                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Result     | `<ResultFrame headline lines proof reveal placings middle more layout dense frameless panel fitted signature />` inside `DockedScreen`; the frame measured its scroll box and held the first part | `<DockedScreen otherPage markPage chat={…}>` with a column of `Panel`, `Podium` and `Ranking` (`showcase/OtherPages.tsx`, `page-result`). The order a game's result page follows: the headline (the page's `h1`), the winners (the first three, a `Podium`) at the top, the reveal (a `Panel`), then the full standings (a `Ranking`). The window scrolls. |
| Lobby      | the game's own page in the fitted screen or in a `ScrollBox`                                                                                                                                      | `DockedScreen otherPage markPage` with the settings (a `Panel`) first, then the list of all players (a `Ranking`), the order a game's lobby follows (`page-lobby`)                                                                                                                                                                                         |
| Start page | `StartCard` (fitted)                                                                                                                                                                              | a column of `Panel`s in `DockedScreen otherPage markPage` (`page-start`); `StartCard` stays for the game screen's own start card                                                                                                                                                                                                                           |
| Pause      | the game's own page                                                                                                                                                                               | `DockedScreen otherPage markPage` (`page-pause`)                                                                                                                                                                                                                                                                                                           |

`otherPage` is the one switch. It makes four things true, each from one cause (`src/react/pageKind.ts`,
`css/page.css`):

1. the screen and its content box are as high as their content (`data-sk-page="other"`), so the window scrolls;
2. the page's root carries `sk-other-page` in place of `sk-docked-page` (`markPage`, K325);
3. a `ScrollBox` or a `Panel` inside is a plain box: no scroll box, no least rows, no held own row, no foot
   shadow, no Tab stop of its own (`useOtherPage` in `ScrollBox`);
4. the chat strip is held at the foot of the window (`position: sticky`), so it stays in reach while the page
   scrolls.

**A wide table on an other page** (Mini Games' match-over standings and leaderboard at 390 x 844 and a 32 px root font: `Pts`/`Points` cut, the page wider than the window). The page never scrolls sideways, whatever a table's columns need. A `Ranking` in the table form on an other page is a box of its own width with `overflow-x: auto` (`css/page.css`): a table that fits shows as it is, a wider one scrolls sideways inside its box, which is then a Tab stop (`useScrollTabStop`, on the plain box too). The Panel's body is never wider than the Panel (`min-width: 0`, `css/panel.css`), so the table's width no longer widens the panel and the page. A game changes nothing for this except what it already does: `Ranking form="table" scroll={false}` on the page (or inside a `Panel`), no own wrapper with `overflow-x` and no `min-width: 0` of its own to make it fit. A game that would rather have no sideways box at the phone's width shows the list form there (`form` is the game's choice, from its own reading of the width), a table is not turned into a list by the kit. The sample is `page-board` (`showcase/OtherPages.tsx`), its spec `a wide table stays in the page` (`showcase/otherPage.spec.ts`: 390 x 844 and 412 x 915, at 16 and 32 px).

A page has one scroller: the window. Where a list is long, it is long on the page and the reader scrolls to it;
the last line is reachable above the chat strip.

## What a game deletes

- Every `ResultFrame` (and its props) and the import. The export is gone from `@seasonal/kit/react`.
- Its own overrides of the frame's classes: `.sk-result`, `.sk-result-first`, `.sk-result-head`,
  `.sk-result-reveal`, `.sk-result-places`, `.sk-result-middle`, `.sk-result-more`, the variables
  `--sk-result-top`, `--sk-result-box`, `--sk-places-min` and the frame's own data attributes
  (`data-sk-reveal-whole`, `data-sk-variant`, `data-sk-frame`, `data-sk-wide`).
- The marks `data-sk-two-columns` and `data-sk-large-text` (only the result CSS read them; `readView` no longer
  sets them). A game rule that named them is deleted.
- In its sweep: `rowsMeasure`, `partFacts` and `resultLines` of `sweepResult` (the module is gone). The sweep's
  scroll helpers are `scrollToRows` and `restoreScroll` of `@seasonal/kit/testing` (`sweepScroll`); `sweepFloors`
  takes no result lines.
- Its specs of the result frame's boxes (first part, reveal box, placings box, frameless, dense): the new page
  has one behaviour, which `showcase/otherPage.spec.ts` judges (below) and a game's sweep judges on its own
  page: the page scrolls, nothing is cut off, nothing is held, the last line is reachable.

## What stays for the game screen, and why

The game screen is fitted (`useFitScale`, `--fit`), so what a fitted screen needs stays:

| Stays                                                                                                                               | Because                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `useFitScale`, `fit*.ts`, `refit.ts`, `DockedScreen` (without `otherPage`), `ScrollBox`, `Panel`, `Ranking`, `Podium`, own-row hold | the fitted game screen and the blocks it is built of                                                                      |
| `leastRows.ts` (`watchLeastRows`, `renewLeast`) and `useLeastRows`                                                                  | a list in a fitted game screen keeps its least rows; `fitMeasure` and `fitSettle` call `renewLeast`; `ScrollBox` reads it |
| `sheetLeast.ts` (`dockRoom`)                                                                                                        | the chat sheet's least height, used by `ChatDock` on every screen                                                         |
| `StartCard` and `css/frames-start.css`                                                                                              | the start card of the game screen is fitted; a follow-up may remove it (open question)                                    |

This differs from the night order's list, which named `leastRows`, `useLeastRows` and `sheetLeast` among what
goes: the game screen still needs all three, so they stay whole and are named here. What went with the result
frame is what only it used: `placingRows` (the row selector of the placings box, its use in `leastRows` is now
one local constant), `usePlacingsFloor`, `useLongWords`, `useResultBox`, `resultFloors`.

## Removed

| Where                    | Removed     | Added (the preview's own code, docs and tests) |
| ------------------------ | ----------- | ---------------------------------------------- |
| `src`, `css`             | 2 888 lines | 457                                            |
| `showcase`               | 1 576       | 367                                            |
| `tests`                  | 229         | 58                                             |
| `dist` (committed build) | 951         | 138                                            |

(`git diff --shortstat master..proto/step-b -- <path>`, at the commit that removed the frame.) Whole files gone:
`ResultFrame.tsx`, `useResultBox.ts`, `resultFloors.ts`, `placingRows.ts`, `usePlacingsFloor` (in
`useLeastRows.ts`), `useLongWords.ts`, `frames-base.css`, `frames-dense.css`, `frames-frameless.css`,
`sweepResult.ts`, with their tests; ten showcase specs, `showcase/resultQueries.ts` and two showcase screen files (`BoxedResults`, `ResultScreens`) of the result frame;
`tests/result-shape-css.test.ts` and `tests/result-queries.test.ts`.

## How to check a page

`showcase/otherPage.spec.ts` (12 tests) opens each of the four screens at 1280 x 630 (1.5), 1279 x 663 (1.5) and
412 x 915 (2.625), at a 16 and a 32 px root font, and asserts: the page is higher than the window (except the
short pause page), no `.sk-scroll-box`, nothing held or cut, nothing sticky but the chat strip, nothing wider
than the window, no sideways scroll, and the last line (`data-testid="last-line"`) is above the chat strip after
scrolling to the end. A game's own page takes the same form in its sweep.

## How it goes back

Step B is one branch per game on top of step A, so going back is not taking the branch: the game stays on the
v0.70.0 kit and its step A code. A game that has merged its step B branch reverts that merge (one commit) and
pins `@seasonal/kit` to v0.70.0 again; nothing of step A is touched by step B, and step B adds no data, no
setting and no server part. In the kit, `proto/step-b` is never merged without the owner's decision; dropping the
preview is deleting the branch.

## Open questions (each with a proposal)

1. **Remove `StartCard`'s fit too?** Proposal: yes, in a follow-up, when the owner has chosen step B: a start
   card is a page, and it then takes the same form as `page-start`.
2. **Keep `data-sk-large-text` and `data-sk-two-columns` for games?** Proposal: no; the kit had no other reader
   and the marks are part of the removed result rule.
