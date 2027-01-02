# Adopting kit v0.71.0 (step B: the game screen fits, every other page scrolls; K371, K378)

**Status: a draft (PR against master); not released.** The release is a morning task after the planner's look. v0.71.0 sits on
top of v0.70.2 (the games' step A findings, docs/ADOPT-v0.70.2.md) and is the version a game takes its step B branch on.

**The rule (owner decision of 2027-01-01).** The game screen, the running game itself, works without scrolling: it keeps its
fit. Every other page may scroll when it has to, and does not scroll where its content fits the window. Such pages are laid
out compactly; no shrinking fit comes back for them. Panels on those pages stay flat, without a card frame. Phone windows
belong to every piece of work and every proof (HANDBOOK "The game screen fits; every other page scrolls").

## What a game changes, per page

| Page                   | Before (step A)                                                                                                                                                                                   | After (v0.71.0)                                                                                                                                                                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Result                 | `<ResultFrame headline lines proof reveal placings middle more layout dense frameless panel fitted signature />` inside `DockedScreen`; the frame measured its scroll box and held the first part | `<DockedScreen otherPage markPage chat={…}>` with a column of `Panel`, `Podium` and `Ranking` (`showcase/OtherPages.tsx`, `page-result`). **The order:** the headline (the page's `h1`), the winners (the first three, a `Podium`), the reveal (a `Panel`), then the full standings (a `Ranking`). The window scrolls. |
| Lobby                  | the game's own page in the fitted screen or in a `ScrollBox`                                                                                                                                      | `DockedScreen otherPage markPage` with **the settings** (a `Panel`) first, **then the list of all players** (a `Ranking`) (`page-lobby`)                                                                                                                                                                               |
| Start page             | `StartCard` (fitted, framed, tinted, a `signature` prop)                                                                                                                                          | `StartCard` on `DockedScreen otherPage markPage` (`page-start`): the same slots, flat, not fitted, no `signature`; the game's own parts (the players waiting) follow it as `Panel`s                                                                                                                                    |
| Pause                  | the game's own page                                                                                                                                                                               | `DockedScreen otherPage markPage` (`page-pause`)                                                                                                                                                                                                                                                                       |
| Leaderboard, any table | in a `Panel` that scrolled in a fitted screen                                                                                                                                                     | `Ranking form="table" scroll={false}` in a `Panel` on an other page (`page-board`); a table wider than the page scrolls sideways inside its own box, never the page                                                                                                                                                    |

`otherPage` is the one switch. It makes these true, each from one cause (`src/react/pageKind.ts`, `css/page.css`):

1. the screen and its content box are as high as their content (`data-sk-page="other"`), so the window scrolls where the
   content is higher than the window and does not scroll where it fits;
2. the page's root carries `sk-other-page` in place of `sk-docked-page` (`markPage`, K325);
3. a `ScrollBox` or a `Panel` inside is a plain box: no scroll box, no least rows, no held own row, no foot shadow, no Tab
   stop of its own (`useOtherPage` in `ScrollBox`);
4. **a `Panel` is flat (K378):** no card frame, no ground, no radius, no shadow, whatever its `look`; a `tone` is the one line
   above it. A game that drew its own frame for these parts deletes it;
5. the chat strip is held at the window's foot (`position: sticky`), so it stays in reach while the page scrolls and the last
   line is above it.

A page has one scroller: the window. Where a list is long, it is long on the page and the reader scrolls to it.

**`StartCard` (K378).** It loses its fit: `useFitScale`, the scroll Tab stop, the listener for web fonts and the `signature`
prop are gone, and `css/frames-start.css` reads no `--fit`. It is flat: a rule in the round's season above it and the ring
of its icon, no frame and no tint; it is compact (K380): never wider than the page (its box and its title, which wraps a long word, at a root font of 32 px too) and only as high as its
content needs. The title is the width's size, 1.25rem and 4 % of the width, at most 3.5rem and 7 % of the window's height, never under the display floor
(it was 3rem to 5.5rem, 96 px at a 32 px root font, wider than a 390 px window); the icon is 2.5 to 4rem; the special's heading and the countdown's
number are the lead size, not the title's (they were 42 px). Measured on the showcase's card (an icon, a badge, a special, two facts, a countdown):
452 px high at 1280 x 630 before, 310 px after, at most half the window at every phone and desktop window (spec
`showcase/startPage.spec.ts`). **A game changes:** puts `StartCard` on an `otherPage` screen, removes the `signature` prop, and
deletes its own fit wrapper, `contain: size` or `flex: 1` rules for the card. A fitted page of the game's own that wants the old
look and fit has the recipe in `showcase/FitCard.tsx` and `showcase/fitCard.css` (the fit's fixture).

**A wide table on an other page** (Mini Games' match-over standings and leaderboard at 390 x 844 and a 32 px root font:
`Pts`/`Points` cut, the page wider than the window). The page never scrolls sideways, whatever a table's columns need. A `Ranking`
in the table form on an other page is a box of its own width with `overflow-x: auto` (`css/page.css`): a table that fits shows as it
is, a wider one scrolls sideways inside its box, which is then a Tab stop (`useScrollTabStop`). The Panel's body is never wider
than the Panel (`min-width: 0`, `css/panel.css`). A game changes nothing for this except what it already does:
`Ranking form="table" scroll={false}` on the page (or inside a `Panel`), no own wrapper with `overflow-x` and no `min-width: 0`
of its own. A game that would rather have no sideways box at the phone's width shows the list form there (`form` is the game's
choice). The sample is `page-board`, its spec `a wide table stays in the page` (390 x 844 and 412 x 915, at 16 and 32 px).

## What a game deletes

- Every `ResultFrame` (and its props) and the import. The export is gone from `@seasonal/kit/react`.
- Its own overrides of the frame's classes: `.sk-result`, `.sk-result-first`, `.sk-result-head`, `.sk-result-reveal`,
  `.sk-result-places`, `.sk-result-middle`, `.sk-result-more`, the variables `--sk-result-top`, `--sk-result-box`,
  `--sk-places-min` and the frame's own data attributes (`data-sk-reveal-whole`, `data-sk-variant`, `data-sk-frame`,
  `data-sk-wide`).
- The marks `data-sk-two-columns` and `data-sk-large-text` (only the result CSS read them; `readView` no longer sets them). A
  game rule that named them is deleted.
- The `signature` prop of `StartCard`, and the game's own fitting of the start card.
- In its sweep: `rowsMeasure`, `partFacts` and `resultLines` of `sweepResult` (the module is gone). The sweep's scroll helpers
  are `scrollToRows` and `restoreScroll` of `@seasonal/kit/testing` (`sweepScroll`); `sweepFloors` takes no result lines.
- Its specs of the result frame's boxes (first part, reveal box, placings box, frameless, dense): the new page has one
  behaviour, which the kit's `showcase/otherPage.spec.ts` judges and a game's sweep judges on its own page.

## What stays for the game screen, and why

The game screen is fitted (`useFitScale`, `--fit`), so what a fitted screen needs stays:

| Stays                                                                                                                               | Because                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `useFitScale`, `fit*.ts`, `refit.ts`, `DockedScreen` (without `otherPage`), `ScrollBox`, `Panel`, `Ranking`, `Podium`, own-row hold | the fitted game screen and the blocks it is built of                                                                      |
| `leastRows.ts` (`watchLeastRows`, `renewLeast`) and `useLeastRows`                                                                  | a list in a fitted game screen keeps its least rows; `fitMeasure` and `fitSettle` call `renewLeast`; `ScrollBox` reads it |
| `sheetLeast.ts` (`dockRoom`)                                                                                                        | the chat sheet's least height, used by `ChatDock` on every screen                                                         |

What went with the result frame is what only it used: `placingRows`, `usePlacingsFloor`, `useLongWords`, `useResultBox`,
`resultFloors`; and with the start card's fit, the start card's fitted look (`css/frames-start.css` kept only its flat form).

## How to check a page

`showcase/otherPage.spec.ts` opens each page screen (`page-result`, `page-lobby`, `page-start`, `page-pause`) at the owner's
windows 1280 x 630 and 1279 x 663 (1.5) and at the phones **412 x 915 (2.625)** and **390 x 844 (3)**, at a **16 and a 32 px**
root font, in **light and dark**, and asserts, for each:

- where the content is higher than the window, the page scrolls as a whole and the last line (`data-testid="last-line"`) is
  reachable, fully in the window above the chat strip; where it fits, the window does not scroll at all;
- in a window of 4000 px every page fits and does not scroll (the page has the height of its content, no more);
- no `.sk-scroll-box`, nothing held or cut, nothing sticky but the chat strip, nothing wider than the window, no sideways
  scroll, **no panel with a frame, a ground, a radius or a shadow**.

A game's own page takes the same form in its sweep, at the same windows.

## How it goes back

A game takes v0.71.0 on one branch of its own, after step A. Going back is not taking that branch: the game stays on
v0.70.x and its step A code. A game that has merged its step B branch reverts that merge (one commit) and pins `@seasonal/kit`
to v0.70.2 again; step B adds no data, no setting and no server part.

## Open questions (each with a proposal)

1. **Keep `data-sk-large-text` and `data-sk-two-columns` for games?** Proposal: no; the kit had no other reader and the marks
   are part of the removed result rule.
2. **Does a game with a fitted start page that it likes keep the old look?** Proposal: no, a start page is a page (the
   owner's rule); `showcase/FitCard.tsx` shows how a game that still needs a fitted card builds it from `StartCard` and
   `useFitScale`, as its own code.
