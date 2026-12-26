# Audit of proto/simple-fit's own files, 2026-12-26

Scope: every file in `git diff --diff-filter=MA --name-only origin/master...origin/proto/simple-fit` (dist/ apart),
read whole as it stands on proto/simple-fit at `10619a2`: 71 files (deleted files are not read; they are gone).
The ledger is [LEDGER-PROTO-2026-12-26.md](LEDGER-PROTO-2026-12-26.md). Four readers took the files in four groups
(A fit core and css, B react parts and testing tools, C unit tests, D testing tests, specs and docs); every
finding below was checked by its reader at the quoted lines, and every one was re-read again by this document's
author at `10619a2` in follow-on 3 (see "Final status"). CHANGELOG.md and docs/BACKLOG.md were first read in part
(lines 1 to 70 and 1 to 130) and then whole in follow-on 3 (see "Read of the two long files").

Themes, in the order asked: 1 security, 2 two mechanisms for one job, 3 copies of code or constants, 4 dead
code, 5 patch on patch, 6 special cases and game-specific text, 7 magic numbers, 8 tests that cannot fail and
fixed sleeps, 9 comments, headers and docs that no longer match.
"Status" is filled when the fix work ends: `fixed`, `withdrawn`, `kept` (looked at, deliberately left, with the
reason). No finding is open and none waits for the kit planner's word. The tables show each finding as quoted at
`10619a2`; a `planner` note in them is the state then, and "Final status" is the state now.

## Numbers

| Theme                                   | Findings |
| --------------------------------------- | -------: |
| 1 Security                              |        0 |
| 2 Two mechanisms                        |       10 |
| 3 Copies of code and constants          |       27 |
| 4 Dead code                             |       12 |
| 5 Patch on patch                        |        3 |
| 6 Special cases, game names             |        9 |
| 7 Magic numbers                         |       10 |
| 8 Tests that cannot fail, sleeps, fakes |       17 |
| 9 Stale comments, headers and docs      |       23 |

Total 111 numbered rows (a row can group several lines of one cause).

Files in scope 71, files read 71 (2 partly: see above), clean files: `src/dockRoom.ts`, `src/testing/sweepLines.ts`,
`src/testing/compareImages.test.ts`, `src/testing/probeSteps.test.ts`, `showcase/testing.spec.ts`.

## 1 Security

None. No file builds HTML from data, evaluates, reads storage or sends anything; every style write goes through
the CSS object model; the call iframe's sandbox is `CallFrame`'s one `SANDBOX`.

## 2 Two mechanisms for one job

| ID   | Where                                                                           | Finding                                                                                                                                                                                                                 | Simpler today                                                                                                    |
| ---- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| M1 ✓ | `src/fit.ts:83-84`, `src/react/useLeastRows.ts:79-80`                           | Fonts are heard three ways although `refit.ts` says "one place": `whenFonts`, a `ready.then` beside it, and one in `useLeastRows` that is never cancelled (a late `ready` after unmount writes `--sk-places-min` back). | `whenFonts` for both; `ready` is covered by calling the redo once when it resolves, in `whenFonts`.              |
| M2   | `css/fit.css:103-109`, `115-121`, `css/scroll-box.css:107-113`                  | The same five declarations three times.                                                                                                                                                                                 | One selector list in `fit.css` for the two `!important` blocks.                                                  |
| M3   | `src/fitMeasure.ts:69-85`, `src/sheetLeast.ts:52-63`                            | `override` and `turned`: set inline styles with `important`, return a restore.                                                                                                                                          | One exported helper (the Chromium empty `style=""` quirk kept).                                                  |
| M4   | `src/react/useLeastRows.ts:41-52`, `src/leastRows.ts`                           | Two measures of "the first rows" (`floorOf` of 3 shown rows into `--sk-places-min`; `leastOf` first N lines).                                                                                                           | `planner`: the row semantics differ (own row, sticky, head rows); merging changes the result's floors. (Item e.) |
| M5   | `css/frames.css:178-233`                                                        | The result's first part height is set by five stacked rules in one container query.                                                                                                                                     | `planner`: folding phone and whole-reveal into one rule risks a visible change in docked/wrapped/long pictures.  |
| M6   | `src/react/SharedCall.tsx:68`, `77-79`                                          | The view's visibility is posted from the message handler and from an effect on `live`.                                                                                                                                  | The handler only; verify with `sharedCall.test.tsx`.                                                             |
| M7   | `src/react/ResultFrame.tsx:104-110`                                             | `both` is an identity wrapper around `useScrollTabStop`'s ref callback.                                                                                                                                                 | `ref={stop}`.                                                                                                    |
| M8   | `showcase/main.tsx:56-83`                                                       | Screens are routed by two maps and an if-chain.                                                                                                                                                                         | One map of `(params) => element`.                                                                                |
| M9 ✓ | `src/react/ScrollBox.tsx:43-51`, `ResultFrame.tsx:128-139`                      | Three hand-written ref mergers.                                                                                                                                                                                         | `kept`: a shared helper would be new code for three call sites.                                                  |
| M10  | `src/react/CallFrame.tsx` (outside the list) and `SharedCall.tsx:56-76, 98-107` | The call iframe's attributes and its connect effect are written twice (`sandbox`, `allow` in two places).                                                                                                               | `planner`: one frame component with address and handler as parameters; touches the security-relevant attributes. |

## 3 Copies of code and constants

| ID  | Where                                                                                                        | Finding                                                                                                | Simpler today                                                          |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| C1  | `src/fitMeasure.ts:138,139,163,164,204,220`, `leastRows.ts:111`                                              | `parseFloat(x) \|\| 0` is `px` (`src/px.ts`).                                                          | `import { px }`.                                                       |
| C2  | `fitPage.ts:82`, `useHeaderFold.ts:146,160`, `viewMarks.ts:169,178`, `sweep.ts:171`, `compareCapture.ts:160` | Event names `sk-fit-page`, `sk-root-font` as literals where `REFIT_EVENT`, `DRAW_EVENT` are constants. | One exported constant each (the strings stay).                         |
| C3  | `css/frames.css:41,44`, `css/scroll-box.css:20`, `css/fit.css:46`                                            | `scrollbars.css` and `scroll-box.css` imported several times.                                          | Import each once, where it is used.                                    |
| C4  | `css/scrollbars.css` (8 places)                                                                              | The selector list written out eight times.                                                             | `kept`: plain CSS has no custom selector; a test pins the literal.     |
| C5  | `css/fit.css:59`                                                                                             | `--sk-fit-ceiling: 1.5` copies `FLOORS.ceiling`.                                                       | `kept`: guarded by `tests/fit-floors.test.ts`.                         |
| C6  | `css/scroll-box.css:34,135,136,157`                                                                          | `--sk-own-gap` has a `3px` fallback where `:root` always sets it.                                      | `var(--sk-own-gap)` (the `tr` rule sets it per element).               |
| C7  | `src/fitScroll.ts:73-75`                                                                                     | `markFit` begins with `unmarkScroll`, which `clearFit` just did in its only caller.                    | Drop the call; the test starts from a clean state.                     |
| C8  | `src/sheetLeast.ts:111`                                                                                      | `FLOOR` copies `--sk-floor-row` and `FLOORS.row`.                                                      | `planner`: a game without `fit.css` would lose the fallback.           |
| C9  | `src/leastRows.ts:22`                                                                                        | `ROWS` is `PLACING_ROWS` (`src/placingRows.ts:11`, "one place for the selector").                      | Import it.                                                             |
| C10 | `src/leastRows.ts:94,126`                                                                                    | `part.style.minHeight` taken twice as `before`.                                                        | Pass it in.                                                            |
| C11 | `DockedScreen.tsx:49`, `dockRoom.ts:34`                                                                      | `--sk-visible-height` in two places.                                                                   | Export from `dockRoom.ts`.                                             |
| C12 | `DockedScreen.tsx:99,116,117,136,153`, `sheetLeast.ts:102,116`                                               | `--sk-dock-need`, `:scope > .sk-docked-main` repeated.                                                 | Constants in `dockRoom.ts`.                                            |
| C13 | `sweepResult.ts:76-81, 93-98`                                                                                | The first-three-real-rows loop twice.                                                                  | `kept`: in-page code cannot import; one `evaluate` could hold both.    |
| C14 | `useResultBox.ts:56`, `sheetLeast.ts:67,93`, `useScrollTabStop.ts:63`                                        | The overflow-scrolls test written several times.                                                       | `kept`: low value.                                                     |
| C15 | `sweepResult.ts:134`                                                                                         | `px` copied (in-page code).                                                                            | `kept`: add a comment saying why.                                      |
| C16 | `probe.ts:229`, `playProbe.ts:63`                                                                            | The 44 px target size twice.                                                                           | One `TARGET_PX`.                                                       |
| C17 | `src/barFit.test.ts`, `src/viewMarks.test.ts`, `src/drawingBox.test.tsx`                                     | `unstubAllGlobals` and `mockRestore` at the end of test bodies, repeated.                              | One `afterEach` per file.                                              |
| C18 | `fit.test.ts:142-149`, `refit.test.ts:16-39`                                                                 | The fonts fake twice.                                                                                  | `kept`: no shared test-helper place exists; see 8.                     |
| C19 | 18 test files                                                                                                | Hand-written ResizeObserver/rAF fakes.                                                                 | `kept`: no shared place for test fakes (not in the build or coverage). |
| C20 | `leastRows.test.ts:189-198`                                                                                  | `panelOf`'s placing repeated by hand.                                                                  | Split `panelOf` into build and `place`.                                |
| C21 | `fitScroll.test.ts:20-26`, `fitSettle.test.ts:38-44`, `fitMeasure.test.ts:36-46`                             | The `screen()` builder in three variants; `fixed` assigned around `content()`.                         | `content()` takes `fixed`.                                             |
| C22 | `fit.test.ts:56-64,79-81`                                                                                    | FLOORS values as literals; 0.6/1.5/1 where `FLOORS.*` exists.                                          | `FLOORS.*` at 79-81; keep the pin at 56-64.                            |
| C23 | `fitPage.test.ts:18`                                                                                         | `RULE` is a hand copy of `css/fit.css:67-68`; no test reads the real rule.                             | Assert the rule in `fit-guarantee-css.test.ts`.                        |
| C24 | `sweep*.test.ts` (6 files)                                                                                   | The probe's empty answer (14 keys) written six times.                                                  | `kept`: no test-helper place; tsc guards the typed copies.             |
| C25 | `sweep*.test.ts`                                                                                             | Four near-identical page fakes; window sizes as literals where `SWEEP_SIZES` exists.                   | Import `SWEEP_SIZES`; fakes `kept`.                                    |
| C26 | `plain.spec.ts:30`                                                                                           | `['light','dark']` where `THEMES` is exported.                                                         | Import `THEMES`.                                                       |
| C27 | `resultBox.spec.ts:61,66`                                                                                    | CSS container steps copied as the spec's model of the CSS.                                             | `kept`: the copy is the model.                                         |

## 4 Dead code

| ID   | Where                                     | Finding                                                                             | Simpler today                                                 |
| ---- | ----------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| D1 ✓ | `src/fit.ts:32`                           | `export { settle }` has no importer.                                                | Remove (not in `src/index.ts`; check the package `exports`).  |
| D2   | `src/fit.ts:48`                           | `boxOf` is exported for its own test only.                                          | `kept`: low value.                                            |
| D3 ✓ | `src/fitMeasure.ts:37,219`                | `wide?: true` is set and read only by two tests.                                    | Remove the field and adjust the tests.                        |
| D4   | `src/fitScroll.ts:21`                     | `LEAST` is used only by `leastRows.ts`.                                             | Move it there.                                                |
| D5   | `src/viewMarks.ts:48`, `sheetLeast.ts:71` | `SWITCH_REM`, `sheetNeed` exported for tests only.                                  | `kept`: test hooks.                                           |
| D6 ✓ | `src/react/ScrollBox.tsx:58`              | `data-sk-least-rows` is written and read by nothing but one test line.              | `planner`: it is a DOM attribute of the exported `ScrollBox`. |
| D7   | `src/testing/sweepMotion.ts:29`           | `MOTION_QUIET_MS` is exported and used inside the file only.                        | Remove `export`.                                              |
| D8 ✓ | `showcase/axe.spec.ts:31-32`              | `own-pin`, `own-pin-fits`: screens that no longer exist; 12 axe runs prove nothing. | Delete both lines.                                            |
| D9 ✓ | `showcase/resultBox.spec.ts:80`           | The returned `view` is read nowhere.                                                | Delete the line.                                              |
| D10  | `src/testing/wholeCount.test.ts:37`       | `<i class="it">` is replaced at once.                                               | `<div id="box"></div>`.                                       |
| D11  | `src/testing/wholeCount.test.ts` (name)   | The file tests `floorLines`/`wholeIn`; `wholeCount` is gone.                        | Rename to `sweepFloorsCount.test.ts`.                         |
| D12  | `src/px.ts:7` (outside the list)          | "Used by ./foldHeadings, ./scrollMore": both gone, `leastRows` does not import it.  | Header (made true with C1).                                   |

## 5 Patch on patch

| ID  | Where                        | Finding                                                                                                         | Simpler today                                                                 |
| --- | ---------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| P1  | `css/scroll-box.css:129-195` | The own row's rules grew through nine commits (plate, band, `tr`, `background-image` apart from its base rule). | One block per pseudo-element; keep the `:where` zero specificity of line 173. |
| P2  | `css/frames.css:206-214`     | Phone rule added on top of 186-199 (a5e8899).                                                                   | See M5 (`planner`).                                                           |
| P3  | `src/react/useResultBox.ts`  | `watch` is 58 of 60 allowed lines after seven fix commits.                                                      | `planner`: no verified simpler form; the header says why it is not the fit.   |

## 6 Special cases and game names (outside `Source:` and `Spec:` lines)

| ID   | Where                                                                                                | Text                                                                | Simpler today                    |
| ---- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------- |
| S1 ✓ | `css/fit.css:134`                                                                                    | "Mini Games' phone screens no longer need it …"                     | Say what the case is.            |
| S2   | `css/frames.css:118,132`                                                                             | "Mini Games' own rule of 2026-11-26", "Seasonal Cases SC-N18"       | Say what the case is.            |
| S3   | `css/scroll-box.css:78,80,130,131,202`                                                               | Cases', Bingo's, Mini Games', Mind Games' cases                     | Say what the case is.            |
| S4   | `src/sheetLeast.ts:32,65`                                                                            | "the website's chat"                                                | "an embedded chat frame".        |
| S5   | `DockedScreen.tsx:105-106`, `ResultFrame.tsx:8-9,13,72-73`, `SharedCall.tsx:116-117`, `probe.ts:235` | Game names and numbers in running comments                          | Say what the case is.            |
| S6   | `showcase/main.tsx:71`, `axe.spec.ts:39`                                                             | `cases-header` / `CasesRoleHeader` screen in the kit's showcase     | `planner`: a game-named fixture. |
| S7   | `src/fitMeasure.test.ts:147`                                                                         | "(the Cases start card on a phone)"                                 | Drop the parenthesis.            |
| S8   | `tests/css-literals.test.ts:10`                                                                      | "(Mini Games' own, 8.4:1, ./contrast.test.ts)"; false reference too | Drop the reference.              |
| S9   | `playCompare.test.ts:143`, `sweepFloors.test.ts:121-125`                                             | Bingo's standings, Mini Games' guesses as test data                 | `kept`: neutral names optional.  |

No code-level special case for a game exists in these files; every selector uses `sk-` classes or `data-sk-` attributes.

## 7 Magic numbers

| ID  | Where                               | Finding                                          | Simpler today                                             |
| --- | ----------------------------------- | ------------------------------------------------ | --------------------------------------------------------- |
| N1  | `css/frames.css:52`                 | `8px` twice with no token.                       | `kept`: pointer to BACKLOG 163 exists.                    |
| N2  | `css/scroll-box.css:89`             | `view-timeline-inset: -100000px 0`.              | `kept`: documented at 79-82.                              |
| N3  | `src/fitSettle.ts:111,149`          | `GRID * 1.5` twice.                              | Name it once.                                             |
| N4  | `src/sheetLeast.ts:141,154`         | `0.5` px allowance.                              | `planner`: needs a test run to reuse `TOLERANCE_PX`.      |
| N5  | `src/leastRows.ts:111`              | `+ 1` unnamed.                                   | Name it.                                                  |
| N6  | `src/react/useLeastRows.ts:46`      | `3` is K138's "first three placings", unnamed.   | Name it.                                                  |
| N7  | `src/testing/sweepResult.ts:140`    | `4 * root` copies `--sk-reveal-floor: 4rem`.     | `planner`: would make the sweep follow a game's override. |
| N8  | `src/testing/playCompare.ts:199`    | `slice(16)` is the length of `ref: refs/heads/`. | A named prefix.                                           |
| N9  | `drawingBox.test.tsx:89,98,145`     | `768` is jsdom's `innerHeight`.                  | `window.innerHeight`.                                     |
| N10 | `fitSettle.test.ts:124,142,154,167` | Read-count bounds 4/6/12/16 chosen empirically.  | `kept`: upper bounds.                                     |

## 8 Tests that cannot fail, sleeps, fakes

| ID  | Where                               | Finding                                                                          | Simpler today                                  |
| --- | ----------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------- |
| T1  | `barFit.test.ts:65-82`              | Same state before and after the re-look: passes if `watchBar` never looks again. | `barOf` that wraps only when not compact.      |
| T2  | `leastRows.test.ts:142-147`         | `stop()` restores `0px` before the assert: holds even if the watcher wrote.      | Assert before `stop()`.                        |
| T3  | `fit.test.ts:84-98`                 | Four triggers at once, one frame expected: passes with three listeners removed.  | `it.each` one trigger per case.                |
| T4  | `fit.test.ts:151-152`               | Two `await Promise.resolve()` tied to the chain's depth.                         | A named flush.                                 |
| T5  | `react/newParts.test.tsx:39-47`     | No rows, no-op observer: `min-height` is `''` before, during, after.             | Spy `observe`/`disconnect`, or give it rows.   |
| T6  | `viewMarks.test.ts:83`              | `47.5` is a height switch passed as width with height 1.                         | `on(1280, wide(47.5) - 1, root)`.              |
| T7  | `fitSettle.test.ts:200`             | "measures nothing": asserts the result, not `reads`.                             | Reset and assert `reads`.                      |
| T8  | `fitScroll.test.ts:72-79`           | Never asserts the marks were set before `clearFit`.                              | Assert both.                                   |
| T9  | `tests/css-vars.test.ts:31`         | `/.tsx?$/` unescaped dot.                                                        | `/\.tsx?$/`.                                   |
| T10 | `usePlacingsFloor.test.tsx:145`     | Title says "or the fonts have loaded"; the body never loads fonts.               | With M1: test `whenFonts`; else fix the title. |
| T11 | `drawingBox.test.tsx:204-221`       | Repeats `fitMeasure.test.ts:202-212`.                                            | Drop the describe.                             |
| T12 | `pageFit.spec.ts:31-34`             | Fixed 500 ms sleep in a loop.                                                    | `expect.poll`.                                 |
| T13 | `sweep.test.ts:342,381`             | `getAnimations` deleted at the end of the body: leaks if an assert fails.        | Move to `afterEach`.                           |
| T14 | `sweepMotion.test.ts:153-161`       | `took < 1500` real-time bound on a shared PC.                                    | Drop the bound.                                |
| T15 | `compareCaptureRun.test.ts:106-112` | Pins how many protocol calls the capture makes.                                  | `kept`.                                        |
| T16 | `resultBox.spec.ts:95`              | `screen.startsWith('boxed')` string-prefix special case.                         | A flag in the table.                           |
| T17 | `sweepMotion.test.ts:109`           | `held_` shadows `held` of line 137.                                              | Rename.                                        |

## 9 Comments, headers and docs that no longer match

| ID   | Where                                                                                                                                                                                                                                              | Finding                                                                                                                      |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| H1 ✓ | "More below" described as live in `css/frames.css:43,71,108,219`, `css/dock.css:24,34`, `DockedScreen.tsx:12-13`, `ResultFrame.tsx:16-17,97-98`, `useResultBox.ts:10-11,87-89`, `sweepMotion.ts:56`, `probe.ts:35`; `../scrollMore` does not exist | The sign is gone (`scroll-box.css:11`: "no text and no strip").                                                              |
| H2   | `css/scrollbars.css:11-16`, `docs/tools/sk-compare.md:200`, `react/scrollingMark.ts:12`                                                                                                                                                            | `useScrollHint` and the "More below" sign named as present.                                                                  |
| H3   | `css/fit.css:62-66`, `1-44`                                                                                                                                                                                                                        | A comment above the wrong rule; the header omits `.sk-after-fit`, `[data-sk-draw]`, `[data-sk-fit-grow]`, `data-sk-reading`. |
| H4   | `css/scroll-box.css:10-11`, header                                                                                                                                                                                                                 | Run-on sentence; header omits `--sk-own-top`, `--sk-list-ground`, `--sk-list-shadow-height`, `.sk-list-area`.                |
| H5   | `src/fitMeasure.ts:27-31`                                                                                                                                                                                                                          | "No other allowance is made anywhere": true only in the file.                                                                |
| H6   | `src/viewMarks.ts:17-18,40-41`                                                                                                                                                                                                                     | "the px-counting code below"; `callSlot`, `dockStripHeight` do not use these helpers.                                        |
| H7   | `src/sheetLeast.ts:31-33`, `20`, `132`                                                                                                                                                                                                             | Two comments for one constant; `Depends on` omits `./px`; `least` shadows the function of line 36.                           |
| H8   | `DockedScreen.tsx:172`                                                                                                                                                                                                                             | Comment above the wrong line.                                                                                                |
| H9   | `ResultFrame.tsx:160-161`, `14-15`                                                                                                                                                                                                                 | "only the game's options are added" (none are); "always since v0.67.0" next to "off by default".                             |
| H10  | `useResultBox.ts:27`, `MenuFold.tsx:24`, `viewMarks.ts:13`                                                                                                                                                                                         | "follow-on g/h/i" labels exist nowhere in docs; `MenuFold.tsx:9-10` garbled.                                                 |
| H11  | `src/testing/probe.ts:33-37,51-56`                                                                                                                                                                                                                 | Names removed checks (`signOverlaps`, `wholeCount`) and files (`probeSign`, `probeWhole`); omits `collapsedFits`.            |
| H12  | `sweepMotion.ts:18,28`; `probeBase.ts:56`; `probeCover.ts:12`; `px.ts:7`                                                                                                                                                                           | Reference `fitFollow`, `foldHeadings`, `probeWhole`, `scrollMore`: all deleted.                                              |
| H13  | `playCompare.ts:14`, `sweepFloors.ts:15`, `react/index.ts:6-16`, `ScrollBox.tsx:3`, `showcase/main.tsx:6-12`, `showcase/shipped.ts:10`                                                                                                             | Headers: wrong signature, missing dependencies, incomplete lists, wrong description.                                         |
| H14  | Test headers: `drawingBox.test.tsx` (sightWatch), `fitPage.test.ts` (no Source), `useResultBox.test.tsx`, `contrast.test.ts`, `fit-guarantee-css.test.ts`, `sweepResult.test.ts`, `resultBox.spec.ts:14-15`, `pageFit.spec.ts:5-6`                 | Do not list what the file tests.                                                                                             |
| H15  | `tests/css-literals.test.ts:10`                                                                                                                                                                                                                    | The cited 8.4:1 check is in no test (the ratio exists only as a CSS comment).                                                |
| H16  | `sweepMotion.test.ts:48,58`, `sweepMotion.ts:56`                                                                                                                                                                                                   | "the sign's fade" in a test about the foot shadow's scroll timeline.                                                         |
| H17  | `CHANGELOG.md` Unreleased (17, 28, 32, 35, 44, structure)                                                                                                                                                                                          | Stale numbers (22 px, 55 %, 170 lines), `steadied` as present, "local background", 28 unsectioned bullets.                   |
| H18  | `docs/BACKLOG.md` 41, 61, 63, 81-92; `docs/OPEN.md` 25-27, 34, 41                                                                                                                                                                                  | Open items whose premise (sign, whole rows, `overflow-anchor`, `probeSign`, fold) is gone; numbering gap 260/262-265.        |
| H19  | `docs/DECISIONS.md` K252 (and K226 to K249 without a mark), K236                                                                                                                                                                                   | K252 still says `background-attachment: local`; superseded decisions carry no mark.                                          |
| H20  | `docs/tools/sk-compare.md:90-110,126-133,161-208`                                                                                                                                                                                                  | Describes `watchMore`, `wholeItems`, `foldHeadings`, whole rows, `useScrollHint`, cover logic as current.                    |
| H21  | `.github/workflows/mutation.yml:50` (outside the list)                                                                                                                                                                                             | `--mutate` names deleted files.                                                                                              |
| H22  | `showcase/resultBox.spec.ts:14-15`                                                                                                                                                                                                                 | "the last two tests" where there are three; header says the box limit for `wrapped-*` too.                                   |
| H23  | `fit-guarantee-css.test.ts:111-125`                                                                                                                                                                                                                | Comments retell the history of removed exceptions.                                                                           |

(IDs group related lines; the per-group counts in the table at the top count each numbered row.)

## Final status of every finding

Every one of the 111 IDs is in exactly one list below: 86 fixed, 1 withdrawn, 24 kept (31 + 1 + 9 + 21 + 49 = 111 was
the count before the follow-on work; nothing is open, and nothing waits for the kit planner's word any more).
Every finding's cited lines were re-read at `10619a2` in follow-on 3 (the `✓` rows earlier by the author, the rest by
`git show 10619a2:<path>` at the quoted lines, theme by theme); each one was true when quoted.

**Fixed, first round** (commits "audit fixes, themes 2 to 4" and "audit fixes, comments, headers and tests"): M1, M2,
M7, C1, C9, C10, C26, D1, D3, D4, D8, D9, D12, S1, S2, S3, S4, S5, S7, N5, T2, T9, T13, H1, H2 (`scrollbars.css`,
`scrollingMark.ts`; `sk-compare.md` in the last round), H3, H5, H9, H11, H12 (all four files in the last round), H17.

**Fixed on the planner's decisions** (piece 4, `14a9662`, and piece 6, `d696561`): M4 (K262: the placings' floor and
`leastRows` read the same rows, three of the others and the held own row), M10 (one `CallViewFrame`; a test pins
`sandbox` and `allow`), C8 (`FLOORS.row` is the one source, `sheetLeast`'s `FLOOR` is gone), D6 (`data-sk-least-rows`
is no longer written), S6 (the showcase's `role-header` fixture names no game), N4 (`TOLERANCE_PX` where the 0.5 px
meant the same), N7 (the sweep reads `--sk-reveal-floor` from the page).

**Fixed, last round** (piece 3 and 5, this commit): M3 (`styleOver`, piece 4), M6 (the handler alone posts the
visibility), M8 (one `SCREENS` table), C2 (`PAGE_FIT_EVENT`, `ROOT_FONT_EVENT` in `refit.ts`), C3 (the repeated
`scrollbars.css` import is gone; the other `scroll-box.css` imports stay, see Kept), C6 (no `3px` fallback), C11 and
C12 (`VISIBLE_HEIGHT`, `DOCK_NEED`, `DOCKED_MAIN` in `dockRoom.ts`), C16 (`TARGET_PX`), C17 (`afterEach`), C20
(`place`), C21 (`content()` takes no second place for `fixed`; `model.fixed` is set where a test needs it), C22, C23
(`RULE` is read from `css/fit.css` and a test asserts it), D11 (renamed `sweepFloorsCount.test.ts`), S8, N3, N6, N8,
N9, T1, T3 (`it.each` per reason), T4 (`observed()`), T5, T6, T7, T8, T10, T11, T12 (`expect.poll`), T14, T16, T17,
H4, H6, H7, H8, H10, H13, H14, H15, H16, H18 (BACKLOG item 260 added, notes on 142, 168, 171, 173, OPEN lines
262 to 265), H19 (marks on K226, K227, K230, K234, K235, K247, K249; K252 corrected), H20, H21 (`--mutate` names live
files), H22, H23.

**Withdrawn** (a reader's finding that was wrong when tried): D10. The `<i class="it">` in the floors count test is
needed by three of its four tests; taking it out made them fail, so it was put back.

**Kept** (looked at, left, with the reason): M5 and P2 (the phone rule and the whole-reveal rule differ in rows and
specificity; the planner allowed folding only where the pictures of every screen with a result frame stay identical,
and a fold of two rules that differ in rows could not be shown to keep them, so it was not made), P3 (`useResultBox`'s `watch`: no verified simpler form; the planner said
it stays), M9 (three ref mergers: a helper would be new code for three call sites), C4 (plain CSS has no custom
selector, a test pins the literal), C5 (`--sk-fit-ceiling` is guarded by `tests/fit-floors.test.ts`), C7 (`markFit`
starts clean as an invariant of a function a test calls directly), C13, C14, C15 (in-page code cannot import), C18,
C19, C24, C25 (no shared place for test fakes, and not in the build or coverage), C27 (the spec's model of the CSS),
D2, D5, D7 (a unit test uses the export), N1, N2, N10, T15, S9, P1 (reordering nine commits' own-row rules would be a
rewrite of a block the pictures were checked on). Two repeats inside fixed findings are kept on purpose: the three
`screen()` builders of C21 differ in what they build, and the `scroll-box.css` imports in `frames.css`, `dock.css`
and `fit.css` let each sheet load alone (`tests/fit-guarantee-css.test.ts` guards it).

## Read of the two long files

CHANGELOG.md was read whole in follow-on 3 (4,760 lines). Besides the Unreleased section, which was regrouped under
Changed, Fixed, Kept and why, and Removed (H17), it found one fault: the link list at its foot stopped at v0.66.2,
named no 0.67.x release and none of 0.64.2, 0.52.1 to 0.50.0 and 0.49.x; it is rebuilt from the headings (117
versions, each compared with the one before). docs/BACKLOG.md was read whole: it added item 260 and the notes named
under H18. docs/OPEN.md was read whole too.
