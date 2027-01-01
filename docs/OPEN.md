# Open

The short page over [BACKLOG.md](BACKLOG.md) part one, in order.

The size and layout freeze of 2026-12-09 ended with v0.63.0 (K176). Wishes wait for the owner. Since v0.66.11
the kit gets only fixes and simplification (K210).

- 5\. Adopt the kit: Bingo Royale pins v0.42.1 and is in production (2026-12-01); Mini Games and
  Seasonal Cases are adopted on their branches (v0.44.0 and v0.40.0), their `master` pins v0.18.0
  and v0.11.1; Seasonal Party none, as [ADOPTION.md](ADOPTION.md) plans it.
- 9\. React wrappers: `ChatDock` and the call slot are in the kit since v0.4.0, open until a game
  uses them (the chat frame's link, the dock's arrivals and `DockedScreen` are closed).
- 14\. Framing a host chat from another https origin (T412): deferred, decided 2026-11-23.
- 260\. Prototype "simple fit" (merged from proto/simple-fit, K250 to K262; in release/v0.68.0, tagged after the games' demo matches): open until the games have adopted it. Games adopt it by setting `--sk-list-ground`, keeping headings outside their lists and marking only real lists `sk-scroll-box`. The sticky own row keeps `--sk-own-gap` (3 px) to the box edge.
- 262\. Mini Games' result room: the own row in "Match standings" scrolls away at the end of the panel (the team result follows the table in one scrolling body): to be solved by the coming kit block "Ranking with own row", not in the game.
- 263\. Cases' phone start card: at its ceiling the page scrolls past "All shows": to be solved with the screen templates, not in the game.
- 264\. Seasonal Target, 20x20 board: the main thread is busy 1.2 to 1.9 s after a round ends; the cause is in the game's result drawing (BACKLOG 264), to be looked at in the game.
- 265\. The website uses no kit list part, so `--sk-list-ground` is not added there: to be revisited when the website gets its first list.
- 294\. KF-23 (2026-12-29, Mini Games): the held own table row is filled as one box since K296 (BACKLOG 294); done when Mini Games has moved its own-row look (`apps/web/src/round/result.css:245-247`, `.round-you`) into `--sk-own-shadow` as an inset colour and checked its standings at 1279 x 663 at 1.5.
- 331\. The gates through the package (2026-12-31, K329 to K331; BACKLOG 330 to 332): done when Cases and Mini Games run `pnpm exec sk-gate` on the version, the sonarjs gate runs on base and head in each (Cases takes the sonarjs block out of its `eslint.config.js` again, f8fc917), Mini Games has measured its sonarjs time and set its limit at about twice it, and Mini Games' Journey 42 settles at 1280 x 720.
- 343\. The sonarjs gate in Mini Games (2027-01-01, K346; BACKLOG 343): done when the run of `.github/workflows/gate-probe.yml` on Mini Games' head 764c6cc has been read, its real error and memory named, and the fix (the heap as a documented setting in `sk-gate.json`, or the kit's run made cheaper) is in. Mini Games' later run on 84099b7 was green; the cause of the red one is not yet shown.
- 340\. The least height of a list rests (2026-12-31, K342; BACKLOG 340): done when Mini Games' Journey 42 (Guess The Number's result at 1280 x 720 after a bot's guess) settles on v0.69.1: `data-sk-least` one value, `data-sk-fit-pending` gone within a second of the last change. The kit proved the reading in a unit test only; no layout of its own alternates on v0.69.0.
- 333\. The emblem's resample by take order (2026-12-31, K332; BACKLOG 333): done when Bingo has taken its bench proof (live first, then the bench, at 1279 x 663 at 1.5) on this version and the pictures equal; if they differ again Bingo writes a Kit finding with both pictures.
- 297\. The sweep's balance file (2026-12-29, K298): the Sweep workflow uploads the artifact `sweep-times` after each run; the kit's own `showcase/sweep-times.json` is committed from the first run (52439142351, five units of 2.4 to 2.6 s); done when a run that uses it shows the parts' durations within a quarter of each other.
- 298\. The crash screen (2026-12-29, K299, Mini Games' O219): done when Mini Games has replaced `RootErrorBoundary.tsx` and `crashScreen.css` with `CrashBoundary` and checked its crash screen at 1279 x 663 at 1.5 (docs/ADOPT-v0.69.0.md).
- 299\. The gate tools in the package (2026-12-29, K300, with 279): done when Bingo, Cases, Mini Games and the website each call `sk-gate` from the package and have deleted their own copies of the runner (docs/ADOPT-v0.69.0.md).
- 300\. KF-25 (2026-12-29, Mini Games): the held own table row has the kit's plate since K301 (BACKLOG 300); done when Mini Games has re-taken Bomb Defusal's result at 1279 x 663 at 1.5 and sees no strip under the held row. Nothing to change in the game.
- 301\. KF-26 (2026-12-29, Mini Games): the own row is marked and plated where the scroller is not the kit box since K302 (BACKLOG 301); done when Mini Games has re-taken Guess The Number's ranking on its docked round page at 412 x 915 at 2.625 and sees no digit under the held row. Nothing to change in the game (its `.round-live` container stays). Since K303 (KF-27, round 5) the plate also covers the four corners of the row plus its gap: done when Mini Games has re-taken direction picture 4 (the ranking's rounded 10 px own row) and sees nothing of a neighbour row in the held row's corners.
- 304\. The showcase job in three shards (2026-12-30, K306; BACKLOG 304): done when the first pull request to `master` after `next/v0.69.0` merges shows the required check `showcase` as passed (not "expected") and the branch protection's list still reads `showcase`; the owner checks it at the merge.
- 302\. KF-28 (2026-12-29, Bingo): a list's foot shadow stays inside its box since K304 (BACKLOG 302; on `next/v0.69.0`, with v0.69.0); done when Bingo has re-taken the final result as player at 1280 x 630 at 1.5 with the own row held at the foot and sees no dark line under the held row's plate (device row 671 at the box's edge 670.22). Nothing to change in the game.
- 303\. KF-29 (2026-12-29, Mini Games): the held own row's plate reaches no further than the gap plus 1 px past the row since K305 (BACKLOG 303); done when Mini Games has re-taken the Guess The Number ranking at 412 x 915 at 2.625 with a 16 px root font and sees no ground colour in the dark frame beside the held row (held at the foot and at the head) and the row's four corners still clean. Nothing to change in the game (no padding to widen).
- 289\. KF-17 (2026-12-28, Bingo): the kit draws the focus ring of its scroll boxes since K291 (BACKLOG 289); done when each game has removed its own ring for kit scroll boxes.
- 290\. KF-18 (2026-12-28, Bingo): the held own row's plate is the row's own box-shadow since K292 (BACKLOG 290); done when each game has moved its own-row inset box-shadow into `--sk-own-shadow` (Bingo `apps/web/src/components/results.css:75-78`, Mini Games `apps/web/src/round/roundRows.css:54-57`) and checked its pictures.
- 288\. KF-16 (2026-12-28, Bingo): the held own row's plate overlaps the row since K290 (BACKLOG 288); done when Bingo has re-taken its final result at 1279 x 663 and 1920 x 950 at DPR 1.5 and 2.5 and sees no line under the held row.
- 287\. KF-15 (2026-12-28): a margin under a fitted part is no longer counted by the fit (K259), now said in the CHANGELOG and the adoption list; done when each game has checked its fitted roots for a `margin-bottom` and moved the air into the root's `padding-bottom` (BACKLOG 287).
- 279\. The five code-quality gates are in the kit (K272); done when each game and the website has taken them with its adoption (BACKLOG 279).
- 278\. `src/testing/compareCapture.ts` (the old capture name, kept for the games) goes in the kit version after every game and the website have moved to `capture` and `compare` (BACKLOG 278).
- 276\. The base blocks (K263, K264): merged from `feat/base-blocks`, in release/v0.68.0; done when every project has adopted them and deleted its own build (BACKLOG 276).
- 319\. The shared game parts of step 3 (K321, `next/v0.70.0`): Panel, Ranking, Podium and the head and bars items are built; done when each project has adopted them in one go (BACKLOG 319, docs/ADOPT-v0.70.0.md).
- 142\. Mutation testing: a manual GitHub workflow since v0.67.3 (K237), not a check; its first report is in BACKLOG 142.
- 143\. Player figure (K153): released in v0.57.0; open until the website hands the code to the games
  (`X-Acting-User-Figure`, the website's own task).
- 144\. Figure animations: wave, cheer, nod, jump, walk; reduced motion stands still (the static cheer pose is in v0.58.0).
- 145\. Season items to win for the figure: the owner decides the rules first.
- 146\. Season ring around the figure in season games.
- 148\. TypeScript 7: blocked until `typescript-eslint` supports it (Renovate #153; 2026-12-14: the lint of its pull request still stops with "typescript-eslint does not support TS 7.0").
- 158\. Fit: a refit costs about 300-600 ms of style work (Bingo 4399db7), stalling the drum's rAF loop and CSS animations during the ball draw: done when a signature change during the draw costs no drum frame. v0.64.1 (K184) cut the fit's part at the change to the round from about 1200 to 220-300 ms and an ordinary refit to 26-61 ms, with no change to how a screen looks; under 50 ms at a change of screen needs a change of how screens are sized: the owner's question.
- 166\. The sweep does not reach played states: done when the owner decides to build it.
- 168\. In a list with a sticky row, rows arriving above the reader move the list: done when the owner decides (on the prototype, 260, the helper is gone: the item is struck when the owner releases it).
- 171\. Probe: some slices of a pass are still over 50 ms in a played match: done when none is, or the cause is shown to be the game's.
- 173\. Repair audit 2026-12-13, rework at the cause: planned as one rework after the three games have adopted v0.64.0 (the prototype, 260, has no code left for F3, F5, F6, F12 and T3: BACKLOG 173).
- 177\. Two browser flakes of the nightly run, found while building v0.66.5: WebKit `cases.spec.ts` "the fold does
  not depend on the way to 1536 px" (once on CI, 10 of 10 pass locally) and Firefox `resultColumn.spec.ts` long
  boards at 32 px (passes alone): done when each is fixed at its cause or shown to be the runner's load. Measured in
  v0.66.5 in a Linux container (the runner's image, 2 CPUs, one worker): the WebKit fold differed by path once in 28
  runs with the current code (the one header 1504 px wide folded, a fresh load did not) and 0 in 8 with v0.66.4's
  `fitPage`, too few to say the release caused it; Firefox's 32 px placings passed 80 of 80; the browsers workflow was
  green on the last commit and red on the two before it (this fold once, Firefox's 32 px once). v0.66.7 (PR 200, CI run 50457051870): the same family failed once in Chromium (resultColumn long-board-multi 1280x720 at 32 px, "2 of the first 3" placings in sight, after 578 ms); 0 failures in about 1000 local Chromium runs of that file (258 at 6 workers, 125 of the one test, 480 at 16 workers). The cause is not shown: done when the family is fixed at its cause or shown to be the runner's load. The whole-rows specs that failed in v0.66.9 are gone with the cut (v0.67.0). Firefox `leastLine.spec.ts` fails on every CI run (v0.66.11 nightly, v0.67.1 branch runs 51316052568, 51323118209, 51333103015) and passes locally on Windows: the spec waits 5 s and reads the same numbers, least 80 for three rows that end at 60 with a strip of 22 (82 expected), so it is not a late font; cause not found (`src/leastRows.ts` `leastOf` reads the rows while the box is lifted and the copy hidden: the next step is to log `shown` there on a Linux Firefox).
- 179\. Mini Games' Seasonal Target player result stands at the floor 0.6 at 1280 x 630 and 1279 x 663 at 1.5 on
  some runs (its right column is 42 px over the room; the standings' tie order flipped the scale between 0.76 and
  0.60: the kit's cause, the pinned copy's room left out where the own row stood among the counted lines, is fixed
  in v0.67.1, `src/leastRows.ts`; the flip that stayed, 0.88 or 1.04 at 1279 x 663 with a tall own row among the counted lines or past them, is the row counted twice and once: fixed in v0.67.4, K240). The kit's part is finished (v0.66.11, BACKLOG 196: a game scroller takes the strip and sign at the floor;
  BACKLOG 176 is part of this entry): done when Mini Games has cut the column or decided otherwise, and the owner
  decides on the flush-bottom reading in `reachOf`.
- 222\. Cases' result screens show "More below" over a band (K222, K233): measured in v0.67.3 at the three windows, 7, 40 (painted 15 to 38) and 0 px; the band is the heading the fold of 2026-12-22 moves whole below the sign (`src/foldHeadings.ts`), its height with the margins, not a cause of Cases': it stays, no kit change (the owner of 2026-12-23: rule A covers a band up to about 40 px). Cases' registration page scrolling 5 px at 1280 x 630 (K221) is Cases' own.
- 191\. A column in the docked main follows the fit's scale but is not read by it (Mini Games' Mind Games host view):
  done when Mini Games puts the log column into the fitted root (owner answer of 2026-12-22; the kit's part is finished).
- 274\. Kit audit of 2026-12-26, theme docs: 02-6, 02-7, 02-11, 02-14 and 02-15 are done in chain 4; 01-10 waits for the owner (the settings file), 08-6 for the other branches (BACKLOG 274).
- 273\. Kit audit of 2026-12-26, theme tests: built in chain 4, 12-4 with 01-29 on the release branch; the ops, Pester and showcase ones wait for the pull request's jobs (BACKLOG 273).
- 272\. Kit audit of 2026-12-26, theme config, CI and ops: 01-6 and 11-11 wait for the owner's settings decision; 04-6 and 11-12 are done (BACKLOG 272).
- 271\. Kit audit of 2026-12-26, theme magic numbers: 01-26 is done by the owner's decision of 2026-12-26 (K266); 01-29 is done (no px minimum in the result frame, K268); the probes' copies of the one-pixel slack (08-5) are in files of `proto/simple-fit` (BACKLOG 271).
- 269\. Kit audit of 2026-12-26, theme patch on patch: 05-12 and 10-7 are rebuilt (05-12 corrected after the nightly WebKit run, proven by the Browsers workflow); 01-24 and 07-1 wait for the branches that change their files (BACKLOG 269).
- 270\. Kit audit of 2026-12-26, theme special cases: 01-8 waits for the kit planner; 09-15 needs a game to change first; 04-14 is partly in `showcase/main.tsx` and 07-16 leaves one name in `docs/HANDBOOK.md` for after `feat/security-small` (BACKLOG 270).
- 268\. Kit audit of 2026-12-26, theme dead: 01-3 to 01-5 are decided (the unused `READ_ONLY` export is gone; the two a test uses stay); 05-1 is done.
- 267\. Kit audit of 2026-12-26, theme copies: 01-22 is done (one definition in `tokens.css`, K41 kept); 02-14 moved to `night/kit-docs`; 08-13 is done (the two edge test files are folded into the modules' own); 05-4, 05-7, 07-2, 09-2, 10-1 and 11-1 are partly or wholly in files of another branch (BACKLOG 267).
- 266\. Kit audit of 2026-12-26, theme mechanisms: every id is closed, 07-6 by the owner's decision of 2026-12-26 (K265, a visible change; BACKLOG 266).
- 275\. Kit audit of 2026-12-26, theme security: the command guard and the settings (01-1, 01-2, 01-7) are closed by K273 and 01-14 (the release's builder images) is pinned; the HANDBOOK line for the same-origin frames (07-17) is left, see BACKLOG 275.
