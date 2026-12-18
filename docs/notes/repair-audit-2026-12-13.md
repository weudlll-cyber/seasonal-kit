# Repair audit, 2026-12-13: repairs of repairs

Investigation only, no code was changed. Asked by the owner under his rule of 2026-12-13: a repair
must not create a new fault.

- **Period:** 2026-12-06 to 2026-12-13 (project dates), compared with `a12e1ee` (2026-12-05 23:52).
- **Trees:** `origin/master` at `5d5bb79` (v0.62.1) and `origin/fix/v0.63.0` at `9805afe` (five
  commits, not merged). Every finding says which it belongs to. **All line numbers are those of
  `9805afe`.** Work not pushed at the time of the audit was not seen.
- **Method:** git history, diffs, the current lines and searches. No test, build or browser was run.
  "not proven" marks a cause or effect that history and code do not show.

## Summary

### Places per kind

| Kind                                                          | Places                                                                  | Which                                                                                      |
| ------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Files changed 3 or more times                                 | 59 (24 source, 5 CSS, 22 tests and specs, 4 showcase, 4 CI and package) | section "History"                                                                          |
| Commits that rewrite lines of an earlier commit of the period | 47 (some trivial)                                                       | section "History"                                                                          |
| Repair-of-a-repair chains                                     | 10                                                                      | F2, F3, F5, F6, F9, F10, F11, F12, T1, T2                                                  |
| New fault brought by a repair                                 | 8 (4 open, 4 closed)                                                    | section "New faults"                                                                       |
| Override rule (a later or stronger rule over an earlier one)  | 7                                                                       | F1, F4, F7, F10 (dock.css 95-101), F10 (dock.css 85-87), F14 (plain.css), F14 (header.css) |
| `!important` in shipped code                                  | 4                                                                       | F13 (`motion.css` not counted: reduced motion, not touched)                                |
| Value for one window or one case                              | 2                                                                       | F7 (container steps, older), F11 (title height cap)                                        |
| Selector that undoes another                                  | 2                                                                       | F14 (`.sk-result` frameless, `.sk-panel--bare`)                                            |
| Stale or patch comment                                        | 6                                                                       | T4 (5), F10 (dock.css 94)                                                                  |
| Dead code                                                     | 1                                                                       | T3                                                                                         |
| Two or more mechanisms for one job                            | 6                                                                       | F3 (strip height), F8, F9, F10, F12, T5                                                    |

### Top ten (what the owner sees or could see first)

1. **F1** (branch, open): the new "one row" least height of a scrolling box replaces a game's larger
   floor. Mini Games' scene ranking would drop from N rows to one when squeezed.
2. **F2** (branch and master): fit measurement repaired four times; the newest repair probably brings
   the "screen shrinks to 0.6" fault back in Firefox for empty elements with a height in %.
3. **F3** (master, plus branch): "More below" repaired about ten times in one week. It is still drawn
   out of flow, which every consumer of its height has to work around.
4. **F4** (branch, open): the open chat sheet's new least height beats its own "never taller than the
   space left" cap.
5. **F5** (master): whole rows repaired four times within hours; the last repair accepts that new rows
   move the list under the reader (BACKLOG 168).
6. **F6** (master and branch): "when to fit again" has three layers of repair; the newest one only
   hears added and removed elements.
7. **F7** (master): the height of the result's first part is set by six rules that override each other.
8. **F8** (master): a change of the browser's font size is heard by part of the kit only.
9. **F9** (master): the header and bar growth formula exists in three places.
10. **F10** (master): two strip-height tokens and a repeated clamp; two games still use the old one.

## Findings on the screen

### F1. A scrolling box's least height overrides a game's floor (branch, `9805afe`, open)

- **Fault the repair was for:** a box with `min-height: 0` shrank to a sliver (BACKLOG 165).
- **Now:** `css/scroll-box.css:56-58`
  `.sk-scroll-box[data-sk-scrolls='true'] { min-height: calc(var(--sk-floor-row, ...) + var(--sk-scroll-fade-height)); }`
- **New fault:** the selector has specificity (0,2,0). A game's floor on one class (0,1,0) loses
  while the box scrolls, whatever the stylesheet order, and also when the game's floor is the larger.
- **Concrete case:** Mini Games, `origin/fix/scene-faults` at `a4e7969`,
  `packages/ui/src/scene/sceneFrame.css:155-159` sets `.smg-scene-rank-box { min-height:` N rows plus
  the strip `}` on a `ScrollBox` with `wholeRows` (`SceneRanking.tsx:87`). Its floor would become one
  row, about 44 px. Not affected: Bingo's `.waiting-players` floor (specificity 0,3,0).
- `CHANGELOG.md` says a part above its least is as before; for such floors that is not so.
  `docs/ADOPTION.md` and the 0.60.4/0.60.5 notes tell games to write floors of this kind.
- `stopPoints.spec.ts` covers only a game rule of `min-height: 0`.
- **Not proven in a browser:** read from the CSS cascade rules.
- **One solution:** `min-height: max(kit least, var(--sk-scroll-floor, 0px))`, and a game raises its
  floor through the variable. `:where()` alone would not do: a game's `min-height: 0` would win again.
  This needs a decision.
- **Risk:** every game floor on a scroll box has to move to the variable. The fallback here repeats
  `--sk-floor-row` of `css/fit.css:52`.

### F2. Fit measurement (chain; master and branch)

| Step | Commit             | What happened                                                                                             |
| ---- | ------------------ | --------------------------------------------------------------------------------------------------------- |
| 1    | `ffb120d`          | one pixel kept back for rounding (`ROUNDING_PX`)                                                          |
| 2    | `19a2d2f`          | stretched layouts never fitted; a part flush with the edge is now measured unstretched, with `!important` |
| 3    | `90427d8`          | root's natural height, shorter-root rule, collapsed box, only hidden or clipped content counted           |
| 4    | `3e0ff0c` (branch) | an empty element keeps its own height (BACKLOG 170, Mini Games 1 to 1.3 px over)                          |

- **Now:** `src/fitMeasure.ts:87-143` (flush and unstretch), `:200-210` (root), `:214-219` (the pixel
  is given back on the width, undoing `fitsIn` of `src/fitSettle.ts` for one axis).
- **New fault, open:** `ownHeight` (`:102-107`) asks `computedStyleMap`, which Firefox does not
  implement (not run here). Without it `styles?.call(...)` is `undefined`, the test for `%` is false,
  and every childless element keeps its height, including `height: 100%` (a canvas or image filling
  its box) flush with the bottom edge. That is the never-fits fault of step 2. The unit test supplies
  its own `computedStyleMap` (jsdom has none either).
- **One solution:** one definition of "natural size", measured for the content as a whole, without a
  special case for flush parts and elements without children. Whether that is feasible for stretched
  grids is not proven.
- **Risk:** every fitted screen's scale. Only `fitSettle` uses it, but every game would need a sweep.

### F3. "More below" (chain; master, one more step on the branch)

| Step | Commit                          | What happened                                                         |
| ---- | ------------------------------- | --------------------------------------------------------------------- |
| 0    | before the period (K135)        | a sticky band inside the list, which cut rows                         |
| 1    | `224cf3e`                       | a soft fade instead (K143)                                            |
| 2    | `90427d8`                       | a line of its own, because rows passed under the words                |
| 3    | `368ec2e`                       | a hold, because the line caused the "ResizeObserver loop"             |
| 4    | `de2889d`                       | hold narrowed: it also held after a window resize                     |
| 5    | `51b8404`                       | narrowed again                                                        |
| 6    | `d095b40`                       | the box's bottom border is the strip, words out of flow, hold removed |
| 7    | `98727b1`, `2bd06c5`, `62b3501` | words lay outside a clipped box: `data-sk-edge`, a second observer    |
| 8    | `591e6b7`, `ba13f54`, `dbfcbb2` | strip 36 to 22 px, variable moved to `:root`                          |
| 9    | `bcc5604`, then `9805afe`       | whole rows add to the strip; least height (F1)                        |

- **Now:** `css/scroll-box.css:42-90`, `src/scrollMore.ts:36-81`, `src/wholeRows.ts`,
  `src/testing/probeSign.ts:114-173`.
- **Cause:** the sign began inside the scrolled content. Today's remaining complexity follows from
  drawing the words out of flow (`position: fixed`, `scroll-box.css:72-90`): it needs anchor
  positioning (newer browsers only), `data-sk-edge`, the `:not([data-sk-edge='cut'])` condition and,
  in the probe, a copy of the browser's rules for fixed elements.
- **Two mechanisms:** the strip's height is read three ways (`scrollMore.ts:39-41` variable plus inline
  cut; `wholeRows.ts` computed border plus cut; `probeSign.ts` computed border).
- **One solution:** words and strip in their own cell of a frame around the scrolling element
  (BACKLOG 157 sketches `.sk-scroll-frame`).
- **Risk:** large. A wrapper changes the markup that games style (`ScrollBox` class names, floors,
  their own `--sk-scroll-fade-height` as in Mini Games). Needs a decision first.

### F4. Open chat sheet: least height against its cap (branch, `9805afe`, open)

- **Now:** `css/dock.css:238` `min-height` on the tall phone's open sheet, `:231-234` `max-height`.
- CSS lets `min-height` win. Below about 76 px of room above the dock the sheet's head can leave the
  visible area. The comment at `:214-216` says the cap "is the rule" (v0.17.0); the comment at
  `:235-237` says the least is kept "however little is left". `stopPoints.spec` sets 80 px.
- Also from this commit, smaller: `css/ball.css:60-61` floors the ball but its font size still follows
  the unfloored variable; `css/dock.css:193` `min-width: min(6em, 60%)`.
- **One solution:** one expression for the sheet's height that states which limit wins.
- **Risk:** `css/dock.css` is used by every game with a docked chat.

### F5. Whole rows (chain; master, v0.62.0)

- `bcc5604` (feature) then `3338a43` (moving row planned mid-way), `e3ad666` (fractional heights,
  heading, sliver), `cf4d211` (sticky row not stuck), `857c12e` (the list moved without end through
  scroll anchoring). All within about six hours, found in played matches.
- **Now:** `src/wholeRows.ts:72-82`, `:162`, and its plan modules.
- **New fault, open and accepted:** `overflow-anchor: none` (`:162`): rows arriving above the reader
  move what is read (BACKLOG 168, K174).
- **Cause:** the helper changes the box's own height while the content, the browser's anchoring and
  animations change it too.
- **One solution:** not proven. The planner's question is BACKLOG 168.

### F6. When to fit again (chain; master and branch)

- `9fe357f` (grow to 1.5), `ffb120d` (refit on every root-font change, bars grow),
  `19a2d2f` (`src/fitFollow.ts`: a bound of 3 own refits per second, after a box answered its own
  scale without end; Bingo's console is named in the header), `edd2792` (branch: a second observer,
  a `MutationObserver` on `document.body`, fits at once; BACKLOG 155).
- **Now:** `src/fit.ts:119-137`, `src/fitFollow.ts`.
- **Partial:** `:129` observes `childList` and `subtree` only. A part shown by removing `hidden`, a
  class or a style still waits a frame. Each insertion now reads the box's size; the cost is not
  measured. The fit at once is synchronous; its relation to BACKLOG 158 (refit of 300 to 600 ms) is
  not proven.
- **One solution:** one scheduler that takes every reason (size, content, font, viewport) and decides
  once. `fitFollow` is the place for it.
- **Risk:** `fit.test`, the games' sweeps.

### F7. The result's first part has six height rules (master)

- **Now:** `css/frames.css:76` (screen height), `:91-94` and `:97-102` (`auto`), `:227-229` (docked,
  `auto`), `:238-243` (large text, `auto`, steps in px), `:291-298` (height set again), `:300-304`
  (`auto` restated, to beat `:291`), `:309-313` (`var(--sk-result-box, auto)`).
- Most of these lines are from 2026-12-02 to 12-04, just before the period; the file was touched in
  it. The px steps 340 and 801 are BACKLOG 149.
- **Cause:** each new case was added as a further rule after the ones it has to beat (the comments at
  `:233-237` and `:282-283` say so).
- **One solution:** one rule per state that sets a variable, one place that reads it.
- **Risk:** every game's result screen; `resultColumn.spec`, `resultBox.spec`.

### F8. A root-font change reaches only part of the kit (master)

- `src/viewMarks.ts:113-133` (added `ffb120d`) watches a gauge and calls its own listeners; no event
  is fired.
- `src/react/useDockReserve.ts:27-40` listens for `resize` and `sk-root-font` itself, although the
  same hook already uses `useDockView`; `useHeaderFold.ts:147-150` does not hear the gauge either;
  `CallSlotBox.tsx` and `SharedCall.tsx` read `viewHeightPx()` while rendering.
- **Effect (from the code, not run):** after a change of the browser's font setting the reserved bottom
  space stays old. Seasonal Cases uses `useDockReserve` (`RegistrationBoard.tsx`, `stage/Stage.tsx`).
- **One solution:** `viewMarks` offers one subscription and every reader uses it.
- **Risk:** low; the hooks named above.

### F9. Bar and header growth (chain; master)

- `ffb120d` (bars grow with the fit, `--sk-bar-scale`), `ba170d0` (the header grows too;
  `useHeaderFold.ts:61-88` halves the value in its own loop and sets it inline), `19a2d2f` (the probe
  reported grown bars as faults).
- The formula stands in `css/fit.css:64-70`, `useHeaderFold` (`askedScale`) and
  `testing/probeText.ts` (`allowedSizes`).
- **One solution:** the CSS states it once; the other two read the computed value.
- **Risk:** header fold at large text; `useHeaderFold` tests, probe tests.

### F10. Two tokens for the strip's height (chain; master)

- `caa59f5` added `--sk-dock-low-height` (K142), `7db9fb3` deprecated it for
  `--sk-dock-strip-height` (K159) three days later.
- **Now:** `css/dock.css:95-101` repeats the whole clamp so that the old name still works (comment:
  "After the rules above, which it overrides"); `src/dockStrip.ts` reads it too. CSS `clamp` and the
  script's `clampStrip` state the same limits twice. `dock.css:85-87` also overrides a height from
  `css/call.css` (older).
- **Still used:** Bingo `apps/web/src/shell/shell.css` (150 px), Mini Games
  `packages/ui/src/screenScale.css` (100 px), both on master as last fetched.
- **One solution:** move the two games to the new name, then remove the old one.
- **Risk:** removing it first changes both games' strip.

### F11. Text that grows with the fit (chain; master, closed)

- `a79af2d` (title follows the window's height), `9fe357f` (fit grows), `bee1cdf` one hour later (the
  start card and headline needed caps; the probe accepted grown text).
- **Left:** `css/frames-start.css:17-20`, `min(5.5rem, 8vh)`, chosen for one window (88 px at
  1920 x 950); caps at `frames-start.css:89-93` and `frames.css:121-128`.

### F12. The "ResizeObserver loop" is avoided in several ways (master and branch)

- Holds of `368ec2e`, `de2889d`, `51b8404` (removed since); `scrollMore.ts:69-81` defers its mark;
  `fitScroll.ts:37-45` waits a frame before `watchMore` (`2bd06c5`); `useScrollTabStop.ts:50-56`
  (`edd2792`, BACKLOG 154); `fitFollow` and `wholeRows` have their own deferrals.
- **One solution:** `watchMore` defers its own first mark; one shared "write in the next frame" helper.
- **Risk:** `scrollBox.test`, `fitScroll.test`.

### F13. `!important` (master)

- `css/fit.css:74-76` `overflow-y: auto !important` (`ffb120d`, meant to beat a game's overflow).
- `css/fit.css:82-84` `height: auto !important` (`90427d8`, phone view only; `src/fitGrow.ts`).
- `src/fitMeasure.ts:121` and `src/testing/probeRules.ts:250` set it for a measurement and restore.

### F14. Selectors that answer another selector

- `css/plain.css:57-79`: `:not([class],[role]):not(nav *)`, raised to beat a game's list reset
  (`c15639f`).
- `css/frames-frameless.css:15-24` and `.sk-panel--bare` in `css/components.css` undo the card
  (designed variants, K144, K149).
- `css/header.css:157-162` `.sk-header .sk-menu-button`, raised against file order (older).

## Findings in the testing tools (not on a player's screen)

### T1. The probe's sign rule (chain)

- `b5db942`, `d095b40`, `f36de72`, `98727b1`, `ef80e06`, `013df20`, `f1fdbc7`, `b176aaf`: eight
  commits in two days.
- **New fault, closed on the branch:** the rule of `b5db942` scrolled a game's lists during a played
  match (`f1fdbc7`); it also counted an open header menu (BACKLOG 164).

### T2. The probe's running time (chain)

- `953b2bc`, `08b5bdb`, `732a76e`, `c46e2b8`, `c061d01` (fixes the crash on SVG that `c46e2b8`
  brought), `f1fdbc7`, `b176aaf`. BACKLOG 167 was closed and worked on again the same day.

### T3. Obsolete exception

- `src/testing/probeRules.ts:214-215`: `kit ? null : stickyStrip(b, a, '::after')`. The kit's sign has
  been `position: fixed` since `d095b40`, and `stickyStrip` returns null for that anyway. The comment
  at `:207-210` still describes the band of K135. `stickyStrip` itself stays needed for a game's own
  sticky sign.

### T4. Stale comments

- `src/testing/probeText.ts:37-38`: says all measuring spans go in at once; since `b176aaf` they go in
  groups of four (`:86-93`).
- `src/testing/probeRules.ts:207-210` (T3).
- `src/callSlot.ts:19-20` and `css/call.css:13-15`: speak of a media query; since `e297dd0` it is the
  mark `data-sk-low-strip`.
- `css/bar.css:163`: "360 px and less" over a rule for under 400 (older).

### T5. The visually hidden block is written out several times

- `css/shell.css` (twice), `css/bar.css`, `css/header-account.css`, `css/steps.css`. An older pattern
  in files touched in the period.

### T6. Sweep in parts

- `src/testing/sweepShard.ts:29`: a module-wide counter (`a6cec0e`, repair of `eea9829`); it relies on
  the order of calls, which is documented.

## New faults brought by a repair

| Repair                                   | New fault                                                   | State                               |
| ---------------------------------------- | ----------------------------------------------------------- | ----------------------------------- |
| `9805afe` least height of a scroll box   | a game's larger floor is replaced (F1)                      | open, branch                        |
| `3e0ff0c` empty element keeps its height | Firefox: `height: 100%` elements never fit (F2)             | open, branch, not run               |
| `9805afe` least height of the open sheet | cap on the visible space no longer holds (F4)               | open, branch; the least is intended |
| `857c12e` no scroll anchoring            | new rows move what is read (F5)                             | open, accepted, BACKLOG 168         |
| `90427d8` a line of its own              | ResizeObserver loop, then holds, then a resized window (F3) | closed by `d095b40`                 |
| `ffb120d` pixel kept back                | stretched layouts never fit (F2)                            | closed by `19a2d2f`                 |
| `b5db942` probe sign rule                | moved a game's lists in a played match (T1)                 | closed on the branch                |
| `c46e2b8` less probe work                | crash on SVG elements (T2)                                  | closed by `c061d01`                 |

## History

### Files changed 3 or more times (`a12e1ee..9805afe`; `dist/` and `*.md` left out)

- **Source (24):** `probeText.ts` 10, `probe.ts` 9, `scrollMore.ts` 8, `probeSign.ts` 8, `fit.ts` 6,
  `fitMeasure.ts` 6, `index.ts` 5, `probeBase.ts` 5, `probeRules.ts` 5, `sweep.ts` 5,
  `wholeRows.ts` 5, `figureSvg.ts` 4, `probeClipped.ts` 4; 3 each: `figureBody.ts`, `figureCode.ts`,
  `react/Figure.tsx`, `react/dockSight.ts`, `react/index.ts`, `react/useDockReserve.ts`,
  `compareCapture.ts`, `playProbe.ts`, `probeTargets.ts`, `sweepLines.ts`, `sweepShard.ts`.
- **CSS (5):** `scroll-box.css` 9, `ball.css` 4, `dock.css` 4, `fit.css` 3, `frames.css` 3.
- **Tests and specs (22):** `scroll-box.spec` 7, `probeSign.test` 7, `probeText.test` 6, and 19 more
  with 3 to 5.
- **Showcase (4):** `sweep/Fitted.tsx` 4, `WholeRowsScreen.tsx` 3, `main.tsx` 3, `sweep.css` 3.
- **CI and package (4):** `package.json` 21, `sweep.yml` 5, `ci.yml` 3, `templates/sweep.yml` 3.

### Line ranges rewritten 3 or more times (source and CSS, header comments left out)

`css/dock.css` 95-99; `css/scroll-box.css` 69; `src/fit.ts` 43-46 (imports);
`src/fitMeasure.ts` 200-213; `src/scrollMore.ts` 36-41 (six times), 65-80;
`src/testing/playProbe.ts` 52-59, 73, 88-101; `probe.ts` 128-182 in parts; `probeRules.ts` 80-84;
`probeSign.ts` 33-53, 69-74, 127-128, 141-169 in parts; `probeText.ts` 51-55, 100-133, 160-210 in
parts (up to six times); `wholeRows.ts` 126, 143.

### Commits that change or undo an earlier commit of the period

The chains above name the ones that matter. Others: `833e35f` removes the temporary CI trigger of
`6389c31`; `bdeead5` removes the one-off proof caller; `19515df` removes a stray file; `5e4d4bf` and
`2d34dcd` repair specs after `ffb120d` and `e297dd0`; `7db9fb3` changes `caa59f5`; `953b2bc` changes
`263bef3`. None of these leaves a mark in the current tree beyond what is listed.

## Not checked

- No browser: F1, F2 (Firefox), F4 and F8 rest on CSS rules and the code.
- Times of the probe and the fit are those written in the repository, not measured.
- Game repositories were searched only for a few names, at the refs already present locally (not
  fetched, so possibly old). Seasonal Party was not searched.
- The figure files (`figure*.ts`) changed often through new features and a security pass; not
  examined for patches in depth.
- Shell scripts under `ops/` and the workflows were counted, not examined line by line.
