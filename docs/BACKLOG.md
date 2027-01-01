# Backlog

Part one is what is open, each item with what "done" means. Part two is what is closed, each item
with what closed it. A closed item moves from part one to part two in the same commit that closes
it, and keeps its number. [OPEN.md](OPEN.md) is the short page over part one.

## Part one — open

The size and layout freeze of 2026-12-09 ended with v0.63.0 (DECISIONS K176); an item marked "after the
freeze" waits for the owner like any other wish.

Each item keeps its number for good, so the lists are bullets with the number in bold: a
numbered Markdown list would be renumbered by the formatter once an item closes.

- **5. Adopt the kit in the games:** Mini Games first, then Bingo Royale, then Seasonal Party,
  each in its own PR with the owner's approval, following the CHANGELOG's migration notes. Done
  when: each game pins a kit tag and has removed its own copies of the moved parts. The plan per
  game, with paths, order, risks and tests, is [ADOPTION.md](ADOPTION.md) (2026-11-21). State
  (checked 2026-12-02 on each `master` and each branch that moves further): Bingo Royale `1874f10`
  pins v0.42.1 (its branch `feat/kit-0.22` merged on 2026-11-30, PR #76) and has been in
  production since 2026-12-01; Mini Games `master` `5d3088e` still pins v0.18.0, its branches
  `feat/kit-0.22` (`548717c`) pins v0.44.0 and `feat/production` (`fb7c8e6`) v0.42.1; Seasonal
  Cases `master` `022e47a` still pins v0.11.1, its branch `kit/v0.17-adoption` (`11b3019`) v0.40.0;
  Seasonal Party `a09f803` (and its branch `proto/sumo`) pins none.
- **9. React wrappers.** What is left of it: `ChatDock` and the call slot, the shared call's
  included (`onSharedCall`, v0.37.0: no game uses it yet). In the kit since v0.4.0
  with tests. Done when: a game uses them. Checked 2026-11-25: Mini Games `1988346` uses
  `DockedScreen` with `withoutChat` (`apps/web/src/match/DockedMatch.tsx` line 54), so no dock and
  no call slot; Seasonal Cases `073f9ad` uses `useDockReserve` and `useFitScale` only; Bingo's
  `master` has its own `ChatDock` around the kit's frame. The chat frame's link (9a) and the
  dock's arrivals and `DockedScreen` (9b) are closed (part two).

- **340. A list's least height alternated by a pixel and the fit never came to rest** (Mini Games, Guess The Number's result at 1280 x 720 after a bot's guess, Journey 42 on PR #129; measured on a3aa3ef: `data-sk-least` 105 and 106, the box 91.81 and 92.81, written 130 to 174 times in 10 s): `leastOf` read the part's chrome from two whole numbers. Closed in the kit by K342 (`src/leastRows.ts`, `src/leastRows.test.ts`); open until Mini Games sees its page at rest on v0.69.1 (OPEN 340). When it is, it moves to part two.

- **14. Framing a host chat from another https origin** (Mini Games T412). Deferred (decided
  2026-11-23): not built, and not planned for a release until the owner takes it up. Today
  `OriginChatFrame` is local development only (K32). Done when: the owner takes it up, and the
  kit has it with a test and a security pass.

- **142. Nightly mutation testing** (check tiers, K150, owner decision of 2026-12-06; not planned for any release: whether to keep it is the owner's question,
  see OPEN). Tests that need no sabotage proof are to be covered by a nightly mutation run that
  reports surviving mutants, never a pull request check. Done when: the kit has a nightly workflow
  and a template for the games, as knip has (K151), and its first report is read. Stryker (10.1.1) was left out of the static workflow of v0.58.0 (K165): not shown to run under 30 minutes on the kit, so it stays here. v0.67.3 (K237): `.github/workflows/mutation.yml`, by hand only, report only; first run 2026-12-23 (run 51441097345, 2529 mutants in 21 files, 47 min): mutation score 79.40 % (79.56 % of those covered; 2003 killed, 516 survived, 5 without coverage). The five weakest files: fitSettle.ts 70.7 % (survivors in the settle loop, lines 109 to 115 and 145 to 149 above all: comparisons and arithmetic of the scale search, string literals), sheetLeast.ts 71.0 % (lines 87, 111, 150 to 160, 188), contentBelow.ts 73.0 % (the drawn-tag set and the border sides; tests added after v0.67.3), ownPin.ts 75.9 % (lines 91 to 113, 141 to 156: the pin's arithmetic and class names), fitMemory.ts 76.1 % (lines 40 to 47, 74 to 80); `contentBelow.ts`, `ownPin.ts` and `fitMemory.ts` are gone on `proto/simple-fit` (260), whose workflow names the files that are left. Most survivors are string and arithmetic mutants of measure code that jsdom cannot judge; the real gaps are for the next release to close one file at a time. Not a gate.

- **143. Player figure** (K153, owner decisions of 2026-12-07). Released in v0.57.0: the catalogue,
  the code, the random figure, the SVG with its groups and pivots, `Figure`, the sign-in header and the showcase's
  Figures screen. The owner looked at it and approved it, and it is released (v0.57.0). Done when: the website hands the code to the
  games (`X-Acting-User-Figure`, the website's own task).
- **144. Figure animations** (K153). Wave, cheer with both arms, nod, jump and walk, moving only the figure's groups
  around their pivots (HANDBOOK "The player figure"; the static cheer pose, both arms up, is in v0.58.0, K164); `Figure` then draws the SVG inline instead of as an `<img>`.
  Under `prefers-reduced-motion` the figure stands still. Done when: the owner has decided which motion shows
  when, and the kit has it with tests.
- **145. Season items to win for the figure.** Items a player wins in a season, shown on the figure. Done when: the
  owner has decided first the rules for who gets what, and the kit draws them with append-only ids.
- **146. Season ring around the figure in season games.** A ring in the season's colour around the figure in a
  season game. Done when: the owner has decided its look, and the kit has it with tests in both themes.
- **148. TypeScript 7** (Renovate PR #153, 2026-12-08). Blocked: `typescript-eslint` (8.75.0, the latest) takes
  TypeScript `>=4.8.4 <6.1.0` and stops the lint at once ("does not support TS 7.0"); dependency-cruiser (K165)
  reads 5, 6 and 7.1 or later, not 7.0. Done when: a released `typescript-eslint` supports 7, and the PR is
  rebased and green (the kit's `pnpm verify`).
- **166. The sweep does not reach played states** (K171). The sweep opens each screen at the start of a state; faults that appear later in a match are not seen by it. Done when: the owner decides to build it.

- **168. Rows arriving above the reader move a list with a sticky row** (v0.62.0, K174). Such a box is taken out of the browser's scroll anchoring (`overflow-anchor: none`, `src/wholeRows.ts`), because anchoring and the helper moved Mini Games' standings without end. So a row that arrives above the reader's place shifts what they read. Done when: the owner decides. On `proto/simple-fit` (260) the helper is gone and no rule sets `overflow-anchor`, so the premise holds for released versions only; the item is struck when the owner releases the prototype.

- **171. Some probe slices are still over 50 ms** (v0.63.0 release gate, 2026-12-13). v0.63.0's goal was no slice over 50 ms in a played match; it is not met. Bingo's demo match: 10 of 456 passes, worst 172 ms (v0.62.1: 286 of 540, worst 717 ms); median 15 ms. The slowest parts of those passes are `clippedFits` (to 229 ms), `textSizes` (227 ms), `fixedOverlaps` (156 ms) and `signWords` (113 ms). Mini Games' five games: 59 passes over 50 ms, worst 327 ms (`signOverlaps` at 390 x 844); Cases: 6 of 180, worst 681 ms. The cause of these single slices is not measured: a slice's first layout read also pays the style work the game left pending, and the runs were not split by that. Done when: no slice over 50 ms in Bingo's played match, or the share of the game's own pending style work is measured and the goal restated. v0.63.1: one cause inside the probe found and fixed (`fixedOverlaps`, `collapsedFits`, `signJumps` and `signWords` walked all their elements without a break, `src/testing/probeFixed.ts`, `probeSign.ts`; `probeSteps.test.ts`); its release gate (DELIVERY "v0.63.1") shows no clear gain in the played matches: Bingo 6 of 984 (worst 87 ms), Mini Games 57 of 1572 (534 ms), Cases 11 of 192 (243 ms), at high load. `seasonal-target` had the most (25 and 28 passes in two branch runs, 9 on v0.63.0), the cause of which is not known. Next step: the probe names the step that held each longest slice. No work on it before that is planned (owner decision of 2026-12-14). v0.64.2 (K185): the longest slice of Cases' page (1178 ms) was `coveredParts`' hit test of 40 targets with the pointer rules of all parts lifted; it takes one target to a step now and lifts only the parts near it. Still open for the other parts' slices. On `proto/simple-fit` (260) the checks `signOverlaps`, `signWords`, `signJumps` and `wholeCount` and their files (`probeSign.ts`, `probeWhole.ts`) are gone, so the slices named for them are not there; the others stay open.

- **177. Two browser flakes of the nightly run** (v0.66.5). WebKit `cases.spec.ts` "the fold does not depend on the way to 1536 px" failed once on CI (one header folded differently; 10 of 10 pass locally) and Firefox `resultColumn.spec.ts` long boards at 32 px failed on CI (passes alone; axe times out under six workers locally). Not fixed: no cause is shown yet (the runner's image reproduced the WebKit one once in 28 runs; the numbers are in docs/OPEN.md 177). Once more in v0.66.7's CI in Chromium (resultColumn long-board-multi at 32 px), not reproduced locally in about 1000 runs. Done when: each is fixed at its cause or shown to be the runner's load.

- **179. Two things noticed while building v0.66.7** (K203). (a) Mini Games' Seasonal Target player result stands at the floor 0.6 at 1280 x 630 at 1.5 on every path: its right column (the "Next round" panel 207 px with the players list at its least, the "Match standings" panel 153 px with the first row, the pinned copy's room and the strip) is 42 px higher than the room (438.8 of 397 px); the player result is a screen of its own and is not compared with the host's. That is the game's layout; it is a note to Mini Games, not a kit change. (b) The reading did not see a part that stands below a box that scrolls or clips between it and the fit's box: Mini Games' result grid scrolls by design and is 2 px lower than the fit's box, so its "Match standings" panel ended 1.6 px below the grid's edge (the corners lost) while 395.4 of 397 px "fitted" (seasonal-target-next-round at 1280 x 630, 0.95). Fixed in v0.66.7 at its cause (`src/fitClip.ts`, `clippedBy`, owner decision of 2026-12-20, K203). The flush-bottom reading of `reachOf` (a part that ends flush with the box's edge is read at its natural bottom, which made the used height dip at single scales) is not changed: no screen depends on it. v0.66.11 measured (a) again (Mini Games `fix/kit-0665` 7ad0091e, owner order of 2026-12-22 that called it a regression of v0.66.9 and v0.66.10): it is not a kit change. The same kit gives 0.76 and 0.60 on different runs: the standings tie order flips between the host row first and the own row first, and with the own row second the "Match standings" panel needs 153 px (host row, pinned copy of the own row, strip) against 112 px; at 0.60 the right column needs about 344 px against about 322 at 1280 x 630, and the game's own scroller (`.round-result`, `overflow: auto`) takes the overflow, so the kit's last resort shows no "More below" (v0.66.8 four runs: 0.76, 0.76, 0.76, 0.60; v0.66.10 four runs: 0.76, 0.76, 0.60, 0.60). The kit change that part asked for was built in v0.66.11 (BACKLOG 196: a game scroller inside the fit's box takes the kit's strip and sign at the floor, `src/fitInner.ts`), so the kit's part is finished. This entry also holds what BACKLOG 176 (the first trial of Seasonal Target's result at 0.6, closed: not reproduced, no kit change) and BACKLOG 196 (closed) said. v0.67.4 (K240) found the rest of the flip by reproducing it in Mini Games' real state with both tie orders (a scratch clone, the standings' order set from the page): the own row, three lines high, counted as a row among the counted lines and again as the copy's room (v0.67.1), once past them; 0.88 with the host's row first, 1.04 with it third. Fixed in `src/leastRows.ts` (the others' lines and the own row by its copy's room, once; `src/leastPin.test.ts`); 1.04 in both orders and in the natural one. Done when: Mini Games has cut the column or decided otherwise (a), and the owner decides on the flush-bottom reading.

- **223. Findings of the audit of 2026-12-23** (run once on master 0a926e5; fixed in the same PR: two dead exports `settleAncestors` and `releaseAncestors` in `src/react/useScrollTabStop.ts`, the unused `heard` property in `src/wholeItems.test.ts:153`, a SC2016 note in `.github/workflows/release-image.yml:189`, a stale `src/fitInner.ts` in HANDBOOK). Fixed in v0.67.2: the knip exports, `dependency-cruiser` as a devDependency, the stale `ops/` paths in the docs, the 19 HIGH Trivy image findings (busybox, libcrypto3, libssl3, libxml2: the test image takes `apk upgrade`), Trivy `fs` in the nightly static run (K229). Left, each with a proposal:
  - zizmor (offline, v1.33.1): 8 low findings `self-repository` (`./.github/...` could be `$/...`) in `ci.yml:57,75,142,156,221`, `release-image-dry-test.yml:32`, `release-image-test.yml:30`, `scan-test.yml:25`; 27 are suppressed by the repository's own ignores. Left in v0.67.3 with its reason: the pinned form (`owner/repo/.github/...@<sha>`) would make a pull request run the last released copy of a reusable workflow, not its own changed one, and the kit tests exactly those changes; no high or medium.
  - Done in v0.67.3: axe over the showcase at the three windows in both themes (K236), two faults fixed; Stryker as a manual workflow (K237).
  - Not run to the end: the licence check (the kit has no runtime dependency). Trivy and Semgrep are not run on the PC (they were killed for memory); the nightly runs Trivy. Proposal: leave as it is.
- **260. Prototype "simple fit"** (merged from `proto/simple-fit`, K250 to K262; in `release/v0.68.0`, tagged after the games' demo matches). The owner judges it by pictures. Done when: the games have adopted v0.68.0. Games adopt it by setting `--sk-list-ground`, keeping headings outside their lists and marking only real lists `sk-scroll-box`; the sticky own row keeps `--sk-own-gap` (3 px) to the box edge. What of the items below it makes no longer true, it says (168, 171, 173); they are struck or reworded when the owner decides.
- **262. Result room, Mini Games: the own row in "Match standings" scrolls away at the end of the panel** because the team result follows the table in the same scrolling body (sticky is bound to the table). To be solved by the coming kit block "Ranking with own row" (block list, step 3), not in the game.
- **263. Cases phone start card: at its ceiling the page scrolls past "All shows".** To be solved with the screen templates (block list), not in the game.
- **264. Seasonal Target, 20x20 board: the main thread is busy 1.2 to 1.9 s after a round ends** (longest task after the end, Chromium at 1280x630, three runs each on a loaded PC: current kit 1832, 1681, 1234 ms; kit 3b72583 2992, 3650, 1216 ms). The kit's measure change (one tolerance) shows no regression. Tried and not kept: `data-sk-draw` on the result panel's board (1350, 1873, 1181 ms): `.st-board` is already `container-type: size`, which implies size, layout and style containment, so the mark adds nothing. The cause is in the game's result drawing, not in a kit part; to be looked at in the game (a profile of the end-of-round render), not with a kit part.
- **265. Website (`seasonal-entertainment`) uses no kit list part** (no `sk-scroll-box`, `ScrollBox`, `data-sk-own` and no `kit/css` import in `client/src`), so `--sk-list-ground` on its gradient ground has no use there and was not added (no part for later). To be revisited when the website gets its first list.
- **287. The games check for a `margin-bottom` under their fitted parts** (KF-15, 2026-12-28; found by Mini Games, MG-R2-2): v0.68.0 no longer counts a margin under a fitted part (K259) and did not say so; the CHANGELOG and `docs/ADOPT-v0.68.0.md` now do. Done when: Bingo has checked `ballFlight.css`'s `.arena-machine` margin-bottom, Mini Games has finished O329 and read its other fitted roots, and Cases has read its fitted roots (the adoption list names what the kit could and could not read), each moving any air under the last parts into the fitted root's `padding-bottom`.
- **279. The games take the five code-quality gates** (K269, K272). The kit has them: `tools/gate.mjs`, the `gate` job of `ci.yml`, `quality-stock.yml`, `docs/tools/quality-gates.md`. Done when: each game (and the website) has the five configs, the jobs and the nightly stock in its own repository, and its templates (`docs/templates/knip.yml`, `static.yml`) are replaced by the gates (the kit's `docs/templates/` follow with the first game that adopts them).
- **276. The base blocks (K263, K264; merged from `feat/base-blocks`; in `release/v0.68.0`):** the action button, the confirmation, the messages, the load state and the help are built and proven on the showcase's `?screen=blocks`; done when the games, the website, the bot admin pages and the race have each switched and deleted their own build in the same change (HANDBOOK "Building blocks", step 4). Their removal lists are in the main Plan chat's block list. The help's body is a text box, not a list: it carries no `sk-scroll-box` class and has no foot shadow (K271); its removal list needs no list part.
- **278. Remove `src/testing/compareCapture.ts`** (the thin re-export of `captureScreens`, `COMPARE_SIZES`, `COMPARE_INSTANT`, kept for Mini Games, Bingo Royale, Cases and Party; K270, owner answers of 2026-12-27). The games and the website move to `capture` and `compare` with their adoption of the kit version after v0.68.0. Done when: every one of them has moved and the file is removed in the kit version after that (the last one to move says so in its adoption PR).

### Repair audit 2026-12-13: rework at the cause

- **173. The repair audit's items that change behaviour** ([its report of 2026-12-13](notes/repair-audit-2026-12-13.md), moved into master's docs with v0.66.6; the branch `notes/repair-audit` is gone). Planned as one rework after Bingo, Mini Games and Cases have adopted v0.64.0. Done when: each line below is reworked at its cause or struck with its reason.
  - F3 "More below" (`css/scroll-box.css:42-90`, `src/scrollMore.ts:36-81`, `src/testing/probeSign.ts:114-173`): words and strip in their own cell of a frame (157).
  - F4 the open chat sheet's least height beats its cap (`css/dock.css`): one expression that says which limit wins.
  - F5 whole rows (`src/wholeRows.ts`): not proven; see 168.
  - F6 when to fit again (`src/fit.ts:119-137`, `src/fitFollow.ts`): one scheduler for every reason.
  - F7 the result's first part has six height rules (`css/frames.css:76-313`): one rule per state sets a variable, one place reads it.
  - F8 a root-font change (`src/viewMarks.ts:113-133`, `src/react/useDockReserve.ts:27-40`, `useHeaderFold.ts:147-150`): one subscription in `viewMarks`.
  - F9 the bar and header growth formula (`css/fit.css:64-70`, `useHeaderFold`, `src/testing/probeText.ts`): CSS states it once, the others read it.
  - F10 two strip-height tokens (`css/dock.css`, `src/dockStrip.ts`): Bingo and Mini Games move to `--sk-dock-strip-height`, then the old name goes.
  - F12 observer-loop deferrals (`src/scrollMore.ts`, `fitScroll.ts`, `useScrollTabStop.ts`): one "write in the next frame" helper.
  - T3 the sign exception (`src/testing/probeRules.ts` `underSign`): ask `::after` of every box; this changes findings where a game has its own sticky `::after` on a scroll box.
  - T5 the visually hidden block (`css/shell.css` twice, `bar.css`, `header-account.css`, `steps.css`): one class or one custom media rule; this changes selectors a game may rely on.
  - On `proto/simple-fit` (260) the code of F3 (the sign and `scrollMore.ts`), F5 (`wholeRows.ts`), F6 (`fitFollow.ts`), F12 (`scrollMore.ts`) and T3 (`probeSign.ts`, the sign exception) is gone, and F7's rules are five in one container query (`css/frames.css`, K261); those lines are struck when the owner releases the prototype.

### Fit: measured defects

- **158. A refit costs about 300-600 ms of style work and stalls the drum** (Bingo `fix/kit-0.57.1` 4399db7, kit v0.60.5, 2026-12-12). About 32 ms per `--fit` step and about ten steps; a signature change that arrives during the ball draw stalls the drum's requestAnimationFrame loop and the CSS animations for that time. Done when: a signature change during the ball draw costs no frame of the drum, measured on Bingo, without a change to fit sizes. Bingo fixed its drum stall at its cause (`fix/kit-0.57.1` 8f0f15b, `apps/web/src/game/fitSignature.ts`: the signature no longer changes with the server's `seq`, so a draw no longer refits). The refit's cost (about 300-600 ms of style work) stays open; no kit hold is built. v0.63.0 leaves it as it is (the owner's order of 2026-12-13). v0.64.0 (K180) removes the cost of a refit that ends where it started (refit median 553 → 44 ms player, 368 → 89 ms host console, scale changes included; docs/MORNING-2026-12-14b.md). v0.64.0 also removes the restyle of the whole page on a try above 1 (the page's fit is given to the kit's bars alone; on a page of 6000 elements that write took 25 ms and now takes 5 ms). Still open: a refit that tries another scale restyles and lays out the fitted box once per try (about 20-70 ms each on the measuring machine), so it can hold the main thread for more than 50 ms; the box's sizes follow `--fit`, so only a change of how screens are sized would remove it (the owner's to decide). Owner decision of 2026-12-15 (K183): this waits for Bingo's measurement of the refit's holds after it has adopted v0.64.0, and is decided from that. Bingo's measurement came (`ef09ea0`: the refits are at the change from the waiting room to the round, tasks of 123-408 ms, frame gaps up to 667 ms), and v0.64.1 (K184) is the answer to it: a fit tries fewer scales (the line through two measurements, the ceiling at once where the parts take no more room), reads the parts that end at the box edge in one layout, and does not measure the scale it ends on a second time; `sk-after-fit` lets a game start an animation after the fit. On the same demo match (1280 x 630 at 1.5, one run each, load 74 % before and 29 % after, so by counts: a refit of three writes 13 restyles and 12 layouts before, 7 and 6 after) the fit's part of the change to the round fell from 1218 to 295 ms (host console) and from 1261 to 218 ms (player), an ordinary refit's from 43-156 to 26-40 ms (host) and 87-211 to 42-61 ms (player). **The goal of no task of the fit over 50 ms at a change of screen is not met:** a new screen needs two or three restyles and layouts of the whole screen at the least, 6-14 ms each on this machine under load, and the game's own mounting before the first write is 25-70 ms (Bingo's, numbers in docs/DELIVERY.md "v0.64.1 for the games"). What is left is the owner's question: a change of how screens are sized, so that a try costs less than a layout of the whole screen. Owner decision of 2026-12-18 (K198): 67-97 ms per step on Cases' phone stage is accepted; what is left is Cases' own rendering (about 2000 elements restyled at a step), not the fit's. Owner decision of 2026-12-15: v0.64.1 is released as it is and 158 stays open; the drum and ball stall at a screen change is expected to be gone once a game starts those animations from `sk-after-fit`; Bingo measures that after adopting.

- **191. A column in the docked main follows the fit's scale but is not read by it** (found in Mini Games' Mind Games host view, v0.66.11): the round column (`aside.round-column`) carries `data-sk-fit-scale` and `--fit` of the scene's root but is no part of it (`root.contains(...)` is false, the fit measures the scene alone), so what a game lays out in it (a panel that clips, `overflow: hidden`, around a shrinkable wrapper) is judged by nobody. v0.66.11 keeps the list's least height inside the room the panel gives it (BACKLOG 188), which is the part of the fault the kit can own from the list; whether the fit should read such a column was the owner's question. Owner answer of 2026-12-22: Mini Games puts the Mind Games log column into the fitted root. Done when: Mini Games has done it (the kit's part is finished).
- **274. Kit audit of 2026-12-26, theme docs: what is left** (`docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). Closed: 03-9 (the pass for v0.66.7 to v0.67.6 is written; its one finding, the cosign checksums, is fixed on `night/kit-security`) and, on `night/kit-docs`, 01-12, 01-15, 01-28, 02-1 to 02-4, 02-8 to 02-10, 02-12, 02-13 (the dead file names are replaced; the docs test that every named `docs/*.md` path exists is not written), 02-16, 02-17, 03-10, 04-11, 04-16, 05-3, 05-17, 06-1, 06-4, 06-5, 07-8, 10-13 and 11-10. Closed in chain 4 on the planner's decisions: 02-6 (the 24 rows of `docs/TAGS.md` that said "merge of the release PR" say "merge of #N", the pull request of each tag's commit from `git log`, as docs/RELEASING.md says), 02-7 (the notes of the v0.67.0 and v0.67.1 final checks and "What a refit costs" are in `docs/archive/HOW-TO-CHECK-notes.md`; the three commands that bite stay in the sheet), 02-11 (K47, K142, K155's file-and-line list and K170 carry "Superseded by K…", each where a later entry says it replaces it; K143 and K173 are named by no later entry and stay unmarked), 02-14 (the preamble that 18 install proofs repeated word for word and the ops bundle's checksum, spelled out 14 times, are written once at the head of `docs/archive/DELIVERY-archive.md`; the audit's 800 lines are not copies, each proof names its own checks, and those stay) and 02-15 (the archive's last sections follow release order, each release's changes before its proof: a pure move, 1149 non-blank lines and the same sorted lines before and after; the header says "up to v0.63.2"). 08-2 is on `night/kit-copies` (BACKLOG 267). Needs the owner: 01-10 (CONTRIBUTING's section on `.claude/settings.json` must list the file's real differences from the Spirits settings, and the file is the owner's, with 01-1 to 01-8). Left, file in another branch: 08-6 (`scrollingMark.ts` is imported by `scrollMore.ts` and `showcase/shipped.ts`). Done when: each is built or struck.
- **273. Kit audit of 2026-12-26, theme tests: what is left** (`docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). Closed on `night/kit-tests` in chain 3: 05-19, 05-20 (`showcase/` specs, type-checked and linted only: the `showcase` job of the pull request proves them), 07-12, 07-13, 07-14 (the one `matchMedia` stub is `tests/dom.ts`), 07-15, 08-15, 09-16 (fake timers, exact times), 09-17 (the real-shell tests moved to `compareReal.test.ts`, no sleep), 09-18 (`tests/compareKit.ts`), 10-16 and 11-17. Already fixed before: 06-12, 08-14, 11-15, 11-16; no longer true: 09-19 (nothing else names the testing entry's exports); 03-7 is 04-2, fixed on `night/kit-copies`. Kept as the planner restored them (chain 3, piece 0a): 11-14, 12-3. Chain 4 closed the rest here: 04-1 (the Pester test hands the script fake `ssh` and `scp` and reads their calls file), 04-4 and 04-5 (`website-route.test.sh` and `operator.test.sh` wait for what they need, not a sleep; run here with the pinned images and in a container), 05-11 and 06-25 (the showcase waits are on the page's own signs: `document.fonts.ready`, `steady`, `settled`; the `showcase` job proves them), 07-11 (`tests/leakParts.tsx` mounts every export of the entry, and a test fails when one is missing), 08-16 (the stylesheet assertions of four component tests are `tests/frame-css.test.ts`, read through `tests/css.ts`, no assertion lost), 10-14 (`tests/jsdomBoxes.ts` is the one jsdom stand-in of ten probe tests; `sweep.test.ts` and `probeFitScroll.test.ts` keep their own, with other defaults), 10-15 and 11-13 (the stand-in frame's page runs in jsdom). 06-11 was restored in chain 3 (a0ed979), 08-12 and 08-13 are on `night/kit-copies` (BACKLOG 267), and 12-4 (the literal numbers of the result-shape cascade test) is closed on `release/v0.68.0` with 01-29 (BACKLOG 271). Done when: each is built or struck.
- **272. Kit audit of 2026-12-26, theme config, CI and ops: what is left** (`docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). Final status as of chain 3: fixed: 01-13 (Trivy's image is the job's `env` `TRIVY_IMAGE` in both `static.yml` files, in the form Renovate reads; `tests/static-nightly.test.ts` follows) and 04-17 (the two minimatch overrides of `pnpm-workspace.yaml` were dead: without them `pnpm install --lockfile-only` resolves only minimatch 11.0.19, so the `overrides:` block went from the file and from the lockfile; osv-scanner runs in the pull request's CI); fixed on `night/kit-magic`: 05-13 and 06-18 (one `SHOWCASE_PORT` in `showcase/policy.ts`, with 04-15). Needs the owner's word (the collected settings decision): 01-6 (the covered lines of `.claude/settings.json`), 11-11 (`docs/templates/claude/settings.json` and the kit's own `.claude/settings.json` already differ, so a test that compares them fails today: which side is right is the owner's), and 04-6 with 11-12 are done in chain 4 (the planner decided: not one `POSTGRES_IMAGE` in `ci.yml`, but a regex manager in `renovate.json` for the Postgres image the integration test and `ops/test/backup.test.sh` each write once, `tests/renovate.test.ts` holds it to those two files and one value in each). Done when: the owner has decided 01-6 and 11-11.
- **271. Kit audit of 2026-12-26, theme magic numbers: what is left** (`docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). Final status as of chain 3: fixed: 03-6 (`step` and `limit` named once in the two wait loops), 05-14 (`floorPx(page)` in `showcase/screens.ts`, used by `large.spec.ts`; the other specs with a `14` are in files of another branch or compare a different 14), 06-22 (`idOf(list, key)` in `figureCatalogue.ts`; `figureBody`, `figureHair`, `figureHeadwear`, `figureHead` name the parts they draw alone by key, and a test finds each), 06-26 (`TIMES` in `play.spec.ts`, handed to the page), 08-5 in part (`runsOver` in `src/px.ts` for `useScrollTabStop` and `useLongWords`; the probes' copies are in-page functions), 10-2 (`SLICE_BUDGET_MS` in `playLoop.ts`), 10-5 (`slack()` in `probeRules.ts`, an in-page function like `batch()`), 11-3 (`OWNER_WINDOW` in `screens.ts`, `DARK_LOOKS` from it and `PHONE`), 11-4 (the reveal's floor read from `--sk-reveal-floor`, in `sweepResult.ts`). 01-26 is done in chain 4 (owner decision of 2026-12-26, K266, a visible change: the dock bar's unread badge text is the kit's `--sk-color-on-season`, `#14171c`, not `#0a1233`; the exception in `tests/css-literals.test.ts` is gone). Closed on `release/v0.68.0` (owner order of 2026-12-27, K268): 01-29 with 12-4 (the result first part large-text rule has no px minimum: `css/frames.css` asks 16 rem, and 50 rem where the root font is over 16 px, the mark `data-sk-large-text` of `src/viewMarks.ts`; `tests/result-shape-css.test.ts` has the cascade order and no copied number; `showcase/large.spec.ts` and `resultBox.spec.ts` judge the 200 % behaviour). Done when: the release is merged.
- **269. Kit audit of 2026-12-26, theme patch on patch: two rebuilt, two left** (`docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). Chain 4 (the planner decided): 05-12 was rebuilt in `showcase/csp.ts` so that no picture asks Playwright for a style sheet; that was wrong (found by the nightly Browsers run of 2026-12-27: 45 WebKit specs refused): in WebKit Playwright writes a style sheet for every picture whatever it asks (`shouldToggleStyleSheetToSyncAnimations`), so the harness again leaves out, while a picture is taken, only the policy refusal of a style sheet or a style (every other message still counts), and a round trip to the page, not the 50 ms sleep, ends that window. 10-7 rebuilt in `src/testing/probeText.ts`: `offScaleText` judges in one read with no pause in it (connected, the parent's sizes and the text's size as they were read), so the `isConnected` guard of `fits` and the per-text `same()` re-check are gone; the two 24-pause tests of `probeText.test.ts` pass unchanged, and a page that does not change during the pause gives the findings it gave. Left, final status as of chain 3 (they need the kit planner's word, the files being another branch's): 01-24 (the dock sheet's room is written four times in `css/dock-sheet.css`: one `--sk-sheet-room`; `css/dock.css` and `src/sheetLeast.ts` are changed by another branch) and 07-1 (`src/fitPage.ts`: three write paths for the page's fit; keep the CSSOM write into the kit's own rule, drop the constructed sheet, the `BARS` selector and the `<html>` fallback; `src/fitPage.test.ts` is changed by another branch). Done when: 01-24 and 07-1 are rebuilt after the branches that change their files merge.
- **270. Kit audit of 2026-12-26, theme special cases: what is left** (`docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). Final status as of chain 3: fixed: 01-27 (`css/call.css`, `css/frames-base.css` say the rule, not the game), 04-13 (`website-route.test.sh` and `pull-backups.Tests.ps1` use `demo`, `X-Demo-Proxy-Secret`), 04-14 in part (the showcase's `data-sk-game` and chat room values are `demo`, the comment names what the header proves; the screen id `cases-header` and `CasesRoleHeader` stay, because `showcase/main.tsx` is changed by two other branches), 06-20 (`Demo` and `DemoLong` in the sweep screens, `PARTED_SCREENS` and the workflow's `EXPECTED` together), 06-21 (`standin.spec.ts` uses `demo` and `X-Test-Secret`), 07-16 (`casesRequests.test.tsx` is gone: its three tests are in `dockRequests.test.tsx` and `barControls.test.tsx`; `docs/HANDBOOK.md` line 619 still names the deleted file as the proof of the loopback frame rule, and HANDBOOK is changed by `feat/security-small`: name `dockRequests.test.tsx` there after it merges), 10-8 (the game names in the comments of `probeCover`, `probeFixed`, `probeEllipsis`, `probeRules`, `probeText` and their tests; those in `probe.ts` and `playCompare.test.ts` are in files of `proto/simple-fit`). Needs the kit planner's word: 01-8 (`.claude/settings.json` holds the machine paths of the other projects; the night does not change it). Left, the mode itself is a game's: 09-15 (`steps` mode `each` is Mini Games' rule and `all` Bingo's: the comment is neutral now, but folding the two into one behaviour changes the exported option, a game must change first). Done when: the planner has answered and the games have changed.
- **268. Kit audit of 2026-12-26, theme dead: what is left** (`docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). Final status of the ids chain 2 did not close: 09-14 fixed in the form the finding allows (`MARKER`, `withRoot`, `QUIET_MS` and `kitVersionOf` stay exported as named test seams, each with the reason in a comment; a test that goes through the public functions would need a game config and a real clone for what it checks alone). 01-3 (the re-export of `scan` in `command-guard.mjs`) and 01-5 (`words` of `shell-scan.mjs`) stay, because tests import and read them; 01-4 is done: `READ_ONLY` in `readOnly.mjs` is no longer exported (the owner's rule: remove every export nothing imports, keep those a test imports; the template copy follows); 05-1 is done in chain 4 (the planner decided): the three games' columns and their copied CSS (`looks.css`, `looks-minigames.css`) are gone, and the page keeps the kit's column alone (`showcase/components/main.tsx`, `page.css`) with the spec's three checks (44 px controls, axe, no sideways scroll) in `showcase/components.spec.ts`, so no guard is lost; the `showcase` job of the pull request proves the spec. Done when: the rest of this item is closed.
- **267. Kit audit of 2026-12-26, theme copies: what is left** (`docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). Final status of every id of the theme that chain 2 did not close, as of chain 3: fixed: 01-23 (bar.css text size once; the header-account.css copy at line 65 is a different rule), 03-2, 03-15, 04-2, 04-12, 05-4 (figureRandom and the fit-guarantee spec), 05-5, 05-7 (see below), 05-15, 05-16, 06-13, 06-14, 06-16, 07-3, 07-4, 07-5 (`CallBox`, `useSlotForm`; the frame itself is `CallViewFrame`), 07-7 (`figureAspect`), 08-3 (`useWatchedBox`; `usePinFit` now skips an answer equal to the last), 08-4, 08-9, 08-11, 09-12, 10-6 (`tokenNames`), 10-9, 11-6, 12-2; no longer true: 01-18 (`tests/sweep-template.test.ts` keeps the workflow's list equal to the spec's), 01-21 (a test holds the two dark blocks alike, and one rule would break `readTokens`); closed in chain 4 on the planner's decisions: 08-1, 08-2, 08-12 (`src/server/keyMap.ts` is the one bounded key map of the limiter and the brake: cap, idle forgetting every 1000 events, scans at most once a tenth of the window; a bad `maxKeys` says the key cap is wrong; the tests that spied on private methods read the behaviour), 10-3 (`PLAY_NIGHT` takes its 1024, 1920 and 320 windows from `SWEEP_SIZES`, `PLAY_DAY` has `PHONE`), 10-4 (`rowMark` and `plainName` in `probeBase.ts`; `playPlace` makes its pattern from `rowMark`, `probeRules` takes `plainName`), 11-5 (`rowsMeasure` in `sweepResult.ts` chooses the first rows once, the 3 is `FIRST_ROWS`), 08-13 (`edges.test.ts` and `feedEdges.test.ts` are gone: their 46 tests and 142 assertions are in the test files of the modules they test, the same tests with the same assertions: `steps`, `returnPath`, `trust`, `identityName` (new), `totp`, `recoveryCodes`, `rateRule`, `failureBrake`, `openRounds`, `seasonFeed` and `seasonFeedLimits`); closed on `release/v0.68.0` (owner's order of 2026-12-27): 01-22 (`--sk-floor-text` and `--sk-floor-badge` are defined once in `css/tokens.css`, which keeps K41; `css/fit.css` sets only the floors it adds, `ball.css` and `plain.css` lost their inline 14 px; `tests/fit-floors.test.ts` reads the one source); 02-14 (the repeated paragraph is in `docs/DELIVERY.md` and its archive, not in the CHANGELOG: built on `night/kit-docs`, BACKLOG 274, with the archive's reorder, so the two do not conflict); left, file in another branch: 05-4 (`src/fitSettle.test.ts` keeps its own copy of the random generator), 05-7 (`showcase/fitInner.spec.ts`), 07-2 (the inline `parseFloat(...) || 0` are in `fitMeasure`, `fitParts`, `foldHeadings`, `ownPin`, `scrollMore`, `DockedScreen`, `viewMarks`, `probeSign`, `probeWhole`, all changed by `proto/simple-fit`; `sweepResult`'s is in-page), 09-2 (`feat/security-small`), 10-1 (`probe.ts`), 11-1 (`sweepMotion.ts`). Done when: the ids left in another branch's files are rebuilt or struck.
- **266. Kit audit of 2026-12-26, theme mechanisms: what is left** (`docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). Closed: 07-6 (owner decision of 2026-12-26, K265: the chat frame takes the theme once and then as a message, as the call frames do; `src/react/useViewTheme.ts` is shared, `src/react/chatKept.test.tsx` shows the frame is not reloaded and is told the new theme), 01-16 (`scan-test.yml` deleted; `ci.yml`'s `changes` call passes an `image` pattern that also matches `scan.yml` and `.github/test-image/`), 01-19 (the setup action has a `cache` input; browsers, knip, mutation, play and sweep use it; the two jobs of `static.yml` install nothing and stay), 01-25 (one visually-hidden rule in `css/shell.css`), 03-3 (`sk_admin_remove_game` calls `sk_admin_prune`), 03-5 (planner's decision: `admin restore` asks once, through `sk_admin_confirm`), 04-9 (`contrast.mjs` reads the backgrounds through `backgroundsOf`), 05-6, 05-8, 05-9 (`report` in `showcase/screens.ts`), 06-15 (`scrollerOf` in `showcase/screens.ts`), 06-27 (the chat link's readers as a table, as the call link's), 08-10 (`cutUnits`), 09-4 (`compareCli` reads the options of `compareCommand`). Not run on this PC: the shell tests (Docker, root) and the showcase specs; the CI jobs `ops` and `showcase` are their check. Done when: the pull request is merged.
- **275. Kit audit of 2026-12-26, theme security: what is left** (findings 01-1, 01-2, 01-7, 07-17 of the audit; 01-14 is done, `docs/audit/SIMPLER-2026-12-26.md` on `audit/simpler-2026-12-26`). (a) Done in the settings task of 2026-12-27 (K273, branch `chore/cc-settings`): the guard no longer lets `env -i git push --force`, `sudo -u x git push -f` and `nice -n 5 git worktree add` pass (01-1) and blocks a command nested more than three deep as unreadable (01-2); `gh release delete` is denied, merging stays allowed, and `node *` and `pnpm *` stay allowed, so the deny list stops mistakes, not a determined command (01-7). (b) Done in chain 4 (the kit planner decided): `release-image.yml` names `BINFMT_IMAGE` (`qemu-v10.2.3`) and `BUILDKIT_IMAGE` (`v0.35.2`) with tag and digest in the job's `env`, the form Renovate's `*_IMAGE` manager reads; `tests/workflows.test.ts` pins the form and the use, `tests/renovate.test.ts` accepts binfmt's `qemu-` tag prefix (01-14; the workflow itself runs only on a tag, so the first release shows it builds). (c) The same-origin frames hold `allow-scripts` with `allow-same-origin` (07-17, K17): the comment at `SANDBOX` now says the list is no wall; the HANDBOOK line is in another branch's file. Done when: the HANDBOOK says (c).

## Part two — closed

- **277. The fit's proof failed five specs since the prototype** (nightly Sweep of 2026-12-27, run on e2b51b3; reproduced on `release/v0.68.0`). Closed on `release/v0.68.0` (v0.68.0): `showcase/fitGuaranteeGrid.spec.ts` `&squeeze` (1280x460, 1024x600) proved the natural height of a part a grid squeezes, which K259 removed (measured: the head rows are 1 px high and the screen still says "fit"); the specs and the `&squeeze` test screen are removed, with a sentence in K259. `&short` (1280x720, 1024x600, 1278x629) now proves the guarantee itself with today's mechanism: the page fits, the box shows every part whole, no text is under the floor, nothing is cut off or over another part. The sixth failing spec, a stale class assertion in `fitGuarantee.spec.ts`, was fixed first.
- **180. A wheel over a scroll box's bottom border scrolled nothing at display scale 1.5 and 2** (found while building v0.66.8, K204). Chromium gives that wheel to the page with the box as target and does not scroll the box (a page of nothing else: at 1 and 1.25 it scrolls, at 1.5 and 2 it does not), so the "More below" strip and a whole-rows cut band were dead for the wheel in the owner's windows (the kit's own showcase at scale 1 never showed it). Closed by v0.66.8: `src/scrollStrip.ts` (`carryStripWheel`, hooked in `watchMore`) moves the box by the distance the browser would have given the wheel; `showcase/wholeRowsScroll.spec.ts` at 1.5 and 2. Not handled: a touch that starts on the strip. Whether this one kit write at a wheel agrees with "the kit writes no scroll at a user scroll" is noted for the owner in K204.
- **181. A list moved after the user had scrolled it** (Bingo, kit v0.66.6: a list swinging for 2.1 s, a lobby that stopped at 2154 of 2705, a phone page that stopped at 700 of 790, rows hidden for 1 to 2 frames). Closed by v0.66.8 (K204): the end-of-scroll pass (`watchRest`) and the fold's scroll-position strip are gone, the plan runs at layout only, a cut is never larger than half the view (`src/wholeRows.ts`, `src/wholeRowsWatch.ts`, `src/wholeRowsPlan.ts`, `src/foldHeadings.ts`; `showcase/wholeRowsScroll.spec.ts`).
- **182. A touch that starts on the strip moved nothing** (Bingo, kit v0.66.8). Chromium at display scale 1.5 and 2 gives a touch on a box's border to nobody, as it does the wheel: measured in the kit's showcase at 390 x 844 at 2 with real touch events, a swipe of 150 px on the rows moved the box 135 px (the browser's touch slop of 15 px is lost first) and the same swipe on the strip moved it 0. Closed by v0.66.9 (K205): `src/scrollStrip.ts` (`carryStripTouch`, hooked with the wheel in `watchMore` through `carryStrip`) follows a vertical swipe that starts on the strip exactly with the finger from the same slop on, so the box ends where a swipe on the rows ends, writes nothing after the touch ends (no momentum, no later move) and leaves a sideways swipe to the browser; `showcase/stripTouch.spec.ts`. The held matches DNSA9S and NXYP5J are Bingo's to open on v0.66.8 (owner answer of 2026-12-21), not the kit's.
- **183. Is a wheel step over the strip as far as one over the rows?** (asked in the v0.66.9 order, `distance` in `src/scrollStrip.ts` multiplies a pixel `deltaY` by the display scale). Measured in Chromium on the showcase's `#above` box at 1280 x 630 and 1279 x 663 at 1.5 and at 390 x 844 at 2: steps of 100, 53, 120 and 240 asked, one and three of each, over the rows and over the strip: 100 and 100, 300 and 300, 53 and 53, 159 and 159, 120 and 120, 360 and 360, 240 and 240, equal in every case (the event's `deltaY` is 66.67, 35.33, 80 and 160 at 1.5, and 50, 26.5, 60 and 120 at 2, the asked distance divided by the scale; both stop at the end of the range). Nothing changed.
- **184. A whole-rows cut that was bigger than the row it hides** (Mini Games, kit v0.66.8, `seasonal-target-round` at 390 x 844 after the first guess, game commit c70a89df: `[data-testid="round-view"]` had `--sk-scroll-cut` 57.33 px, 79 px with the strip, and the ranking card was under the band). Measured in the game with the planner traced: the box is 677 px (view 655.8 px), `scrollTop` 0; the last whole row (the input) ends at 598.6, the next row (the ranking card's own row) spans 639.4 to 681.3, 41.9 px high, 40.8 px further down; `footCut` (`src/wholeRowsPlan.ts`, v0.66.8) took the band `limit - end` = 57.2 px as a cut because only "more than half the view" was refused. Closed by v0.66.9 (K205): one limit in `footCut`, the band is smaller than the row it hides (`hiddenAfter`: from the first row under the cut to the end of the first that is no heading) and no more than half the view; the v0.66.8 half-view rule is part of it, not a second one. The same band showed in Cases (result screens at 1280 x 630 and 1279 x 663: 50 to 70 px under the winners card; admin at 1279 x 663; the phone start screens) and in Mini Games' guess-the-number round (about 90 px): the games' final check says which of them changed. `src/wholeRowsPlan.test.ts`, `showcase/wholeRowsBand.spec.ts` (`&column=round`).
- **185. The nightly after v0.66.8** (browsers run 50914973833 on master, v0.66.8): (a) `wholeRowsScroll.spec.ts` "one wheel step over the strip …" failed in Firefox and WebKit at 1.5 and 2: the strip moved the box 150 px for a step of 100 (the box scrolled the border itself, and the kit's carry added 100 x 1.5); Closed by v0.66.9: the carry is for Chromium only (`src/scrollStrip.ts`, `carryStrip`, `userAgentData`), checked in Firefox and WebKit on the runner's image (`mcr.microsoft.com/playwright:v1.66.0-noble`, 2 CPUs). (b) `wholeRows.spec.ts` "a small panel …" failed in Firefox ("room 106: 6"), 5 of 5 on the runner's image and 0 of 3 on Windows: the viewer's own row (a cell with `top: 22px; bottom: 0`) stands stuck at the foot, 62 to 84 in a view of 84 px, and covers the row under it, whose last 6 px lie past the foot; the test only knew an own row stuck under the head. Closed by v0.66.9: the test's model (`showcase/wholeRows.spec.ts`, `partly`); the kit's planner gives the same cut with or without the change. (c) `wholeFirst.spec.ts` in Firefox: see OPEN 177.
- **187. The heading fold left a blank band above "More below"** (found in Cases' final check of v0.66.9, `fix/sc-n67` d7a8987): inline `border-bottom-width` written by `src/foldHeadings.ts` `fit`: organiser result 80.5 px at 1279 x 663 and 47.5 px at 1280 x 630 (under the winners card), admin settings 56.8 px at 1279 x 663, the phone's start screen 120.4 px at 390 x 844; no `--sk-scroll-cut`, nothing of the game's at the foot. Cause: `foldCut` raised the strip to the top of the part under the foot with its own limit (half the view, a sixth where the heading was whole), a second rule beside the whole-rows cut's. Closed by v0.66.10 (K206, owner decision of 2026-12-22): the heading stays where it stands, its first row partly under the strip, wherever the foot shows it whole; only a heading the foot itself cuts moves below the fold with its row, within `bandFits` (`src/wholeRowsPlan.ts`, the whole-rows cut's limit, shared); the sixth rule is removed. The first reading of the decision (a part moves where the band is smaller than its first row) was measured and left Cases' bands (rows of 90 px, bands of 20 to 53 px) and gave Mini Games' waiting screens at 390 x 844 a band of 131 px, so it was not kept. `src/foldHeadings.test.ts`, `src/wholeRowsPlan.test.ts`, `showcase/foldHeadings.spec.ts`.
- **188. Mind Games' round log stood out of its panel** (Mini Games pre-test, host and player out, 1280 x 630 and 1279 x 663 at 1.5, after "Joining this round has closed", about 113 s into the round; `fix/kit-0665` 7ad0091e). The log box (`div.sk-scroll-box.round-log-box`) had its kit least height as inline `min-height` (99 px) in a wrapper (`.round-log-fit`, `min-height: 0`) that the game's panel (`section.sk-panel.round-main`, `overflow: hidden`, 109 px high) left only 23 px: 73 px stood out of the panel and were clipped, the first row half cut, no "More below". Measured identical on v0.66.8, so not v0.66.9's whole-rows rule. The first fix (the fit's reading counting a list's least height past a panel) was measured not to reach it: the column is outside the fitted root (BACKLOG 191). Closed by v0.66.11 (K207): `src/leastRows.ts` `capToSlot` writes the part's `min-height` as the room the panel gives it where a panel above cuts for good (`clippedBy(…, forGood)`, `src/fitClip.ts`); the attributes keep the full least. At the host window the box is 26 px, whole, with its strip. `src/leastRows.test.ts`.
- **189. Guess the Number's "just in" box changed height with its sign** (Mini Games pre-test, 390 x 844, host and player out, play 0:54: 80 px with the sign as it is, 78 px flipped). A box cut to whole rows with a strip (max-height 80.27 px, strip 22 px) whose four rows (78 px) fit the room the released cut would give: the strip's 22 px border made the box scroll, the box scrolling kept the strip: two states, the wrong one lasted a frame or more. Closed by v0.66.11 (K207): the whole-rows pass judges the strip again after it releases the cut (`rejudge`, `src/scrollMore.ts`; `src/wholeRows.ts`), strip and cut are one decision. Measured: the played match gave one finding at 63 s ("only while moving") against two or three on v0.66.10; a transient while rows arrive is not excluded, and the probe reads it as a finding when it is seen.
- **192. Bingo's result_player left row #10 half over the pinned own row** (Bingo `fix/owner-answers-2026-12-15` deb19be, 1280 x 630 at 1.5, found in their pre-test round; the kit's own check at a49c22d saw it too and had it as one line of a table: measured identical on v0.66.10, so v0.66.9's one band limit, not a later change). Nine rows end at 198, the heading "Out of the match" and 14.1 px of #10 stand above the pin: a band of 36.1 px, bigger than the 22 px row it hides, so v0.66.9's limit left the box uncut and the row cut through its text. v0.66.8 cut it (band 35 px, box 270 px). Closed by v0.66.11 (K207): above a pinned row the band is cut within the half of the view (`footCut`, `src/wholeRowsPlan.ts`); a half row under the strip stays allowed. `src/wholeRowsPlan.test.ts`.
- **193. The kit stretched rows to fill the room** (Bingo's lobby at 1280 x 630: "My matches" rows of 24 px with an inline `min-height` of 67.3 px; the same on v0.66.8). Closed by v0.66.11 (K207): `spread` in `src/wholeRowsRoom.ts` removed, with what only it used (`Look.sticky`); a row keeps its own height and the room stays below the rows. `src/wholeRowsRoom.test.ts`, `showcase/wholeRowsRoom.spec.ts`.
- **194. A box changed its height by 22 px with the "More below" strip** (Bingo's standings at 390 x 844, spectator 80 s and player 325 s of a played match: 1123 against 1101 px and 1097 against 1075 px; reproduced and measured on v0.66.10: the box is `height: auto`, no maximum; each draw makes a sliding row stand 1 to 18 px past the box for 0.4 to 0.5 s, `data-sk-scrolls` goes true, the border adds 22 px, then false). Closed by v0.66.11 (K207): `limited(box)` (`src/scrollLimit.ts`), a box whose height follows its content is no scroll box. `src/scrollLimit.test.ts`, `showcase/stripHold.spec.ts`.
- **196. A screen over at its floor was cut flat at a game's scroller** (one entry with 176 and 179, see 179; Mini Games' seasonal-target-result at 1280 x 630 at 1.5, `fix/kit-0665` 7ad0091e, when the standings' tie order gives the floor 0.60; owner order of 2026-12-22). The fit marked the screen `scroll` and made its box a scroll box (`markFit`, `src/fitScroll.ts:71`), but the overflow is not the box's: the game's own `div.round-result` (`overflow: auto`, grid) lies between the parts and the box and takes it (client 395, scroll 413: the "Match standings" panel ends at 485 against the scroller's edge 467.4, 17.6 px), while the box itself has client 397 and scroll 397, so it had nothing to scroll and no sign, and the panel stood cut flat with nothing to say the rest was below. Measured in `clippedBy` (`src/fitClip.ts:28`): the same px the fit counts as over; no code looked at what the scroller needed. Closed by v0.66.11 (K207): `markInner` (`src/fitInner.ts`) gives every scroller inside the box that has content past its edge the kit's strip and sign, while the screen is over at its floor; at 0.60 the strip box is 373 px, scrolls 40 px and ends with every panel's bottom edge whole above the strip (panel bottom 444.95 against the inner edge 445.4), the sign gone at the end; at 1279 x 663 the screen is 0.74 and fits. Seen in four runs of the floor state at 1280 x 630 (the state comes and goes with the standings' tie order, as in K207). `src/fitInner.test.ts`, `showcase/fitInner.spec.ts`. The game's part (its right column is 42 px too tall at the floor) is Mini Games'.
- **176. Seasonal Target's result at 0.6 in Mini Games' trial** (Mini Games master fa2bdd7d, 2026-12-18). Closed by v0.66.7 (K203): the path dependence Mini Games sent was fixed in the kit; their result stands at the floor on every path, its right column 42 px over the room, which is the game's layout. Not reproduced at 1.04 and 1.06 on v0.66.4 in a scratch clone. The whole account is BACKLOG 179.
- **186. A sticky part with `top` and `bottom` both is read as a top pin only** (found while tracing BACKLOG 185b, `src/wholeRows.ts` `pinOf`: `top` wins when both are set, so a cell stuck at the foot is measured as an ordinary row that lies across every cut line, `pinBottom` 0, and no whole row end is found). Changing it to read both edges gave the same cut in that fixture (the row stuck at the foot leaves no whole row above it either way), so nothing visible is known to depend on it and it is not changed: done when a screen is found where it shows, or Mini Games says its own row (`top` and `bottom` both, K172) is cut wrongly at the foot. Closed by v0.67.0 (K213): the whole-rows cut and `pinOf` are gone with it; a sticky part is no row for the least rows (`src/leastRows.ts`), whichever edge it sticks to.
- **195. A card is one row to the whole-rows plan, so a tall card can be cut through a line** (Bingo's lobby at 1280 x 630 at 1.5, `fix/owner-answers-2026-12-15` deb19be, found by the kit's own check of v0.66.11): with the rows no longer stretched (193) the first match card (171.6 px: title, buttons, chips, "Registration open until the host starts the match") stands 149 px in sight above "More below", its last line cut flat by the box's foot, no cut value. The plan sees the card as one row (a `li` is searched only for nested `li, tr, [role=row], [data-sk-row]`); the cut that would end at the last whole row (173 px of band) is bigger than the card (171.6 px) and half the view (147.5 px), so `bandFits` refuses it, by the rule of K206 (a band as high as the row under it is blank room, not a cut row). On v0.66.8 and v0.66.10 the stretched rows pushed the cards past the foot, so no card line was in sight. Owner answer of 2026-12-22: Bingo marks a card's lines `data-sk-row` (so the plan cuts between a card's lines and the band is a line high); the kit's `bandFits` stays. Closed by v0.67.0 (K213): the kit no longer cuts a list to whole rows, so a card is never cut by a plan; below the least rows a half card under "More below" is allowed. Bingo's `data-sk-row` on a card's lines stays right for the least rows.
- **190. A part that gives way first** (owner decision of 2026-12-22; Mini Games' Mind Games winners' board hidden in the desktop view as an interim). Closed by v0.66.11 (K207): `data-sk-gives-way`, `src/fitGiveWay.ts`, used by `src/fitSettle.ts`; `css/fit.css` `[data-sk-gave-way]`. Shown in a scratch clone of Mini Games on `mind-games-result` and `mind-games-next-round`: the board stands at 1920 x 1200 at 1.5 (scale 1.5) and is dropped at 1280 x 630 and 1279 x 663 with Mini Games' scales unchanged (0.77/0.86 and 0.88/1.01). `src/fitGiveWay.test.ts`, `showcase/giveWay.spec.ts`.
- **178. The pin's shadow replaced a game's own.** Closed by v0.66.6 (K202): the game sets `--sk-own-pin-shadow` on its row and the kit puts it in front of its edge cover (`css/scroll-box.css`, `showcase/ownPin.spec.ts`); Bingo sets it for its accent bar.
- **175. A box as high as its content stood at the floor.** Closed by v0.66.3 (K198): `heightFollowsContent` (`src/fitParts.ts`) finds such a box and its height is no limit (`src/fitMeasure.ts`, `free`); Cases' phone stage stands at 1 where it stood at 0.6.

- **157. A pinned-row slot in the scroll box.** Closed by v0.65.0 (K193): `data-sk-own` and `data-sk-own-pin` (`src/ownPin.ts`, `showcase/ownPin.spec.ts`).
- **149. The frames' container steps have px minima.** Closed by owner decision of 2026-12-17 (K195), no change: `(min-width: 340px)` and `(min-width: 801px)` in `css/frames.css` count the container's px and stay. At a 32 px root and 720 to 1280 px wide nothing overflows. Replaced by the owner's order of 2026-12-27 (K268): the two minimums are gone, the mark `data-sk-large-text` says "not at 100 %".

- **150. A fit on the page itself is not shown in a browser.** Closed by v0.65.0: `showcase/pageFit.spec.ts` showed that it did not work (no sign: the page counted as cut, and its scroll was not heard); `src/scrollMore.ts` and `css/scroll-box.css` draw it at the window's foot.
- **151. A kit anchor for a sheet's height below the bar.** Closed by v0.65.0: the game bar publishes `--sk-bar-bottom` on `<html>` (`src/barFit.ts`; `showcase/barFit.spec.ts`).
- **152. A one-row game bar at 1024 px beside a side panel.** Closed by v0.65.0: a bar whose parts wrap drops its buttons' words where that makes one row (`src/barFit.ts`, `css/bar.css`; `showcase/barFit.spec.ts`).
- **163. A result's "more" part leaves little room at a 32 px root on a 320 px window.** Closed by v0.65.0: a narrow result's "more" part keeps at most 8 px of side padding (`css/frames.css`; `showcase/resultNarrow.spec.ts`).

- **160. A docked main box that is over by a few px takes its 22 px strip and scrolls more** (Bingo `fix/kit-0.57.1` 4399db7, kit v0.60.5, 2026-12-12). Closed by the owner's decision of 2026-12-15 (K183): "More below" also shows when only a panel's rounded bottom edge is below the visible area, as v0.64.0 does. v0.64.0 also removed one cause: a result in a game's padded wrapper was that much over its box (`src/react/useResultBox.ts`, showcase/dockSign.spec.ts).
- **172. A name after a long sentence in the result headline can be hidden.** Closed in v0.64.0: the headline is no longer held to two lines, it shows whole and the screen is fitted around it (`css/frames.css`; `showcase/names.spec.ts`, a 30-character name after a long sentence).
- **161. The fit was stale after a window resize.** Closed in v0.64.0: reproduced with content a game renders a task after the resize (the fit ran before it, and smaller content in a box of the same size asks for nothing); a fit for a resize now looks once more 300 ms later (`src/fitFollow.ts`, `showcase/fitResize.spec.ts`).
- **162. `.sk-result` broke game names mid-word** (Cases, kit v0.60.5). Closed by v0.64.0: the result wraps
  at spaces (`break-word`), and only a result where a word is longer than its line breaks anywhere
  (`src/react/useLongWords.ts`, K177; `showcase/resultNames.spec.ts`).
- **174. What the played match reports and what it misses** (Bingo planner, 2026-12-14). Closed by
  v0.64.0, piece 1: (a) findings taken while something moves are a class of their own, with pictures
  (`src/testing/playCompare.ts`, K181); (b) the comparison keys a list's finding by its row's place
  (`src/testing/playPlace.ts`, `probeBase.ts` `nameOf`); (c) three new checks, a part over text or a
  control, a panel with nothing in it, a row shown twice (`src/testing/probeCover.ts`); the build badge
  marks a dirty working tree (`src/vite.ts`). Its point about the fit not running again when content
  grows is piece 3 of v0.64.0.
- **159. The fit missed a standings column past the fitted root's right edge** (Bingo, standalone). Closed by
  v0.63.0. Cause, measured in Bingo's played match with `self` off: the root (1201 px) is narrower than the box,
  the arena's last column hung 38 to 46 px past it, its marked part `fit-gauge` with it, and `measure` had the
  box's width as the room. Where a marked part, or the content of an unmarked one, reaches past such a root, the
  root's width is the room (`src/fitMeasure.ts` `pastRoot`): the column then stands 0 to 1 px past it at rest.
- **165. Kit parts that shrank without a stop point** (K171). Closed by v0.63.0: a box that scrolls
  (`css/scroll-box.css`), the glossy ball (`css/ball.css`), the open chat of a tall phone and the closed chat
  bar's newest line (`css/dock.css`) each have a least size, held by `showcase/stopPoints.spec.ts` and listed
  in HANDBOOK "Where a part stops shrinking or growing". The box's floor was set by `src/scrollFloor.ts`, only
  where the box has no `min-height` of its own: the first form, one CSS rule, would have replaced a game's larger
  floor (Mini Games' ranking) and could switch on and off over content shorter than a row.
- **154. Loop notices from the fit's chain.** Closed by v0.63.0. Cause, seen in Mini Games' played match: the
  scroll box's tab stop (`src/react/useScrollTabStop.ts`) added a scrolling ancestor to its size observer inside
  that observer's delivery; it does so in the next frame. 3 to 4 notices a match before, 0 after.
- **155. A screen painted over its box** (Mini Games, Bomb round, 1920 x 950). Closed by v0.63.0. Cause: a part
  appearing beside the stage shrank it, and the fit waited for the next frame, so the over screen (5 px, at the
  old scale) stayed painted while the fitting ran (0.2 to 1.2 s on a loaded machine). `watchFit` now also fits at
  once after a change of the page's content that gave the box a new size (`src/fitFollow.ts` `mutated`). No over
  state in the replayed matches; the same scales.
- **170. A part with a set height at the box's edge dropped out of the measure** (Mini Games' `.room-result-floor`). In a browser without `computedStyleMap` (Firefox) such a part is measured as before.
  Closed by v0.63.0: an empty part keeps its own height in the natural measure (`src/fitMeasure.ts` `ownHeight`).
  Mini Games' result at 1279 x 663 @ 1.5 settles 0.88 to 0.87 and 0.96 to 0.95, without the scrollbar.
- **164. The probe counted an open header menu as content under the sign** (Bingo, 32 px root). Closed by v0.63.0:
  `signOverlaps` (`src/testing/probeSign.ts`) counts only a descendant of the scrolling box, with a unit test of
  an open menu over a strip and a row under it. The same release stops it scrolling the box.
- **167. A probe pass stalled the match it measured** (K172, K174; Bingo median 722 ms, worst 2643 ms).
  Closed by v0.62.1: the text-size rule measures a size once for all boxes that resolve it alike instead of
  once per element, two rules ask for the geometry before the costly style walk (same findings), and a played
  match runs the checks in slices with the page free between them. On Bingo under a loaded machine the longest
  slice is 50 ms in the median (released 772 ms), 99 ms at the 90th percentile (DELIVERY "v0.62.1").
- **169. False findings drown the real ones in a played match** (K174; Bingo 444 findings, 255 `textSizes`).
  Closed by v0.62.1 with no change to the rule: the numbers came from the kit's own proof script of v0.62.0,
  which did not pass the game's `declared`. With Bingo's own play script the released v0.62.0 reports 0
  `textSizes`. A test now fails if a declared or a kit size is reported, and HANDBOOK says what a script
  must declare.
- **156. Whole rows in scrolling list boxes** (option E of `docs/notes/strip-room.md`; first "not now", then built for every game, owner decision of 2026-12-12). Closed by v0.62.0 (K173): `useWholeRows` and `ScrollBox wholeRows` show whole rows only above the strip. The floor mode sketched there (`floor: n`, a root property for the strip) was not built: a game's floor reads `--sk-scroll-fade-height` (v0.60.6), and no game asked for more.
- **153. "More below" let rows pass under its line** (v0.60.3 limit; defect, owner decision of 2026-12-11). Closed by v0.60.4 (K170): the sign's strip is the scrolling box's own bottom border and the words are out of flow, so no row lies under them and the box's height does not depend on the sign.
- **Delivery proof** (2026-11-20). A git dependency on a tag works with committed `dist/` and no
  install script, in a Vite build, a Vitest test and a typecheck. Closed by v0.0.1 (`07a8484`) and
  [DELIVERY.md](DELIVERY.md).
- **Project standards** (2026-11-20, DECISIONS K2). Repository files, living docs, supply-chain
  rules, security and quality CI, and the pre-commit hook. Closed by the bootstrap commits on
  `master` (`3c9ccf0`, `b1fb48c`) and PR #1 (osv-scanner's first finding fixed).
- **1. Design basics** (2026-11-20, DECISIONS K3, K7). The 49 shared tokens, the season colours
  from the website, the shared motion with `sk-`, and the theme logic with its early script and
  Vite plugin. Tests cover the tokens, the prefix, the season check, the contrast check and the
  theme behaviour; CI checks the season colours and the contrast. Closed by PR #2 and v0.1.0.
- **6. First security pass** (2026-11-20). gitleaks over all refs, osv-scanner, CodeQL, install
  behaviour, package contents and binary assets: no finding
  ([security-pass.md](security-pass.md)). Closed by PR #3, before v0.2.0.
- **7. Fonts** (2026-11-20, DECISIONS K8). The owner approved shipping Luxora Grotesk in the kit;
  it is not under the AGPL. `css/fonts.css` and the five woff2 files, byte-identical to the Mini
  Games, Bingo Royale and website copies, with the licence note in `fonts/README.md`. Closed by
  PR #3 and v0.2.0.
- **3. Call-view slot** (2026-11-20, DECISIONS K6). The website fixed the placement and the sizes
  (GAME-INTEGRATION §9, decided 2026-11-20). The kit reserves exactly those: `css/call.css`
  (`sk-call-slot`) and `callSlot`, hidden while no call is linked, plus the typed
  `seasonal-call` link. Framing the view itself is item 8. Closed by PR #6 and v0.3.0.
- **4. Server sign-in and 2FA** (2026-11-21, DECISIONS K5). One reviewed merge of Bingo's and
  Mini Games' website sign-in, identity, two-factor and TOTP code, plus what only one had:
  `@seasonal/kit/server`. Each game's visible behaviour is a per-game option: the steps rule,
  the recovery-code style, how `guest` and `invalid` are answered. Tested at 100 %. Three
  independent reviews ran; every confirmed finding is fixed, and the last was clean. A security
  pass is recorded (docs/security-pass.md). Closed by PR #13 and v0.8.0.
- **10. Mini Games' bar and fit needs** (2026-11-23). A `prefs` icon in `GameBar`'s
  `BarIconName` (O117), and `watchFit` / `useFitScale` fitting again once web fonts have loaded
  (T404). Closed by PR #31 and v0.12.0.
- **18. Header order: the theme toggle stays last** (Bingo's wish, 2026-11-23: its `header.css`
  re-orders back link, brand, navigation, toggle, account). Decided K43: the kit keeps the toggle
  last in the row, there is no configurable order, and Bingo aligns to the kit later. Closed as
  decided; nothing to build.
- **2a. The host side of the chat embed** (BACKLOG 2, 2026-11-24). Seasonal Bingo Royale
  `master` `3a00729` frames the website chat with the kit's `WebsiteChatFrame`
  (`apps/web/src/shell/ChatDock.tsx`, import at line 21, use at line 140), which links the frame
  with the kit's `connectChat`. Closed by that use; the sign-in helpers stay open in item 2.
- **9a. The chat frame's link as a React part** (BACKLOG 9, 2026-11-24). The same use of
  `WebsiteChatFrame` in Bingo's `master` (`3a00729`, `apps/web/src/shell/ChatDock.tsx`). The
  rest of item 9 stays open.
- **15. The header folds always below a given width** (Bingo's wish of 2026-11-23, K40).
  `AppHeader`'s `foldBelow`, on top of the measured fold, opt-in. Closed by v0.13.0.
- **16. A default for `--sk-floor-text` outside `fit.css`** (Bingo's wish, K41). A zero-
  specificity default of 14 px in `tokens.css`; `fit.css` still wins. Closed by v0.13.0.
- **8. The call view in the slot** (DECISIONS K6, K44). The website serves `/embed/call/<id>`
  (website `master` e11b3eb). The kit builds its address, frames it only with a call id
  (`allow="autoplay; fullscreen"`, nothing more) and follows it (`resize`, `ended`), and its
  message layer was checked against the website's own sender on 2026-11-24: nothing differed.
  Closed by v0.13.0. No game passes a call id yet.
- **11. The token names take the prefix** (the race's adoption plan, 2026-11-22). All 49 custom
  properties of `css/tokens.css` are `--sk-` prefixed, every use in the kit follows,
  tests/prefix.test.ts checks custom properties too (only `--fit`, which a game's element carries,
  is left), and the CHANGELOG has the old and new name of each. Closed by PR #37 and v0.14.0, which
  breaks every game (DECISIONS K45) and was released after the owner's review.
- **12. A middle part in `ResultFrame`** (Mini Games T417, 2026-11-23). `ResultFrame`'s optional
  `middle` slot: a card of its own between the first part and "more", fixed in the fitting, for
  Mini Games' "Closest to winning". Chosen from [concepts/result-frame.md](concepts/result-frame.md)
  (point 2). Closed by PR #39 and v0.15.0.
- **17. A one-column `ResultFrame`, or two cards only with a reveal** (Bingo's wish, 2026-11-23,
  K42). A null or missing `reveal` renders no reveal box and sets `data-sk-reveal="none"`, on
  which `css/frames.css` lays the first part out in one column
  ([concepts/result-frame.md](concepts/result-frame.md) point 1). Closed by PR #39 and v0.15.0.
- **13. The dock bar's padding and field** (Mini Games T416 (3), 2026-11-23). Measured, no kit
  change ([concepts/dock-bar.md](concepts/dock-bar.md)): the 4 px padding is 8 px of the row and
  at most 2 % of the window, and the kit's field was visible in every measurement. Mini Games
  measures again in the real game and reports back; a new item then. Closed by PR #39 and v0.15.0
  without a change.
- **20. A merged single-card `ResultFrame` option** (the concept's point 4, Bingo, 2026-11-24).
  Decided no, K47 (replaced by K93, 2026-11-26: the frame has a `dense` variant). Bingo drops its own `results.css`
  overrides at its next kit adoption. Nothing to build.
- **21. The start card fits again after web fonts load** (Mini Games T404 and T423, decided
  2026-11-24, K48). `StartCard`'s optional `fit` prop passes `FitOptions` (`afterFonts`) to
  `useFitScale`. Closed by PR #41 and v0.16.0.
- **19. The website keeps its own sign-in brake** (2026-11-24, K49). Decided: it does not move to
  `FailureBrake`; nothing to build. Closed as decided.
- **22. The open phone sheet is capped by the visible height** (Mini Games on Chrome Android, large
  system font, 2026-11-24, K50). `css/dock.css` caps its height by `--sk-visible-height` minus the
  dock, its margin and the gap; the head and the bar stay visible, the messages scroll inside.
  `showcase/sheet.spec.ts` measures it at 375 × 667 and 390 × 844 with a 200 % root font. A real
  keyboard is not emulated. Closed by PR #44 and v0.17.0.
- **23. The handbook follows v0.12.0 to v0.17.0** (2026-11-24, K51, K52, K53, K54). `docs/HANDBOOK.md` has
  the new kit parts, "How a Seasonal game looks", "Before production", the working-cheaply rules,
  HSTS and `FailureBrake`; every release now updates it. Closed by PR #46.
- **24. The result frame fits again after web fonts load** (Mini Games T423, decided 2026-11-24,
  K55). `ResultFrame`'s optional `fit` prop passes `FitOptions` (`afterFonts`) to `useFitScale`.
  Closed by PR #47 and v0.18.0.
- **25. Step badges in the header** (Seasonal Cases, decided 2026-11-24, K56). `HeaderAccount.steps`
  takes the member's steps in the kit's `Step` shape; the header draws them as small icons beside
  the name, in the chip and the folded menu, only for the website's own icon addresses. Closed by
  PR #49 and v0.19.0.
- **2b. The sign-in helpers, client side** (BACKLOG 2, 2026-11-25). Seasonal Mini Games `master`
  `1988346` uses `websiteSignInHref` (`apps/web/src/account/SignIn.tsx` line 17) and
  `signInAgainAfter` (`apps/admin/src/http.ts` line 24). Closed by that use.
- **9b. The dock's arrivals and `DockedScreen`** (BACKLOG 9, 2026-11-25). Mini Games `1988346` uses
  `useDockArrivals`, `useDockSight` and `useDockView` (`apps/web/src/chat/ChatRoom.tsx` line 26) and
  `DockedScreen` (`apps/web/src/match/DockedMatch.tsx` line 28). Closed by that use; `ChatDock`
  and the call slot stay in item 9.
- **26. The owner's word on the night audit's proposals** (2026-11-25, K58, K59). A-01, A-02, A-17 and
  A-29 are built: the font's copyright holder is in `fonts/README.md`, `BarAction` takes `controls`, the
  call frame has `referrerPolicy="strict-origin"`, `package.json` has `sideEffects`. A-03 is declined and
  A-05 stays as it is. Closed by v0.20.0.
- **27. Shared client parts and test tools** (2026-11-26, K66 to K70 and K73 to K76). The
  comparison's parts are built and released: v0.23.0 (PR #61), v0.24.0 (PR #63), v0.25.0 (PR #65)
  and v0.26.0 (PR #67). The shared call slot (draft PR #68) and the base components (draft PR #70)
  wait for review; what was only compared is item 29.
- **31. The header fold depended on history** (Seasonal Cases on v0.22.0, 2026-11-25, K79): folded
  after a fresh load at 1536 px, unfolded after a resize to it. Closed in v0.27.0
  (`src/react/useHeaderFold.ts`, `headerFold.test.tsx`, `showcase/cases.spec.ts`).
- **32. The backup units named a path in the pnpm store** (Seasonal Cases, 2026-11-25): it changes
  with every kit update. Closed in v0.27.0 (`ops/backup.sh`, `print_units`,
  `ops/test/backup-units.test.sh`).
- **33. The Menu button showed when `bar.css` came after `header.css`** (Seasonal Cases,
  2026-11-25). Closed in v0.27.0 (`css/header.css`, `showcase/layout.spec.ts`).
- **34. A docked screen's scrolling content had no keyboard access** (Seasonal Cases, result page,
  2026-11-25). Closed in v0.27.0 (`DockedScreen`, `dockless.test.tsx`, `showcase/layout.spec.ts`).
- **35. The plain-http session cookie ignored `basePath`** (Seasonal Cases, 2026-11-25). Closed in
  v0.27.0 (`src/server/sessionCookie.ts` and its test).
- **36. The operations doc did not say that `backup` needs Linux** (Seasonal Cases, 2026-11-25).
  Closed in v0.27.0 (OPERATIONS.md).
- **37. ADOPTION.md said Cases had no outward fetch** (2026-11-25). Closed in v0.27.0.
- **38. A game copied from Cases would run CI twice per push** (2026-11-25, K80). Closed in v0.27.0
  (HANDBOOK; the two games' own files are theirs to change).
- **39. ADOPTION.md said Mini Games' old backups stay readable** (Mini Games, 2026-11-25).
  Closed in v0.27.0.
- **40. The security headers had no `script-src-attr` and no upgrade of http requests** (Mini
  Games, 2026-11-25). Closed in v0.27.0 (`securityHeaderSet`, its test).
- **41. The game bar indented twice inside a page with a gutter** (Mini Games, 2026-11-25).
  Closed in v0.27.0 (`--sk-bar-gutter`, `showcase/layout.spec.ts`).
- **42. No way to call a configured local address through the guarded fetch** (Mini Games,
  2026-11-25). Closed in v0.27.0 (`localOrigins`, `guardedFetch.test.ts`).
- **43. `writeCheck` had no named cross-origin write** (Mini Games, 2026-11-25). Closed in
  v0.27.0 (`crossOrigin`, `writeCheck.test.ts`).
- **44. `frames` took origins only** (Mini Games, 2026-11-25). Closed in v0.27.0
  (`securityHeaderSet`, its test).
- **45. Whether a website-mode game may be framed elsewhere** (Mini Games, 2026-11-25). Decided
  no (K81); nothing to build.
- **46. A pooled socket could skip the guarded fetch’s address check** (security pass before
  v0.27.0). Closed in v0.27.0 (`agent: false`, `guardedFetch.test.ts`).
- **29. The socket client and the season icons** (compared 2026-11-26; decided 2026-11-25, K83).
  The season icons ship in the kit (`seasons/`, `SeasonIcon`, the daily comparison). The socket
  client is not built. Closed in v0.28.0.
- **30. The header's brand link was under 44 px** (found by the sweep, 2026-11-26; decided
  2026-11-25, K84). Closed in v0.28.0 (`css/header.css`, `showcase/testing.spec.ts`, which no
  longer accepts the finding).
- **47. The account chip showed "Signed in asOlga" above 1440 px** (Seasonal Cases, 2026-11-25).
  Closed in v0.28.0 (`AppHeader`, `showcase/steps.spec.ts`).
- **48. The docs let an installer copy `ops/backup.sh` alone** (Seasonal Cases, 2026-11-25): it
  loads `ops/lib/`. Closed in v0.28.0 (OPERATIONS.md, ADOPTION.md).
- **50. A restore refused a differing secret only after replacing the database** (Bingo Royale,
  2026-11-26). Closed in v0.33.0 (`ops/lib/backup-restore.sh`, `ops/test/backup.test.sh`, K91).
- **51. The failure brake read its rule once and let parallel guesses through** (Bingo Royale,
  2026-11-26). Closed in v0.33.0 (`failureBrake.ts` and its test, K92).
- **52. The result frame showed fewer places than Bingo's panel and clipped descenders** (Bingo
  Royale, 2026-11-26). Closed in v0.33.0 (`dense`, K93; the headline's line height;
  `showcase/looks.spec.ts`).
- **53. A full header folded for its badges, the folded toggle left the Menu's row and the chat
  bar's text did not grow** (Bingo Royale, 2026-11-26). Closed in v0.33.0 (K94,
  `showcase/looks.spec.ts`, `showcase/cases.spec.ts`).
- **54. ADOPTION.md's Bingo section was behind Bingo's master** (2026-11-26). Closed in v0.33.0.
- **28. Base components: the owner's look review** (2026-11-26, K78). Taken as proposed (K95).
  Closed in v0.34.0 (`css/components.css`, `showcase/components.spec.ts`).
- **55. Bingo Royale's three header wishes** (2026-11-26). Closed in v0.34.0 (K96,
  `css/header-account.css`, `css/header.css`, `showcase/looks.spec.ts`).
- **56. A fresh install's owner role could create no temporary table** (Mini Games, 2026-11-26).
  Closed in v0.34.0 (`ops/lib/db-roles.sql`, `tests/db-roles.integration.test.ts`, K97).
- **57. The admin restore could not restore secret files** (Mini Games, 2026-11-26). Closed in
  v0.34.0 (`ops/lib/admin.sh`, `ops/test/admin.test.sh`, K98).
- **58. `SeasonIcon` took pixels only and had no one-colour form** (Mini Games, 2026-11-26).
  Closed in v0.34.0 (K99).
- **59. No way to send a request again after a step-up** (Mini Games, 2026-11-26). Closed in
  v0.34.0 (K100).
- **60. No plain-http frame source with a path in development** (Mini Games, 2026-11-26). Closed
  in v0.34.0 (K101).
- **61. The contrast guard read no `var()` or `color-mix()`** (Mini Games, 2026-11-26). Closed in
  v0.34.0 (K102).
- **62. The stand-in website accepted the proxy's secret** (Mini Games, 2026-11-26). Closed in
  v0.34.0 (K103).
- **63. The stand-in's step icon showed as a blank square** (Seasonal Cases, 2026-11-26). Closed
  in v0.35.0 (`websiteStandIn.ts` and its test).
- **64. The route file named no trusted range and gave no reason for refusing metrics** (Seasonal
  Cases, 2026-11-26). Closed in v0.35.0 (`website-route.sh`, `website-route.test.sh`). The four
  cookie removals stay: none is redundant (each takes one pair).
- **65. A running Vite kept the old kit after a pin move** (Seasonal Cases, 2026-11-26). Closed in
  v0.35.0 (ADOPTION.md, HANDBOOK.md).
- **66. Large text cut, hid or pushed content away** (Cases 77, Mini Games, 2026-11-26): the game
  bar, the start card, the result headline, the chat sheet and the panel's padding. Closed in
  v0.36.0 (`bar.css`, `frames-start.css`, `frames.css`, `dock.css`, `components.css`,
  `showcase/large.spec.ts`).
- **67. A website organiser's header folded at 1536 px** (Cases 79, 2026-11-26). Closed in v0.36.0
  (`header-account.css`, `showcase/looks.spec.ts`, K111).
- **68. The docked screen was a landmark around the game's main** (Cases 78) **and dense lists had
  no 24 px rule** (Bingo, 2026-11-27). Closed in v0.36.0 (`DockedScreen.tsx`, `components.css`,
  `probeRules.ts`, K112).
- **69. Gaps of the sweep, the probe and the stand-in** (Mini Games, Cases, Bingo, 2026-11-27):
  open failures, edges and overlaps, the kit's ellipses, running animations, axe's exclude, three
  stand-in options. Closed in v0.36.0 (`sweep.ts`, `probe*.ts`, `websiteStandIn.ts`). A login
  page of the stand-in's own is declined.
- **70. Rollback, a failed restore and a status that wrote** (Bingo, 2026-11-27). Closed in
  v0.36.0 (`admin.sh`, `admin-update.sh`, `backup-restore.sh`, `admin.test.sh`).
- **71. `Attempt` was not exported, and four docs were wrong or silent** (all three games,
  2026-11-27). Closed in v0.36.0 (`server/index.ts`, ADOPTION.md, OPERATIONS.md, CHANGELOG.md).
- **75. The sweep passed a request limit and counted no rows** (Mini Games, 2026-11-27). Closed
  in v0.38.0 (`sweep.ts`, `sweepFloors.ts`, K115, K116).
- **76. A restore compared against stale or missing secret files** (Bingo, 2026-11-27). Closed in
  v0.39.0 (`admin.sh`, `admin.test.sh`).
- **77. `sk_image_verify` needed a cosign nobody installed and compared no commit** (Bingo,
  2026-11-27). Closed in v0.39.0 (`image.sh`, `image.test.sh`).
- **78. The dense rule counted controls scrolled out of sight** (Bingo, 2026-11-27). Closed in
  v0.39.0 (`probeTargets.ts`).
- **79. The dense list had no rule for a button** (Bingo, 2026-11-27). Closed in v0.39.0 (K117,
  `probeTargets.ts`, `components.css`).
- **80. `.sk-dense-list` did nothing, silently, without its stylesheets** (Bingo, 2026-11-27).
  Closed in v0.39.0 (`components.css`, `probeTargets.ts`, ADOPTION.md).
- **81. The sweep missed animations that started after its first look** (Bingo, 2026-11-27).
  Closed in v0.39.0 (`sweepMotion.ts`).
- **82. axe `region` reported the docked screen's group, which the sweep did not check** (Cases,
  2026-11-27). Closed in v0.39.0 (`DockedScreen.tsx`, `sweep.ts`, `layout.spec.ts`).
- **83. The restore drill asked for its database on the socket and then waited a fixed time**
  (Cases, 2026-11-27). Closed in v0.39.0 (`backup-restore.sh`, `admin.test.sh`, OPERATIONS.md).
- **84. An exemption for hidden rows also hid a cut name in a visible one** (Mini Games,
  2026-11-27). Closed in v0.39.0 (`sweep.ts`, `probeBase.ts`).
- **85. `useScrollTabStop` was not exported** (Mini Games, 2026-11-27). Closed in v0.39.0
  (`react/index.ts`).
- **86. The chat bar's cut newest message was still reported outside the window** (Mini Games,
  2026-11-27). Closed in v0.39.0 (`probeRules.ts`).
- **87. An overlap laid on purpose could not be declared** (Mini Games, 2026-11-27). Closed in
  v0.39.0 (`probeRules.ts`, `probe.ts`, `sweep.ts`, K118).
- **88. Docs were silent on required checks, blocking scans and listed frame paths** (the games,
  2026-11-27). Closed in v0.39.0 (ADOPTION.md).
- **90. `useScrollTabStop` gave a clipped box a Tab stop** (found while closing v0.39.0,
  2026-11-27). Closed in v0.39.1 (`useScrollTabStop.ts` and its test).
- **91. No word on restoring onto a new server, where the strict restore stops** (2026-11-27).
  Closed in v0.39.1 (OPERATIONS.md, `admin.sh`, `backup.sh`).
- **92. The testing entry had two waits for motion** (v0.39.0's sheet, 2026-11-27). Closed in
  v0.39.1 (`screens.ts`, `sweepMotion.ts`).
- **93. `SK_IMAGE_COMMIT` had met no real signature** (v0.39.0's sheet, 2026-11-27). Closed in
  v0.39.1 by the proof run 46013416967 (`release-image-test.yml`).
- **94. `setTheme` and `settle` never returned on a held clock** (Cases, its BACKLOG 85,
  2026-11-27). Closed in v0.40.0 (`sweepMotion.ts`).
- **95. A fade begun after the sweep's one wait was judged by axe** (Bingo, 2026-11-27). Closed
  in v0.40.0 (`sweep.ts`).
- **96. `useScrollTabStop` never watched a box that mounted later** (Mini Games, 2026-11-27).
  Closed in v0.40.0 (`useScrollTabStop.ts`).
- **97. Motion that is meant could not be declared** (Mini Games, 2026-11-27). Closed in v0.40.0
  (`sweepMotion.ts`, `screens.ts`, `sweep.ts`, K122).
- **98. A floor counted a row a sticky sign covered** (Bingo, 2026-11-27). Closed in v0.40.0
  (`probeRules.ts`, K123).
- **99. Four rules the games' nights showed were missing** (2026-11-27). Closed in v0.40.0
  (HANDBOOK.md, K125).
- **100. No way to look at a game's website-mode parts before a merge** (the owner, 2026-11-27).
  Closed in v0.40.0 (`preview.ts`, `previewCli.ts`, K124).
- **101. The owner's decisions on the chat strip, the scale floor, the window sizes and the fit
  rule** (the owner, 2026-11-28). Closed in v0.41.0 (`dock.css`, `call.css`, `callSlot.ts`,
  `fit.ts`, `screens.ts`, `sweep.ts`, HANDBOOK.md, K14, K126 to K128).
- **102. No check held the four text sizes** (2026-11-28). Closed in v0.41.0 (`probeText.ts`).
- **103. A floor counted a row under a layer that takes no click, and could not ask for the first
  items** (2026-11-28). Closed in v0.41.0 (`probeRules.ts`, `sweepFloors.ts`).
- **104. Mini Games' floors were its own** (the owner, 2026-11-30). Closed in v0.42.0 (`fit.ts`,
  `fit.css`, K14).
- **105. The floors did not follow a larger root font** (2026-11-30). Closed in v0.42.0
  (`fit.css`, `tokens.css`, `probeText.ts`).
- **106. A label for screen readers shrank a screen that fitted, and tall letters of a first line
  were reported as clipped** (Bingo, 2026-11-30). Closed in v0.42.0 (`fit.ts`, `probe.ts`).
- **107. A game could only allow its own text sizes and small targets screen by screen, and its
  size logic heard nothing of the sweep's root font** (Bingo, 2026-11-30). Closed in v0.42.0
  (`probe.ts`, `probeText.ts`, `probeTargets.ts`, `sweep.ts`).
- **108. The target floor grew with the root font** (88 px at 32 px; v0.42.0's sheet, the owner,
  2026-11-30). Closed in v0.42.1 (`fit.css`, `shell.css`, K14).
- **109. Renovate proposed Node 26's types** (#101, 2026-11-30). Closed in v0.42.1
  (`renovate.json`, K38).
- **49. Shared ops parts for every game** (owner, 2026-11-26). a to e released in v0.29.0 to
  v0.32.0; g, h and j in v0.35.0 (K109, K108, K107); i, k and f decided (K104 to K106).
- **110. The open chat sheet pushed the bar off a small phone** (Mini Games, v0.42.1). Closed by
  v0.43.0: the sheet shrinks before the bar does, down to its head and a message
  (`showcase/dock-sheet.spec.ts`).
- **111. A control under the open sheet was judged too small** (Mini Games). Closed by v0.43.0:
  `axeFinder` leaves that `target-size` finding out while the sheet lies over the control.
- **112. A screen's setup ran once for all its looks** (Mini Games). Closed by v0.43.0:
  `setupPerSize`.
- **113. A narrowed walk stopped at a floor of another size** (Mini Games). Closed by v0.43.0: the
  floor is left out and said.
- **114. Two edges for each layout switch** (K129). Closed by v0.43.0: one, just below the switch.
- **115. The sweep ran in the games' pull requests** (K130). Closed on the kit's side by v0.43.0:
  `docs/templates/sweep.yml` and the handbook; each game takes it with its move.
- **116. Games' previews shared one port.** Closed by v0.43.0: a port for each game (ADOPTION,
  OPERATIONS).
- **117. The header brand took three lines on a very narrow window** (Bingo, v0.42.1). Closed by
  v0.44.0: below 360 px the name one size step smaller (`header.css`, K131).
- **118. The big button was 128 px high at a 32 px root font** (Bingo, v0.42.1). Closed by
  v0.44.0: 64 px at least (`components.css`, K14).
- **119. A link half scrolled out was reported as a small target** (Bingo, v0.42.1). Closed by
  v0.44.0: its size is judged where it is whole (`probeTargets.ts`).
- **120. The 0.42.0 migration did not say a game with a `ResizeObserver` has nothing to change**
  (Bingo, v0.42.1). Closed by v0.44.0 (CHANGELOG 0.42.0, point 7).
- **121. The preview signed in one member** (Cases: a host cannot pick a case, so the players' side
  never showed; Mini Games: a round needs two players; 2026-11-27 to 2026-12-01). Closed by v0.46.0:
  a list of members, a switch in the preview's own frame, a window of its own for each
  (`preview.ts`, `standInSwitch.ts`, K134).
- **122. A preview opened before the game answered showed a bare "the game does not answer"**
  (Cases, Mini Games). Closed by v0.46.0: a wait page that asks again by itself
  (`standInProxy.ts`).
- **123. The stand-in served no account feed, so Mini Games logged a failure again and again**
  (Mini Games). Closed by v0.46.0: an empty, valid feed (`standInContract.ts`, `standInSite.ts`).
- **124. A game could start the preview only by wrapping the command line** (Cases). Closed by
  v0.46.0: `startPreview` and its types in the testing entry (`index.ts`).
- **125. ADOPTION did not name the variables of Cases' and Bingo's previews or how each seeds a
  finished match; its "Where Bingo stands" was two releases old** (Cases, Bingo). Closed by
  v0.46.0 (ADOPTION.md, "The local preview" of each game).
- **126. Two things a held clock stops were not written down** (Cases, 2026-11-27: `watchFit` and
  axe). Closed by v0.46.0 (HANDBOOK.md, "A held clock").
- **74. The call's view loaded anew when the layout or the theme changed** (2026-11-27). Closed by
  v0.47.0: one frame, the theme sent as a message, the slot moved by style (`useViewTheme.ts`,
  `ChatDock.tsx`, `dock.css`, K135).
- **72. A blocking scan would fail on any ZAP warning** (K113, 2026-11-27). Closed by v0.47.0: with
  `blocking`, only a high or critical finding fails the run, ZAP's warnings are reported
  (`scan.yml`, `tests/workflows.test.ts`).
- **127. Each game had its own "More below" sign** (Bingo Royale, owner, 2026-12-01). Closed by
  v0.47.0: one `ScrollBox` and `scroll-box.css`, known to the probe and the floors
  (`ScrollBox.tsx`, `useScrollHint.ts`, `scroll-box.css`, `probeRules.ts`, K135).
- **128. A fade begun during the axe run was judged mid-fade** (Bingo Royale, 2026-11-27, BACKLOG
  95 left it open for a timer that starts after the stillness wait). Closed by v0.47.0: a contrast
  finding on motion is looked at again when still (`sweepAxe.ts`).
- **129. A re-check could not choose its checks, and a match was played again for each screen**
  (the owner, 2026-11-27). Closed by v0.47.0: `checks` and `sharedSetup` (`sweepChecks.ts`,
  `sweepShare.ts`, `sweep.ts`).
- **73. The result's first part kept its height in a narrow place at large text** (seen
  2026-11-27 in Mini Games' `round/largeText.css`). Closed by v0.47.0: a container query gives it
  `height: auto` there (`frames.css`, `showcase/large.spec.ts`, measured at 200 %).
- **89. The cosign pin was bumped by hand** (v0.39.0, 2026-11-27). Closed by v0.47.0: a Renovate
  regex manager reads `SK_COSIGN_VERSION` of `ops/lib/image.sh`, and its PR says that the two
  checksums are updated by hand (`renovate.json`, `tests/renovate.test.ts`; the config passes
  `renovate-config-validator --strict`).
- **130. The release image could not be tried without a tag** (Mini Games, 2026-12-02). Closed by
  v0.48.0: `dry_run` of `release-image.yml`, proven on pull requests by
  `release-image-dry-test.yml` (`tests/workflows.test.ts`).
- **131. A server that builds nothing had no `image.sh` before it had an image** (Mini Games,
  2026-12-02: a copy and a test holding it equal). Closed by v0.48.0: an ops bundle with its
  SHA-256 on each release, and installer lines that fetch it by tag and refuse any other checksum
  (`scripts/ops-bundle.sh`, `ops/test/ops-bundle.test.sh`, OPERATIONS.md "The ops bundle").
- **132. Nothing said that a game on a report-only scan keeps its own blocking check** (Mini
  Games, 2026-12-02). Closed by v0.48.0: OPERATIONS.md "Security scans" has the order of the
  switch, and ADOPTION's "Blocking scans" no longer carries a ZAP rule that v0.47.0 removed.
- **133. The back link had its place and its phone arrow only inside `.sk-game-bar` and
  `.sk-header`** (Mini Games' result band, O173, 2026-12-02). Closed by v0.48.0: `.sk-back-link-bar`
  in `shell.css` and `BackLink`'s `inBar` (`backLink.spec.ts`, `shell.test.tsx`).
- **134. Renovate could put the kit into a game's weekly group** (Mini Games' PR #59, v0.18.0 to
  v0.41.0 beside unrelated updates, 2026-12-02). Closed by v0.48.0: ADOPTION.md "Renovate and the
  kit" has a rule that leaves it out of every group and out of automerge, held by
  `tests/renovate.test.ts` and checked with `renovate-config-validator --strict`.
- **135. Nothing said how a game with phases in real time keeps its browser specs short** (Mini
  Games' serial jobs of 12.9 and 12.7 minutes, 2026-12-02). Closed by v0.48.0: HANDBOOK "A game
  with phases in real time"; and the CHANGELOG of v0.43.0 names Mini Games' `e2e/sweep.spec.ts`.
- **136. The result headline was cut beside a wide proof** (Seasonal Cases SC-N18, 2026-12-02): at
  200 % text on a desktop window the headline had 77 px and "The winners" became "The w…". Closed
  by v0.49.1: below 42 rem the proof goes under the headline (`frames.css`,
  `showcase/resultHead.spec.ts`).
- **137. The ops bundle's checksum depended on the checkout's file modes** (Mini Games, CI run
  46997707666, 2026-12-03). Closed by v0.49.1: modes by name, one checksum on every checkout
  (`scripts/ops-bundle.sh`, `ops/test/ops-bundle.test.sh`); the script ships in the package.
- **138. The dry run could not be started the first time; the preview and the sweep re-check said
  too little** (Mini Games, 2026-12-03). Closed by v0.49.1: OPERATIONS "A dry run" names the first
  run's way in; `startPreview` prints its addresses and members and `DEFAULT_MEMBERS` is exported;
  the sweep template takes `checks`; HANDBOOK names the round length as the first setting to shorten.
- **139. The reveal had 0 px at 1024 px and 200 % text** (v0.49.1's finding, owner decision
  2026-12-03). Closed by v0.49.2: below 42 rem head, reveal and placings stand in one column
  (K137, `frames.css`, `showcase/resultColumn.spec.ts`).
- **140. The result's placings box showed only its header with the docked chat** (Mini Games' PR
  #62 on v0.49.2, 2026-12-03). Closed by v0.49.3: the placings' floor is a header and three rows,
  the reveal gives up height first, the one-column form holds at every width; K138,
  `showcase/resultColumn.spec.ts`. A box that scrolls only sideways is a Tab stop too
  (`useScrollTabStop`).
- **141. The placings' floor assumed one-line rows** (Seasonal Cases SC-N22, 2026-12-03): a row of
  two or three lines was cut at 32 px, and the docked third row lay under the call slot. Closed by
  v0.50.1: the floor is the real height of the first three rows, and the sweep measures it with no
  size list (`usePlacingsFloor`, `sweepResult.ts`, `showcase/resultColumn.spec.ts`).
- **147. The route let a browser send identity headers it did not list** (Bingo, Seasonal Cases
  SC-N41 and Mini Games, 2026-12-08): `ops/lib/website-route.sh` copied and cleared seven headers, so
  `X-Acting-User-Can-Test`, `X-Acting-User-Figure` and `X-Game-Testers-Only` passed from the browser to
  the game beside the proxy secret. Closed by v0.57.1: the route's list is every header `identityFrom`
  reads (`tests/route-headers.test.ts` keeps them equal), a game's own list that leaves one out is
  refused, and `ops/test/website-route.test.sh` forges all ten in nginx and Caddy (K154; games:
  ADOPTION "The identity headers in the route").
- **261. apiClient: `createApiClient` sent `fetch` with no timeout or `AbortSignal`** (`src/apiClient.ts`; found 2026-12-25 while reviewing Mini Games; written on `proto/simple-fit`'s BACKLOG, closed here). A request that never answered left the caller's promise pending forever (Mind Games' pre-pick note would stay on "Saving..."). Closed by the small security version (branch `feat/security-small`): every sending carries `AbortSignal.timeout`, 10 000 ms by default, `timeoutMs` on the client or on one call overrides it, and a call that runs out of time (the answer's body included) fails as `ApiError` status 0, code `NO_ANSWER`, like any call without an answer (`src/apiClientTimeout.test.ts`).
- **282. The foot shadow was painted over a dock that overlaps its box** (Seasonal Cases, round 2 of the faults on 92c74ed, KF-10, 2026-12-28): the shadow is the box's `::after`, `position: fixed` with `z-index: 1`, so it lay in the page's stacking context and above a later layer that overlapped the box's foot. Closed by K285 on `release/v0.68.0`: the box is a stacking context of its own (`isolation: isolate`), the shadow stays out of the flow (KF-1 stays fixed) and is ordered inside the box (`showcase/footShadow.spec.ts`).
- **283. The fit settled over its box after a refit as content grew** (Seasonal Cases, round 2, KF-11, 2026-12-28; KF-9 before it, not reproduced then): the fit read a size that followed `--fit` before a game's `transition` on it had run, so a refit could land on a scale whose content was over its box. Closed by K286 on `release/v0.68.0`: the fitting runs with the transitions inside the root off (`data-sk-fitting`, `css/fit.css`, `src/fitSettle.ts`; `showcase/fitGrowth.spec.ts`).
- **284. Parts still in motion were judged as cut or covered** (Seasonal Cases, round 2, KF-12, 2026-12-28; KF-8 before it): the probe's `shown` knew only animations and transitions that end, so a part driven by a script (the owner badge) or marked `data-sk-motion` was judged while it moved. Closed by K287 on `release/v0.68.0`: one notion of "moving", `inMotion` (`src/testing/probeBase.ts`), asked by `shown` for every rule (`showcase/probeMoving.spec.ts`).
- **285. `settle` never ended on a held clock since K281** (Seasonal Cases, round 2, KF-13, 2026-12-28): the wait for the fit's mark needs an animation frame, which `page.clock.pauseAt` never gives. Closed by K288 on `release/v0.68.0`: `settle(page, meant, { heldClock: true })` advances the held clock frame by frame while the fit is on its way (`showcase/settleHeld.spec.ts`).
- **286. A phone's page made the rest of a list area show every row** (Seasonal Mini Games, round 2, KF-14, 2026-12-28; KF-3 rebuilt): K277's group for "a list that shows every row" took, on a phone, the rest of a list area too and undid its size containment, so a round log of many rows took the room of the stage above it (217 to 20 px). Closed by K289 on `release/v0.68.0`: the phone's selectors leave `.sk-list-rest` out; where the screen scrolls or is read as a whole the rest still shows every row (`showcase/listShown.spec.ts`).
- **288. A held own row let a line of what lies under it show at fractional device scales** (Bingo, round 2, KF-16, 2026-12-28; third fix at this place): the row and its plate met at the row's edge. Closed by K290 on `release/v0.68.0`: the plate overlaps the row by `--sk-own-lap` instead (`css/scroll-box.css`; `showcase/ownHeld.spec.ts`). Open for Bingo to re-take its final result at 1279 x 663 and 1920 x 950 at DPR 1.5 and 2.5 (OPEN 288).
- **289. The kit drew no focus ring for the scroll boxes it makes Tab stops** (Bingo, round 2, KF-17, 2026-12-28): games drew their own. Closed by K291 on `release/v0.68.0`: `useScrollTabStop` marks the box `data-sk-scroll-stop`, `css/shell.css` rings it and an ancestor stop on keyboard focus only, 1 px inside the edge (`showcase/focusRing.spec.ts`). Open until each game has removed its own ring for kit scroll boxes (OPEN 289).
- **290. The held own row's plate painted the ground over the row's first and last 2 px** (Bingo, round 3, KF-18, 2026-12-28): a row with a fill or a bar of its own stopped short while held. Closed by K292 on `release/v0.68.0`: the kit marks the held row (`data-sk-own-held`, `src/react/ownHeld.ts`), and the plate is the row's own box-shadow composed with the game's `--sk-own-shadow` (`showcase/ownHeldLook.spec.ts`, `showcase/ownHeld.spec.ts`, `src/react/ownHeld.test.ts`). Open until each game has moved its own-row inset shadow into `--sk-own-shadow` and checked its pictures (OPEN 290).
- **291. The foot shadow lay over the docked chat** (Cases, round 3, KF-20, 2026-12-28): it was `position: fixed`, so no scrolling ancestor clipped it. Closed by K294: `position: absolute` (`showcase/dockFoot.spec.ts`).
- **292. `--sk-list-shadow-height` did not reach the shadow's pseudo-element** (Cases, round 3, KF-21, 2026-12-28): a box that set it to 0 kept a 22 px shadow. Closed by K295: the `::after` inherits it and the own row's band reads the box's value (`showcase/shadowHeight.spec.ts`).
- **293. Two fitted roots refit each other without end, and the start card settled over its box** (Cases, round 3, KF-19 and KF-22, 2026-12-28; one cause): a list's least height stood at the last scale the fit read, not the one it settled at. Closed by K293: `settle` renews the least heights at the settled scale (`showcase/twoRoots.spec.ts`, `src/fitSettle.test.ts`).
- **294. A held own table row showed a hairline at its column edges** (Mini Games, 1279 x 663 at 1.5, KF-23, 2026-12-29): a `background` of a `tr` is drawn cell by cell, and a column edge at a fraction of a device pixel was covered 82 %, so what lies under the row showed there. Closed by K296 on `release/v0.68.0`: the row's fill is its own `box-shadow` (`css/scroll-box.css`; `showcase/tableOwn.spec.ts`, separate and collapsed borders, three browsers). Open for Mini Games to move its `.round-you` look into `--sk-own-shadow` (OPEN 294).
- **295. The guard tests' folder was not told** (2026-12-29, from the website's adoption of the guard): a project whose test runner does not include the folder the three guard tests are copied to runs none of them. Closed: `docs/templates/claude/command-guard-NOTES.md` has the paragraph "Where the three tests go".
- **296. Cases' header stayed folded at 1536 x 768 in WebKit on CI** (KF-24, 2026-12-29; with 177; again on the Browsers run of the round-4 head, 52508542253): a fold made while the page's fit was on its way was measured again only for a changed size, and a folded header's size does not change. Closed by K297: the settled fit's announcement measures it again (`src/react/headerFold.test.tsx`). The failure was not reproduced locally, so the cause is the path found in the code, not a recorded one; the next WebKit run that fails here reopens it.
- **297. A sweep part showed no sign of life for minutes, and the parts took unequal time** (2026-12-29): Closed by K298: a progress line every 60 s and parts balanced by the seconds a part measured (`src/testing/sweepProgress.ts`, `sweepTimes.ts`, `sweepShard.ts`; `src/testing/sweepBalance.test.ts`). The first Sweep run on this branch (52439142351) measured the times and `showcase/sweep-times.json` is committed from its artifact; open: a run that uses it (OPEN 297).
- **298. The crash screen was a game's own build** (Mini Games, O219, 2026-12-29): Closed by K299: `CrashScreen` and `CrashBoundary` (`src/react/CrashScreen.tsx`, `css/blocks.css`; `src/react/CrashScreen.test.tsx`, `showcase/crash.spec.ts`). Open for Mini Games to delete its own (OPEN 298).
- **299. The gate tools were the kit's own and each game copied them by hand** (Bingo, `tools/kit/`, 2026-12-29; with 279): Closed by K300: `sk-gate`, the runner's four files and the templates are in the package, what a project changes is `sk-gate.json` (`tools/gateSettings.mjs`; `tests/gate-settings.test.ts`), and the kit's own jobs run the same file. Open for each game to adopt it (OPEN 299).
- **300. A held own table row let the next row show under its lower edge** (Mini Games, Bomb Defusal result at 1279 x 663 at 1.5, KF-25, 2026-12-29): a held table row had no plate, and the box clips at a whole device pixel, so a fraction of a device pixel under the row's edge showed a strip of the next row (red in the spec at 1.5, a grey line of a border at 1.25 and 2.625 in collapsed borders). Closed by K301 on `release/v0.68.0`: a table row has the plate of every held own row, 1 px of the ground round its box (`css/scroll-box.css`; `showcase/tableOwn.spec.ts` reads the gap rows, fails on 23b3ec6 in both border models). Nothing open for a game (OPEN 300 only names the check).
- **301. The own row was neither marked nor plated where the scroller is not its kit box** (Mini Games, Guess The Number's ranking on its docked round page, 412 x 915 at 2.625, KF-26, 2026-12-29): the phone's every-row rule opens the kit box (`overflow: visible`), so it never scrolls, and the row is held by the scroller around it (a game's own container, the docked main, the page); `src/react/ownHeld.ts` decided from the box's own scroll position, so `data-sk-own-held` was never set, the held numbers read 0 and no plate was drawn: the next row's rank digit showed through the held row's rounded corner. Closed by K302 on `release/v0.68.0`: the kit reads the scroller the row is held against (the nearest ancestor from the box up that is not `overflow: visible`, else the page), hears every scroll that holds the box, and, where that scroller is not the box, sets the held numbers on the row itself (`src/react/ownHeld.ts`, `src/react/ownHeld.test.ts`; `showcase/ownOpened.spec.ts`, `?screen=own-opened`, a game's container and the docked main, six scales, head and foot; fails on 23b3ec6). Nothing to change in a game (OPEN 301 names the check). The plate's corners (KF-27, round 5; first noticed here): the plate was a ring of the row's own shape, so at the four corners of the row plus its gap a rounded row (Mini Games' 10 px) left about 4 x 2 css px bare, and neighbour glyphs showed there. Closed by K303: two more shadows of the same ring, moved sideways by the row's corner (`--sk-own-corner`, which `src/react/ownHeld.ts` reads from the row's computed rounding; CSS cannot read a radius), put the corners on a flat edge, still no pseudo-element (the plate lies over the box's padding sideways by the row's corner, in the ground colour; copies moved up and down hid a strip of the row above or below and were refused) (`css/scroll-box.css`; `showcase/ownCorners.ts` reads every device pixel of the four corner areas, used by `showcase/ownOpened.spec.ts` and `showcase/ownHeld.spec.ts`, square, 10 px and 16 px, fails on ecaf574 in all 96 rounded cases). Round 4's specs read a column down the gap's middle and four pixels one css px inside the row's box, so they never read the outer corners of the rectangle.
- **302. A list's foot shadow showed one device pixel below its box, under the held own row's plate** (Bingo, final result as player at 1280 x 630 at 1.5, own row held at the foot, KF-28, 2026-12-29): a dark line one device pixel thick, rgb(193,184,168), across the row's width and both bottom corners, ground above it and the page below; the box's edge lay at 670.22 device px and the line on row 671; gone with the box's `::after` off, not with the row's or the box's own shadow off. The shadow is a composited layer (it fades by a scroll-driven animation) that is rasterised and filtered at a fraction of a device pixel when the box's edge lies at one, so its darkest end reached one or two device pixels past its own rectangle. Closed by K304 on `next/v0.69.0` (a cosmetic fault outside the game screen, fixed with the next version, owner decision of 2026-12-29): `clip-path: inset(0)` on the shadow cuts it to its own rectangle (`css/scroll-box.css`); `will-change: transform` alone was measured and does not stop it (7 of 114 cases); a fixed shadow inside a `contain: layout` box stopped it too but scrolled with the rows and was refused. `showcase/footEdge.spec.ts` (`?screen=dock-foot&held=1`: six scales, three edge fractions, six offsets off the pixel grid, the device rows wholly below the box against the same page with the shadow off, and that the shadow is still at the foot of a box scrolled to the middle) fails on f71f832 in 14 of 108 Chromium cases at 1.25, 1.5, 2.5 and 2.625. Nothing to change in a game (OPEN 302 names the check).
- **303. The held own row's plate reached past the row's sides** (Mini Games, Guess The Number's phone ranking at 412 x 915 at 2.625 with a 16 px root font, 14 px rows, KF-29, 2026-12-29; caused by K303): the plate's two sideways copies of the ring were moved by the row's corner, so the plate reached the corner plus the reach (18 css px) past each side; the kit box and its list are transparent with no padding and the first opaque ancestor ends 16 px out, so 2 css px of the list's ground showed in the game's dark frame, at the foot and at the head. Closed by K305 on `release/v0.68.0` (round 6): the corners are covered by shadows with square corners inside the row-plus-gap rectangle (a spread of minus the row's corner; three at each corner, `css/scroll-box.css`), so the plate reaches the gap plus 1 px past the row at every side; limit: height at least a third of seven times the corner plus a third of the reach, width at least three times the corner plus the reach (documented in the CSS, `docs/ADOPT-v0.68.0.md`, K305). `showcase/ownCorners.ts` `expectSidesKept`, used by `showcase/ownOpened.spec.ts` and `showcase/ownHeld.spec.ts` (square, 10, 14 and 16 px, six scales); fails on f71f832 in all 144 rounded cases. Nothing to change in a game (OPEN 303 names the check).
- **304. The showcase job had grown to its time limit** (the kit's own CI, 2026-12-30): after rounds 5 and 6 added the own-row cases the one `showcase` job took 16.5 min (run 52600128876), 17 min (52559805621), then 20+ and 19.3 min (52628644314) against `timeout-minutes: 20`, and a run on `master` (52635199561) hit the limit; re-running only hid it. Closed by K306 on `next/v0.69.0`: the job is three shards (`showcase-shard`, `playwright test --shard=n/3`, a matrix) and the required check `showcase` is a small job that needs them and fails unless all three passed, so the branch protection still sees one name; each shard's limit is a guard of about twice the slowest shard's time, 24 minutes; HANDBOOK "Check tiers" has the rule (a job near its limit is split, not re-run and not given a higher limit). The Browsers workflow was measured too: 15 min of 45 (a third), so it stays as it is. Measured: the one job took 16 min 31 s (run 52600128876), about 17 min (52559805621), 19 min 17 s (52628644314) and 19 min 06 s (52635199561, after one run that hit the limit); the three shards took 3 min 07 s, 8 min 18 s and 9 min 05 s (52642394531, the whole step 9 min 16 s), 3 min 48 s, 12 min 01 s and 9 min 18 s (52652196243, 12 min 11 s) and 5 min 39 s, 12 min 00 s and 7 min 47 s (52655108281, 12 min 09 s); the slowest shard is the one the guard is set from, 24 minutes. The tests were dealt in blocks by count, so the shards were not equal (4.6, 10.7 and 9.3 minutes): closed by K311, BACKLOG 309. Open: that GitHub reports the required check `showcase` on the first pull request after the change (OPEN 304).
- **306. The screen bench's first piece: a recording, a renderer, the proof on the kit's own screens** (owner's speed aim of 2026-12-29; night chain B4, 2026-12-30): closed by K308 on `next/v0.69.0` for what the kit can do alone: `showcase/bench/` (the format and its checks, the renderer, the two proof screens), `showcase/recordings/`, `showcase/bench.spec.ts` (the picture drawn from the recording is the live screen's, byte for byte, at six scales, and at a root font of 20 px). Found and closed with it: `sizeName` ignored the pixel ratio, so six scales of one window were one file (`src/testing/screens.ts`, `src/testing/screens.test.ts`). Open: the game recorder that writes a recording from a running game screen (props, store state, names replaced by stand-ins) and the games' screens added to the registry (closed by BACKLOG 317, K319).
- **305. The pre-commit hook ran its checks one after the other and left stylelint and the unit tests to CI** (the kit's own hook, 2026-12-30): format 4 s, gitleaks 12 s, lint 88 s on a one-file change, 110 s in all. Closed by K307 on `next/v0.69.0`: Prettier writes first, then ESLint, stylelint (new findings only, `scripts/stylelint-staged.mjs`), the unit tests of the staged sources (`vitest related`) and gitleaks run side by side on the staged files: 89 s for the same change with the unit tests added (`tests/precommit-hook.test.ts`). ESLint's typed start-up (the whole project's program, 81 to 88 s for one file or six, as `tsc --noEmit` takes 92 s) is the floor; the typecheck stays out of the hook because it cannot be split by file. HANDBOOK "Check tiers" has the rule games copy; no game is changed.
- **307. Three findings of the sonarjs gate were left standing** (night report of 2026-12-30, review): `scripts/stylelint-staged.mjs` named `git` and `tar` for the shell to find, and `capture` waited a set 1100 ms between a picture's two takes. Closed by K309: `programPath` starts them by full path (`tests/precommit-hook.test.ts`); `capture` waits for the page to be still (`src/testing/captureStill.ts`, `captureStill.test.ts`, `showcase/capture.spec.ts` keeps catching a clock); `settleMs` is `stillMs`, the longest wait, and a still page is pictured after three frames.
- **308. A one-file commit still took 89 s** (owner review of the night report, 2026-12-30): the type checker, which loads the whole project for any one file, and the 10 s import of the gate's plugin made ESLint the slowest check by far. Closed by K310: the hook lints with `SK_FAST_LINT=1` (no typed rules; `tests/precommit-hook.test.ts` proves the typed rules are off and the syntax rules on), the plugin is imported only for the gate. Measured on one file, the whole hook: 59.7 s before, 31.4 s and 30.1 s after; per step, alone: format 3.1 s, lint 34 s typed and 10 s fast, related unit tests 20 s, gitleaks 12 s. The related unit tests (20 s: starting Vitest and finding the tests that import the file) are now the slowest check; `--no-isolate` made them 13 s and is not used, as the kit's tests mock modules and set a DOM per file.
- **309. The showcase shards took 4.6, 10.7 and 9.3 minutes** (owner review of the night report, 2026-12-30; BACKLOG 304 left it open): the time per spec file in CI (run 52669550638, three logs): `ownHeld` 717 s for 96 tests, `ownOpened` 633 s for 96, `footEdge` 271 s for 114, `axe` 112 s for 234, `ownHeldLook` 105 s, then nothing above 75 s; the total 2552 s of tests. Closed by K311: the files are dealt by weight, the three shards weigh 883, 884 and 881 s (`tests/showcase-shard.test.ts` keeps them within a tenth). Shards before (run 52669550638, whole job): 3 min 34 s, 12 min 17 s and 7 min 31 s. After (run 52732884309): the jobs took 8 min 20 s (shard 2) and 6 min 32 s (shard 3), and shard 1 22 min 45 s because its step "Playwright browser (Chromium)" (`apt` of the runner) took 15 min 5 s where the others took 14 to 18 s (7 min 20 s of tests, so about 8 minutes without it): the tests of the three took 7 min 20 s, 7 min 46 s and 6 min 2 s, 6 to 8 minutes where the jobs took 3.6 to 12.3. The limit of a shard is 18 minutes, twice the slowest job without that step (8 min 20 s).
- **310. One run of the showcase shards spent 15 minutes in the browser install** (owner review, 2026-12-30): the `apt` of the runner took 15 min 5 s where the others took 14 to 18 s, and the shard's limit could not tell the install from the tests. Closed by K312: the browsers come from a cache keyed on the Playwright version, and the install step has a limit of 3 minutes (`.github/actions/playwright-cache`, `tests/playwright-cache.test.ts`). Install step measured on GitHub (CI runs 52743536918 cold, 52745357374 warm, three shards each): cold 16, 18 and 28 s for `install --with-deps` plus 3 to 7 s to save the cache; warm 3 to 6 s to restore plus 9 to 12 s for `install-deps`, about 12 to 18 s in all (the `apt` packages still come from the runner's mirror, which is where the 15 minutes were, so the limit of 3 minutes is what ends a hung one).
- **311. A game had to mark the kit's own countdown volatile** (owner answer, 2026-12-30): the start card's countdown and the phase strip's fill change with time and were not marked, so a picture of a screen with them was not comparable until the game said so. Closed by K313: both carry `data-sk-volatile` (`src/react/StartCard.tsx`, `PhaseStrip.tsx`; tests as named in K313; list in `docs/tools/capture-compare.md`).
- **312. Every project wrote its own re-pin rule** (the website asked, 2026-12-30; Bingo, Cases and Mini Games had it in their own docs): one rule is in the HANDBOOK for all (K314, "Moving to a new kit round or tag"). The projects may drop their copies when they adopt v0.69.0.
- **313. A game mirrored the kit's rule for the folder a run writes into** (Cases finding, `e2e/playFolder.ts:29-30`): closed by K315, `playOutFolder` in `@seasonal/kit/testing`, used by `playMatch` itself (`src/testing/play.test.ts`). Cases may delete its copy when it adopts v0.69.0.
- **314. The compare tool could not compare across branches or by family, had no port of its own, and two calls of `play.yml` met on one artifact name** (wishes of the games that use it, 2026-12-30): closed by K316 (`SK_PLAY_AGAINST`, `SK_PLAY_BY`, `SK_PLAY_PORT`, `play-pictures-<id>-<n>`; tests in `src/testing/playCompare.test.ts`, `play.test.ts`, `gameConfig.test.ts`, `tests/play-workflow.test.ts`; `docs/tools/sk-play.md`).
- **315. A played match that never ran was green** (Cases' website-mode nightly, run 52737146727 on master 245a3ca): `play.yml` on v0.68.0 turned a failed start command (`:92`) and a failed play command (`:94`) into `::warning::`, so a play command that failed after 23 ms (`EADDRINUSE`) and wrote no report finished green. Closed by K317: the start command is a step of its own, the play command's code is kept, and a step decides from `compare.md` and `summary.md` (`tests/play-workflow.test.ts` runs that step's shell on every case). Found on the way and fixed at its cause: K312 had put `play.yml` on an action of the kit's own (`./.github/actions/playwright-cache`), which a game's checkout does not have; its steps are now written out. The sweep has no such pattern: `.github/workflows/sweep.yml:187` and `docs/templates/sweep.yml:179` fail a run where a part failed or did not run, and no step there turns a failure into a warning.
- **316. The probe found the held own row "too close" to the row under its plate** (Bingo, played match 52636262492 on v0.68.0, 44 `smallTargets` findings; Sweep 52653966593 once): `probeTargets.ts:47` measured `clear(b.seenBox(other))`, and `seenBox` (`probeBase.ts:230`) keeps what is drawn over a box (the own row's opaque plate, `css/scroll-box.css`, K292), so the covered row's link reached under the own link; the covered row is never judged (`partlySeen`), so every finding landed on the own link. Closed by K318: `reachBox` takes the plate's part off the neighbour, no allowance (`src/testing/probeReach.test.ts` 5 tests, `showcase/ownReach.spec.ts` 4 on `?screen=reach`; without the change the covered case fails with the finding Bingo named).
- **317. The screen bench had no game recorder** (OPEN 306; owner order of 2026-12-30): closed by K319: a game registers its screens (`screens` of `playMatch`: a reader per screen and the real names), the played match writes a recording of each shown screen into `recordings/` of its folder at the lobby and every change of phase, names replaced by stand-ins, de-duplicated by content, a secret refused by path; the bench draws a recording through the game's `ScreenMount` (one function a screen, the recording in, the element out). Proven in the kit: `showcase/benchRecorder.spec.ts` (a match on the fixture game records two screens, the bench draws them at the six scales, the bytes are the live screens'; a match without screens writes none), `src/testing/playRecorder.test.ts`, `src/testing/playLoop.test.ts`. HANDBOOK "The screen bench" says how a game adopts it.
- **318. A refit moved the scroll and a clock refitted the screen every second** (Mini Games, Mind Games on a phone at 320 x 568, root font 16 and 32 px, master 19272821 on kit v0.68.0: the page jumped to scrollTop 0 about once a second; Bomb Defusal's result at 1024 x 600 at 1.5 stayed at scale 0.65 until `sk-refit` gave 0.6): the cause was two: `listen` in `src/fit.ts` took every text change of the page as a reason for a full fitting, and a fitting's readings (lists as low as their least rows) shorten the box a scroller holds, so the browser clamps the scroll of every scroller around the screen, which the kit put back only for the fit's own box; and a `<details>` opening, an attribute change, was heard by nothing. Closed by K320: `keepScrolled` around every run, a `ResizeObserver` on the box, the root and the fixed parts, and a check (one reading, `unchanged`) for a change that may have moved no size. `showcase/fitWatch.spec.ts`, CHANGELOG [0.69.0], HANDBOOK "The fit grows", docs/ADOPT-v0.69.0.md.
- **330. `sk-gate` did nothing through the package's command** (Cases KF-A, Mini Games, adopting 5771d83, 2026-12-31): the self-start test compared `process.argv[1]` with the file's own path, which a link or shim in `node_modules/.bin` does not equal; the command exited 0 and said nothing. Closed by K329: `isStarted` compares real paths; `tests/gate-bin.test.ts` runs the bin as a game does and fails on 5771d83.
- **331. The gates' base checkout lacked the sonarjs config, and the sonarjs gate took 25 minutes in Mini Games** (Cases KF-C; Mini Games): closed by K330: `copy` in `sk-gate.json`, head and base run side by side, the five gate jobs of `ci.yml` 10 minutes instead of 20. A game sets its own sonarjs limit at about twice its measured time; Mini Games re-measures after taking the version (OPEN 331).
- **332. `data-sk-fit-pending` never rested on a page whose text keeps changing** (Mini Games, Guess The Number result at 1280 x 720 once a bot has guessed; Journey 42): since K320 a content change asks for a check, but the check set the mark. Closed by K331 (`src/fit.ts` `pace`): only a fitting raises it; `showcase/fitCheckMark.spec.ts`.
- **333. A picture could be taken before the page's images were drawn** (Bingo's bench proof, the emblem of the wide arena: 1555 px, largest channel difference 33, one run in three): closed as far as the kit can see by K332: `waitStill` waits for loaded and decoded images. The difference itself was not reproduced here; open for Bingo to take the proof again (OPEN 333).
- **334. The confirmation's second button said "Keep" and nothing else** (three games with their own words "Cancel", "Keep playing", "No" kept an own confirmation; owner decision of 2026-12-31): closed by K333: `keepLabel` on `ConfirmRequest`, default "Keep". `src/react/confirm.test.tsx`, HANDBOOK "Confirmation", docs/ADOPT-v0.69.0.md.
- **341. A play test named the branch it ran on, and `verify` was red on `master`** (CI run 53027915751 on the merge commit of v0.69.0, `src/testing/play.test.ts:385`; green on every branch): closed by K343: the test files the history under a name that is not the checkout's own. `src/testing/play.test.ts`.
