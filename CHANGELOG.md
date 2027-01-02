# Changelog

All notable changes to `@seasonal/kit`. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) as [docs/RELEASING.md](docs/RELEASING.md)
applies it.

## [Unreleased]

- The start card on a page is compact (K380, BACKLOG 381): never wider than the page at a 32 px root font (its title was 96 px, the card 412 px in a 390 px window) and only as high as its content (452 px to 310 px at 1280 x 630): the title is `min(3.5rem, 1.25rem + 4vw, 7vh)` under the display floor and wraps a long word, the icon 2.5 to 4rem, the special's heading and the countdown's number the lead size. `css/frames-start.css`.
- **Step B (K371, K378; BACKLOG 379, 370): the game screen fits, every other page scrolls.** `DockedScreen otherPage` makes a page that is not the game screen scroll as a whole where its content does not fit the window, and not scroll where it fits: its box is as high as its content (`data-sk-page="other"`, `css/page.css`), its page root is marked `sk-other-page` (`markPage`), a `ScrollBox` or `Panel` inside is a plain box (no scroll box, no least rows, no held own row: `src/react/pageKind.ts`), **a `Panel` there is flat** (no frame, ground, radius or shadow, whatever its `look`; a `tone` is the line above it), and the chat strip is held at the window's foot. The game screen is unchanged. **`StartCard` loses its fit** and is the start page: flat, not fitted, no scroll box, no `signature` prop (a game removes it); the fit's own fixtures use `showcase/FitCard.tsx`. Removed whole with their tests, specs and docs: `ResultFrame`, `useResultBox`, `resultFloors`, `placingRows`, `usePlacingsFloor`, `useLongWords`, the result CSS (`frames-base.css`, `frames-dense.css`, `frames-frameless.css`), `sweepResult` (its scroll part is now `sweepScroll`) and the marks `data-sk-two-columns` and `data-sk-large-text`. Kept for the game screen: `leastRows`, `useLeastRows`, `sheetLeast` and the fit. The sample pages follow the owner's order: the result shows the winners at the top before the full standings, the lobby the settings before the players. A wide `Ranking` table on an other page scrolls inside its own box and never makes the page wider. Showcase screens `page-result`, `page-lobby`, `page-start`, `page-pause`, `page-board`; `showcase/otherPage.spec.ts` judges each at 1280 x 630, 1279 x 663 and the phones 412 x 915 and 390 x 844, at 16 and 32 px, in light and dark. What a game changes: docs/ADOPT-v0.71.0.md.

## [0.70.2] - 2027-01-02

Six findings of the games' step A and the picture review (docs/ADOPT-v0.70.2.md). Each change below is additive or a check that was too strict; a game that does nothing sees no change except the podium's season chip and the compact ranking row.

- The picture review (K379, BACKLOG 380): `sk-compare takes` puts the differing pictures into groups of the same change (screen, marked part, kind of difference: size, tone, shift, shape) across windows, themes and root fonts, draws one sheet for each group and writes `review.json` and `review.md`; the new bin `sk-review` sets a group's verdict (`the kit's look`, `wanted change`, `fault`, with one line why), carries verdicts over to groups whose pictures did not change, and `sk-review check` fails while a group has none, for a fault, or where the group count is not the run's. `capture` writes the marked parts (`data-testid`, `data-sk-part`, `data-sk-block`) into `take.json` (`TakeEntry.parts`). Result and verdict carry `region`, `difference`, `part`, `group`, `review` as optional fields.
- `sk-gate.json` takes `sonarjs: [folders]` (default `["."]`): the sonarjs gate lints only the folders its block judges, and not the whole tree with the game's typed rules. On Mini Games' branch: the same 52 findings in 52 s and 2.5 GB instead of 1 min 51 s and 4.3 GB (BACKLOG 378, K377). A game names `["apps", "packages", "scripts", "tools"]` (the template's) or its own folders. The gate-probe workflow takes a `targets` input to measure this on a game's commit.
- The game recorder (`ScreenRecorder`) takes `standIn: [{ key, reason }]` (type `StandInField`): every value under such a key is replaced, before the secret check, by a stand-in of the same shape (length, hex, case, digits), stable for the run and not made from the value, so a screen that shows a seed, a commitment hash or a result's `secret` can be recorded; every other key is checked as before (BACKLOG 377, K376).
- A `Podium` placed player's `tone` (a season) shows in the rows form too: at the phone width, where the steps turn to rows, and with `form="rows"`, the place is a chip in the season's colour with the kit's on-season text (BACKLOG 376, K375). The steps form is unchanged.
- A `Ranking` or `Podium` row may go below 36 px where a game sets `--sk-list-row-height` from its fit (Bingo's compact recap, 31 px), never below the 24 px target floor: the rows hold `max(--sk-min-target, --sk-list-row-height)` and the sweep's `shortBlocks` asks a ranking or a podium for 24 px, not 36 (BACKLOG 375, K374).
- The sweep's minimum for a `Panel` that draws no head (no title and no aside): its three lines of body, 58 px, not 77 (the head line it does not have); Bingo's four findings on v0.70.0 (BACKLOG 374, K373). A panel with a head is judged as before. `src/testing/probeBlocks.ts`.

- The emblem's raster by take order (Bingo, third report; BACKLOG 373): measured in the kit and not reproduced (72 takes of three image formats, take order, scale change, time after a resize: one picture each); what Bingo measures next is in docs/ADOPT-v0.70.2.md. Docs only.

## [0.70.1] - 2027-01-01

Options of `Panel` for the website's Step A inventory (K370, docs/ADOPT-v0.70.1.md), additive: each option's default is the panel of v0.70.0, so a game that takes none sees no change. The release also holds the typed-lint measurement (K369, docs only).

- `Panel` options for the website's inventory (K370, docs/ADOPT-v0.70.1.md), each one's default is today's panel: `look="solid"` (an opaque ground), `band` (a strip from edge to edge above the head), `wash` (a layer behind everything the panel holds; both clip at the frame), the token `--sk-panel-ground` (one panel's own ground, not inherited), and a lone `aside` of a title-less panel stands at the head's end. The padding is named once (`--sk-panel-pad`, `--sk-panel-pad-x`), the panel's grid has a row for the band. `src/react/Panel.test.tsx`, `tests/game-options-css.test.ts`, `showcase/panelOptions.spec.ts`. Additive.
- The pre-commit hook keeps the syntax lint; the typed lint was measured at 24 to 29 s and stays in CI (K369, BACKLOG 363). Docs only.
- The branch sweep (K372, BACKLOG 371): `.github/workflows/sweep-branches.yml` (`workflow_dispatch` only) deletes named branches that are in master or named as spent with a reason, and prints what it deleted and refused; `scripts/sweep-branches.mjs`, `tests/sweep-branches.test.ts`. Tooling only.

## [0.70.0] - 2027-01-01

The shared game parts of step 3 (K321): `Panel`, `Ranking`, `Podium`, the head and bars, with the options of the games' step A. Additive: nothing that exists changes, and the fit, the least rows and `ResultFrame` are all still in this version. What each game and the website does to take it is in [docs/ADOPT-v0.70.0.md](docs/ADOPT-v0.70.0.md).

- The release check of the tag against `package.json` (K368; v0.69.1 was tagged with `package.json` at 0.69.0): `scripts/check-release-version.mjs vX.Y.Z` fails when the tagged commit's `version` differs, docs/RELEASING.md runs it between `git tag` and the push, and `tests/release-version.test.ts` makes every pull request fail when `package.json`, the latest `[x.y.z]` of this file and the last line of docs/TAGS.md do not name the same version. Tooling only. `package.json` reads 0.70.0.
- The games' step A needs (K364, BACKLOG 359), additive, each option's default is today's block: `Ranking` rows and `Podium` steps, winners and prizes take `attrs` (test id, data marks, class, title); `Ranking` takes `placeText`, `placeColumn={false}`, a column's `className`, `names="ellipsis"`, `dividerHidden` and the `more` button's `expanded`, `controls`, `className`, `data-testid`; `Podium` takes `tone` per step, a `name` that is markup, `cheer={false}` and the same `more`, and its step heights are set by a game's class (`:where` tokens); `Panel` takes `aria-label`, `titleId`, `titleLook="plain"`, `level` 1, `scroll={false}` and a `ref`. Types `OwnAttrs`, `MoreButton`, `RankMore` exported. `src/react/gameOptions.test.tsx`, `tests/game-options-css.test.ts`, the `options` form of each block on `?screen=blocks`. The picture set (`block shots`) takes the head and bars, three windows and two root fonts, with montages (K364).
- Lists with a held own row (K365, BACKLOG 360): above a row held at the foot only whole rows are seen (`data-sk-own-cut`, drawn out by `opacity: 0` and `pointer-events: none`, set by `markOwnHeld`); the foot shadow stops at the rows' edge, not under the scrollbar (`--sk-scrollbar`), and is a 12 % eased fade, not a 24 % straight one; a panel's heading breaks between words only; the ▲ of a row that moved up is one centred group with its place. `showcase/ownRowsWhole.spec.ts`, `src/react/ownCut.test.ts`. A look change, no API.
- `useFocusMode` sets its marks in a layout effect (K367, BACKLOG 361): before the first paint, so a header a game hides with them is never drawn first. No API change.
- The bench rule (K366, docs only): a change to a screen's look is proven with the bench against the baseline; the played match, the sweep and the browser runs run once at the end of a rebuild, or when the flow, the server or a recording's content change, never per piece (HANDBOOK "Check tiers").
- The blocks screen's ranking options form shows "out" for an unplaced row, not "not placed": the list form's place column is 2.5 rem wide (HANDBOOK Ranking, "Watch for"). Seen in the picture run 53134471529.
- `capture` takes `rootFontPx` (K362, BACKLOG 356): a game can take pictures at a 32 px root font; the default stays 16. `src/testing/capture.test.ts`. Additive.
- A picture waits two frames after an image's decode (K361, BACKLOG 357): the raster at the drawn size and device scale is made after `decode()`. `src/testing/captureStill.test.ts`. Tooling only.
- `watchBar` looks again when what stands above the bar moves it (K363, BACKLOG 358): a header that folds moves the bar with its size unchanged, and `--sk-bar-bottom` followed only the bar's own resize. `src/barFit.test.ts`.
- CI run 53094526172: `--sk-banner-gap` is named in `tests/css-vars.test.ts` (K354), and `useApiGet` states its state with no comparison sonarjs reads as always false. No behaviour change.
- Three reds of CI run 53086968176 closed at their cause: `useApiGet` has no nested ternary (sonarjs), `showcase/blockLooks.spec.ts` has no needless `??` (eslint), `showcase/ranking.spec.ts` reads the place's digits, not the hidden words of the `moved` mark (K337). No behaviour change.
- The list's foot shadow is light (K360): its ink is 24 % of black or white, not 45 %, which read as a heavy band in the night pictures. `css/scroll-box.css`, `tests/fit-guarantee-css.test.ts`.
- The pictures of the blocks on GitHub (K359, BACKLOG 355): `showcase/blockShots.spec.ts` and the workflow `block shots` (a push to `shots/**`), one artifact of every form of the panel, the ranking and the podium. Tooling only.
- The rule for a game's bench mount (K358, BACKLOG 354): the same frame components as live, in one render, no size in a recording, the picture through `capture`. Docs only.
- `data-testid` and `title` on `Ranking` and `Podium` (K357, BACKLOG 347, closed). `src/react/ownMarks.test.tsx`. Additive.
- `ConfirmButton` and `ask` take `inline` (K355, BACKLOG 352): the plain question on one line for a bar, cut with an ellipsis, the buttons on the line also on a phone. `data-testid`, `className` and `title` on the confirmation's button and form (K356, BACKLOG 353). `src/react/confirmMarks.test.tsx`, `tests/blocks-css.test.ts`. Additive.
- A banner with a line after it keeps a gap (K354, BACKLOG 351): `margin-block-end: var(--sk-banner-gap, var(--sk-space-2))` on `.sk-banner:not(:last-child)`; a game sets `--sk-banner-gap` for another. `tests/blocks-css.test.ts`.
- The recorder takes `notSecret: [{ key, reason }]` (K353, BACKLOG 350): a key of the game's own that the secret check would refuse by name or value, named exactly and with a reason; `parseRecording` takes the same as its third argument, `NotSecret` is exported. `tests/bench-recording.test.ts`, `src/testing/playRecorder.test.ts`. Additive.
- `useApiGetRetry(api, path)` (K352, BACKLOG 349): `useApiGet` with `{ state, retry }`; `retry()` asks the same path again. `src/react/apiClient.test.tsx`. Additive; `useApiGet` is unchanged.
- `useLoad(fetcher, key, { keepLast, onMissing, words })` and `set(value)` (K351, BACKLOG 348): the last answer kept while the next is asked for (`ready` with `refreshing`), an edited copy held until the next load, a 404 read as a value, the game's own failure sentence. `src/react/loadOptions.test.tsx`. Additive.
- `data-testid`, `className` and `title` on `ActionButton`, `ActionMessage`, `FieldMessage`, `Banner` and `LoadState` (K350, BACKLOG 347): the game's test id and title and a class after the kit's. The other blocks follow (OPEN 347). Additive.
- `FieldMessage announce={false}` (K349, BACKLOG 346): the line under a field without the alert role; the input still names it. `src/react/messages.test.tsx`. Additive.
- The commit hook runs the unit tests of the staged files alone after lint, stylelint and gitleaks, with one worker (K348, BACKLOG 345): beside them even three workers, and alone two, did not all start within vitest's fixed 60 s on a loaded PC. Tooling only.
- A game's own sentence (K347, BACKLOG 344): `useAction(words)`, `sentenceOf(error, words)` and `ActionButton words` take `{ failed, noAnswer, refused, answered(status) }` in place of the kit's plain sentences (the server's own sentence still comes first); `LoadState` loading takes its sentence as `children`, failed takes `retryLabel`. Type `ActionWords` exported. `src/react/action.test.tsx`, `src/react/load.test.tsx`. Additive.
- `sk-gate` says why a tool could not run (K346, BACKLOG 343; Mini Games' sonarjs gate, "could not run in ...: " with an empty reason): the end of the tool's stderr and its exit code or signal are in the message, also where jscpd or stylelint wrote no report file. `tests/gate-reason.test.ts`. The new workflow `.github/workflows/gate-probe.yml` runs one gate with this runner on a checkout of a game's head and base and reports the exit, the time and the largest memory in its summary.
- Limits and restarts (K345, BACKLOG 342): the commit hook starts three test workers at most instead of one per core (fifteen starting together hit vitest's start limit of 60 s on a loaded PC and the commit had to be started again); four tests got a limit at about twice their loaded time; the sonarjs run of `tests/gate-bin.test.ts` runs on GitHub only; docs/HOW-TO-CHECK.md has the week's table and the rule of where a run goes. Tooling and tests only.

- `Panel` (K322, BACKLOG 319, `@seasonal/kit/react`, `css/panel.css` through `css/blocks.css`): a titled section with a heading of the level the project gives, one aside, a body that is the kit's scroll box (it scrolls only where its slot is lower than its content, a named Tab stop while it does) and a foot held at the panel's foot; the looks `card`, `inset` and `plain` and a season `tone`. It reads no `--fit` and needs no height or scroll box: in a fitted frame and on a plain scrolling page alike. The probe knows it (`panel`, least 77 px high). `showcase/recordings/panel-*.json` (seven forms), `showcase/blockSix.spec.ts` (the six scales, a fitted frame and a plain page, root fonts of 16 and 32 px, 32 tests), `showcase/panel.spec.ts`, `src/react/Panel.test.tsx`.
- `Ranking` (K323, BACKLOG 319, `@seasonal/kit/react`, `css/ranking.css` through `css/blocks.css`): ranked rows in the server's order and with its places, the list or the table form, the viewer's own row marked (and held in the scroll box), group dividers, medals, `moved` and `out` marks, two columns where wide, a `more` button and an `empty` state. With `scroll={false}` it is no scroll box and shows every row, for a `Panel`, a `ResultFrame` or a plain page; it reads no `--fit`. The probe knows it (`ranking`, 36 px). `showcase/recordings/ranking-*.json` (nine forms), `showcase/blockSix.spec.ts`, `showcase/ranking.spec.ts`, `src/react/Ranking.test.tsx`.
- `Podium` (K324, BACKLOG 319, `@seasonal/kit/react`, `css/podium.css` through `css/blocks.css`): the winners of a result: up to three placed players on steps (the first in the middle on the highest, equal places on one height, never padded) or, where its own width is under 24 rem or when asked, as rows; a row of winners with a button for the rest; the prizes as plaques. Step heights are tokens of `--fit` with a plain 4 rem base where there is none; the viewer's step is marked and its figure laughs once (not under reduced motion). The probe knows it (`podium`, 36 px). `showcase/recordings/podium-*.json` (eleven forms), `showcase/blockSix.spec.ts`, `showcase/podium.spec.ts`, `src/react/Podium.test.tsx`.
- `DockedScreen markPage` (K325, BACKLOG 319): the docked screen marks its own page, `sk-docked-page` on `#root` while it is mounted, as the three games each did in a layout effect of their own. Off by default, so no screen is sized that was not before; a root a game marked itself keeps its mark. `src/react/dockedPage.test.tsx`.
- `useFocusMode(active, hideHeader)` (K326, BACKLOG 319): with `hideHeader` the kit's own header is not drawn while the screen is shown (`data-sk-header-hidden` on <html>, a rule in css/header.css), as Mini Games' round did with `:has()`. Off by default: `useFocusMode()` changes nothing. `src/react/bar.test.tsx`, `showcase/headerHidden.spec.ts`.
- `sk-bar-lead` and `sk-bar-lead-icon` (K327, BACKLOG 319, css/bar.css): the room for a game's season pill in the game bar: 36 px high on a desktop, 44 px on a phone, its picture 1.6 rem; a game puts the classes on its pill. `showcase/barLead.spec.ts`.
- `DOCK_STRIP` (K328, BACKLOG 319, `@seasonal/kit`): the chat strip's limits as kit values, `{ least: 100, full: 190 }`, the numbers css/dock.css clamps to (the call slot's `lowHeight` and `height`, named for the strip). `src/dockStrip.test.tsx`.
- The owner's review of the night pictures (K334 to K337, BACKLOG 335; work in progress, the pictures are not all opened yet): a held own row in a `Ranking` inside a `Panel` has the kit's plate again (`css/ranking.css`: the block's own shadow rule no longer reaches a list in a scroll box); the podium's own step is `data-sk-viewer` (a game that read `data-sk-own` on the podium reads that); the rows form has a gap between figure and name and the prize plaques of a row share their top; the ranking's `moved` mark is a small triangle up and the new `movedLabel` prop gives it words. `showcase/blockLooks.spec.ts`, unit tests.
- `ActionButton submit` (K338, BACKLOG 336, addendum K-C): the kit's button as a form's submit button (`type="submit"`, the busy state and error line of `ActionButton`, Enter in a field presses it after the browser's `required` and `pattern` checks, no reload). HANDBOOK "Action" says which to use where. `src/react/submitButton.test.tsx`, `showcase/buttonForms.spec.ts`, a form on `?screen=blocks`.
- `Banner announce={false} className` (K339, BACKLOG 337, addendum K-B): the static form of the banner has no live role and takes the project's class after the kit's; the default is the live banner as before. `src/react/messages.test.tsx`, `showcase/buttonForms.spec.ts`.
- The rule for the actions of a table row (K340, BACKLOG 338, addendum K-D): kit buttons, a plain `ActionButton` for edit and `ConfirmButton danger` for delete; no quiet form of `ConfirmButton` (the kit has no quiet look for a button). HANDBOOK "Confirmation", a row on `?screen=blocks`.
- `Confirm` takes a field and a second step (K341, BACKLOG 339, the games' wishes from the v0.69.0 adoption): `input` (`label`, `type`, `minLength`, `maxLength`) locks the confirm button until the field is long enough and gives `action(input)` the text; `after` asks a second question in the same place once the first action worked. `src/react/confirmInput.test.tsx`, `showcase/buttonForms.spec.ts`, HANDBOOK "Confirmation".
- `seriousAxe(page, within?)` in `showcase/screens.ts`: the one axe reading (serious and critical findings under WCAG 2.2 AA) of the blocks, Panel, Ranking and Podium specs, which each had a copy of it (the jscpd gate found the new nine-line clone). Tests only.
- Docs only (BACKLOG 270, 07-16): the HANDBOOK's table of security proofs names `dockRequests.test.tsx`, not the deleted `casesRequests.test.tsx`.

## [0.69.1] - 2027-01-01

A list's least height comes to rest, and `verify` is green on `master`. Nothing a game must change to build; what each game does to take it is in [docs/ADOPT-v0.69.1.md](docs/ADOPT-v0.69.1.md). The sonarjs gate's fix (the runner printing a tool's own error) is in the version after this one (K344).

- A list's least height has one value (K342, BACKLOG 340; Mini Games Journey 42): the part's chrome is read in the layout's own heights, fractions kept, as the rows are, and rounded up once; it was the difference of two whole numbers and came out a pixel off by where the part's height fell, so least heights of panels stretched to one height followed each other by a pixel and the fit never came to rest. `src/leastRows.test.ts`.
- Tests only (K343, BACKLOG 341): the play test that compares with another branch's run names a branch that is not the checkout's own, so `verify` passes on `master` too (it was red on the merge commit of v0.69.0).

## [0.69.0] - 2026-12-31

Test tools, the screen bench with its game recorder, the crash screen, the gate runner in the package, three fixes for the held own row (the probe's reach, the foot shadow, the plate) and the nightly played match that fails without a result. Nothing a game must change to build; what each game and the website does to take it is in [docs/ADOPT-v0.69.0.md](docs/ADOPT-v0.69.0.md). The panel, ranking, podium, head and bars blocks (block list step 3) are in the version after this one.

- `sk-gate` runs when a game starts it as the package's command (K329, BACKLOG 330; Cases KF-A, Mini Games): the file ran `main()` only where `process.argv[1]` was its own path, so through the link or shim of `node_modules/.bin` it printed nothing and exited 0. `isStarted` compares real paths. `tests/gate-bin.test.ts` runs `pnpm exec sk-gate` in a scratch consumer (a copied block is red, the copy removed is green); all four tests fail before.
- The gates' base checkout gets what the rule files import, and head and base are linted side by side (K330, BACKLOG 331; Cases KF-C, Mini Games' 25 minutes): `sk-gate.json` has `copy` (default `eslint-sonarjs.config.js`) copied over the base where it exists; the runner starts the tools without blocking and runs head and base together. The kit's `ci.yml` gate jobs have 10 minutes instead of 20. `docs/tools/quality-gates.md` "The time".
- A check no longer raises `data-sk-fit-pending` (K331, BACKLOG 332; Mini Games, Guess The Number result at 1280 x 720, Journey 42): only a fitting does, so a page whose text changes every few hundred milliseconds without a size change is at rest for `settle` and `setTheme`; one whose size changes still is not until fitted. `showcase/fitCheckMark.spec.ts` (the first test fails before), `src/fit.test.ts`.
- `capture` takes its picture after the page's images are loaded and decoded (K332, BACKLOG 333; Bingo's bench proof, an emblem that resampled differently by take order): `waitStill` waits for every image that is asked for and its `decode()`. The difference was not reproduced in the kit; see DECISIONS K332. `src/testing/captureStill.test.ts`.
- `Confirm` and `ConfirmButton` take `keepLabel` (K333, BACKLOG 334): the word of the button that goes back, "Keep" where none is given ("Cancel", "Keep playing", "No" in the games), so the games can take the block without changing a visible word; `useConfirm().ask` takes it too. Nothing changes for a caller that passes none. `src/react/confirm.test.tsx`; HANDBOOK "Confirmation".
- Dead code: `OWNER_WINDOW` (`screens.ts`), `HOST_ORIGIN` (`tests/framePage.ts`) and `rect` (`tests/jsdomBoxes.ts`) were exported and used only in their own file, which knip listed since before v0.68.0; they are no longer exported. `OWNER_WINDOW` was never in the package's entry (`@seasonal/kit/testing` does not export it), so no game sees a change. knip lists only `stryker` in `mutation.yml`, which that workflow installs for its own run.
- The screen bench's game recorder (K319, BACKLOG 317, OPEN 306): `playMatch(…, { screens })` takes a reader for each of the game's screens and the real names; at the lobby and every change of phase it writes `recordings/<screen>@<window>-<hash>.json` into the run's folder, in the bench's version-1 format, de-duplicated by content, the names replaced by "Player N", a secret refused by path and never written (`createRecorder` in `src/testing/playRecorder.ts`; `Viewer.visit` in `playLoop`). Off where nothing is registered. `@seasonal/kit/testing` exports `RecordedScreen`, `ScreenReader`, `ScreenRecorder`, `parseRecording`, `RECORDING_VERSION`, `Recording`, `Json` and `ScreenMount`, the one function a game exports per screen for the bench (the recording in, the element out). The recording format moved from `showcase/bench` to `src/testing/recording.ts`. Proof: `showcase/benchRecorder.spec.ts` (2 tests: a match on the fixture game `?screen=fixture-game` records two screens, the bench draws them at the six scales, the bytes are the live screens'), `src/testing/playRecorder.test.ts` (10), `playLoop.test.ts` (1). HANDBOOK "The screen bench".
- A fit never moves what the viewer scrolled, and a change that moves no size no longer refits (K320, BACKLOG 318, from Mini Games' Mind Games phone page at 320 x 568 and Bomb Defusal's result at 1024 x 600 at 1.5): `keepScrolled` (`src/fitScroll.ts`) keeps the scroll of the root, every box around it and the page around each fitting and puts it back at the end (the fit's readings had clamped it; only the fit's own box was restored); `watchFit` takes sizes (a `ResizeObserver` on the box, the root and the fixed parts, against the sizes the last fitting left) as the reason to fit, and a node, a text, a style sheet or a `<details>` toggled only as a reason for a check (one reading at the settled scale against the one the fitting took there, `unchanged` in `src/fitSettle.ts`; a fitting only if it differs). A clock ticking once a second: 20 fittings in 20 s before, none after. Showcase `?screen=fit-watch`, `showcase/fitWatch.spec.ts` (4 tests, three fail before), unit tests. Nothing for a game to change.
- The probe measures a dense list's clearance against what a pointer can reach (K318, BACKLOG 316, from Bingo's report on v0.68.0: 44 `smallTargets` findings on the held own row): a neighbour loses the part that a held own row's plate covers (`reachBox`, `plateOf`, `uncovered` in `probeBase`), so the own link is no longer "touching" the row that scrolls under it. No allowance, no lower size: a neighbour still reachable beside the plate, and two links of the own row too close to each other, are still found. A showcase screen `?screen=reach` and `showcase/ownReach.spec.ts` (4 tests), `src/testing/probeReach.test.ts` (5 tests).
- The nightly played match fails for a run without a result (K317, BACKLOG 315): the start command is a step of its own and fails the run when it exits non-zero; the play command's code is kept and a step decides from the files the match wrote: no `compare.md` after a non-zero exit is "The play command failed", no `summary.md` is "The match wrote no report", and a finding inside a match that ran to its end is still only a warning. The run page names which of the three it was; the summary and the pictures are kept. Fixed with it: `play.yml` no longer uses `./.github/actions/playwright-cache`, which a game's checkout does not have (K312 had added it): the browser cache steps are written out in the workflow, as in the sweep template. `tests/play-workflow.test.ts` runs the decision step's shell on five cases.
- The played match compares across branches and by finding family, takes its port by a variable, and names its pictures by the call (K316, BACKLOG 314): `SK_PLAY_AGAINST=<branch>` sets the run against that branch's last; `SK_PLAY_BY=family` matches by screen, kind and place without role, window and phase (`keyOf` and `matchOf` in `playCompare`); `SK_PLAY_PORT` replaces the config's port for the game's server and the match alike (default: the config's); `play.yml` uploads `play-pictures-<id>-<n>`, the id from the call's commands, variables and attempt. Tests in four files; `docs/tools/sk-play.md`.
- `playOutFolder({ out, config })` is exported from `@seasonal/kit/testing` (K315, BACKLOG 313): the absolute folder a played match writes into (`out`, else `SK_PLAY_OUT`, else the game's `folder`), the one rule `playMatch` itself uses, so a game no longer mirrors it (Cases `e2e/playFolder.ts`). Three tests in `src/testing/play.test.ts`; HANDBOOK "Ports and folders of a game".
- The re-pin rule for every project (K314, BACKLOG 312): a new kit round or tag needs the re-pin (integrity from the tarball), CI and the checks of what the round touched; no Sweep, played match or Browsers run unless the round touched what that check looks at (HANDBOOK "Moving to a new kit round or tag").
- The kit's parts that run on time mark themselves `data-sk-volatile` (K313, BACKLOG 311): the start card's countdown line and the phase strip's fill, so a picture (`capture`) paints over them and no game has to mark them. A test renders each and one fails for a new component that reads a clock and is not marked and listed (`docs/tools/capture-compare.md`).
- The Playwright browsers are cached and their install has a limit of its own (K312, BACKLOG 310): `.github/actions/playwright-cache` restores `~/.cache/ms-playwright` under a key of system, browser and the installed Playwright version, then `install-deps` runs where the browsers were found and `install --with-deps` where not, in a step with `timeout-minutes: 3` (the showcase shards, Browsers, `sweep.yml`; `play.yml`, which a game's checkout runs, and the sweep template write the same steps out, K317). Measured on the three showcase shards: cold 16, 18 and 28 s (and 3 to 7 s to save the cache), warm 3 to 6 s to restore and 9 to 12 s for `install-deps`.
- The showcase shards are dealt by what the spec files weigh (K311, BACKLOG 309): `scripts/showcase-shard.mjs n/3` runs the files of shard n, dealt heaviest first by the seconds their tests took in CI (`scripts/showcase-weights.json`), instead of Playwright's `--shard`, which deals by count: the shards took 4.6, 10.7 and 9.3 minutes and are dealt to 883, 884 and 881 s of tests; the tests of the three shards then took 7.3, 7.8 and 6.0 minutes, the jobs about 8.0, 8.3 and 6.5 (3.6, 12.3 and 7.5 before), and a shard's limit is 18 minutes, twice the slowest job (8 min 20 s). `node scripts/showcase-shard.mjs weigh <report.json>` prints the weights of a JSON report.
- The pre-commit hook lints with `SK_FAST_LINT=1` (K310, BACKLOG 308): ESLint without the rules that need the type checker on the staged files (those run in CI), and the gate's plugin is imported only for the gate. A one-file commit takes 30 s, from 60 s (format 3 s, lint 34 s typed against 10 s fast, related unit tests 20 s, gitleaks 12 s).
- `capture` takes a picture when the page is still, not after a set time (K309, BACKLOG 307): the text, the boxes and the paint of every part outside `data-sk-volatile` read the same for three frames (`src/testing/captureStill.ts`), then the picture, then once more; a page that does not come to rest within `stillMs` (default 1100 ms; the option `settleMs` of the set wait is renamed) or looks otherwise the second time is not comparable. A static screen is taken in a few frames instead of 1.1 s; a part that changes less often than every three frames (a clock of whole seconds) is marked `data-sk-volatile`. The pre-commit stylelint step starts `git` and `tar` by their full path.
- The screen bench, first piece (K308, BACKLOG 306): a versioned JSON recording of what a screen needs to draw (`showcase/bench/recording.ts`: props and store state; no secrets, no real names), the showcase screen `?screen=bench&recording=<name>[&font=<px>]` that draws a screen from it, and a spec (`showcase/bench.spec.ts`) that proves two kit screens (the docked list with a held own row, the docked column) drawn from their recordings are the live screens byte for byte at six scales. No game recorder yet. Found with it: `capture` named a window by its size only, so six pixel ratios of one window wrote one file; a size with a ratio other than 1 is now `1280x630@1.5` (`sizeName`). Dead exports of the merged test tools are no longer exported (`SCHEMES`, `TAKE_FILE`, `instantAfter` and `COMPARE_INSTANT` of the old entry, the types `Kind` and `Result`).
- The pre-commit hook checks only what is staged and runs its checks side by side (K307, BACKLOG 305): Prettier writes and re-stages first; then ESLint, stylelint (`scripts/stylelint-staged.mjs`: only the findings the commit adds, as the pull request's gate), the unit tests that import a staged file (`vitest related`) and gitleaks run in one parallel group. A one-file commit took 110 s and takes 89 s with the unit tests added. HANDBOOK "Check tiers" has the rule a game copies.
- The showcase job runs in three shards (K306, BACKLOG 304): `showcase-shard` (`playwright test --shard=n/3`, a matrix) and the required check `showcase`, which needs the three and fails unless all passed, so the branch protection still sees one name. The one job had grown to 16.5 to 20 minutes against its limit of 20; each shard's limit is a guard of twice the slowest shard's time (24 min); the whole step took 9 to 12 minutes in place of 16 to 20. HANDBOOK "Check tiers" has the rule: a job near its limit is split, not re-run and not given a higher limit.
- The sweep says it is alive and deals its units by measured time (K298): every part writes `sweep progress: part <p>, <screen>, <seconds> s` at least every 60 s (`SweepOptions.progressEveryMs`), and with `SK_SWEEP_BALANCE` (a file of seconds per unit) each unit goes to the part that has the fewest of those seconds so far, while `SK_SWEEP_TIMES` makes a part write what it measured. The Sweep workflow (and `docs/templates/sweep.yml`) merge the parts' times into the artifact `sweep-times`. Without the file the units are dealt as before.
- The crash screen is a kit part (K299, from Mini Games' O219): `CrashScreen` (the window, "Something went wrong", one sentence, one "Reload" button, an optional `foot`) and `CrashBoundary` (an error boundary that shows it and hands the error to `onError`), in `@seasonal/kit/react` with `sk-crash` in `css/blocks.css`, kit tokens only, light and dark, no game name. HANDBOOK "Crash screen" has the usage note and the minimum space (the block list's four steps), the probe holds it to the window and 44 px, the showcase has `?screen=crash` and `showcase/crash.spec.ts` (1279 x 663 and 1280 x 630 at 1.5, 412 x 915 at 2.625, light and dark, at 100 % and 200 % font), `docs/ADOPT-v0.69.0.md` names Mini Games' `RootErrorBoundary` to delete.
- The package ships the code-quality gates' runner and templates (K300): the command `sk-gate` (`tools/gate.mjs`, with `gateKeys.mjs`, `newFindings.mjs` and the new `gateSettings.mjs`, all in `files`) and, in `docs/templates/`, the five rule files a game starts from (`knip.json`, `jscpd.json`, `dependency-cruiser.cjs`, `eslint-sonarjs.config.js`, `stylelint.config.js`) and `sk-gate.json`. What a project changes is no longer in the runner: the project is where it is called from (`--root`), the config files, the folders depcruise walks and the stylelint globs are `sk-gate.json` (or `--config`), and a key or value that is wrong is refused with its name. The kit's own gate jobs run the same file with the kit's own `sk-gate.json`. `docs/tools/quality-gates.md` and the HANDBOOK describe adoption through the runner; `tests/gate-settings.test.ts` (32 tests). Also: `PROGRESS_EVERY_MS` of `sweepProgress` is no longer exported (nothing used it; knip).
- `docs/templates/claude/command-guard-NOTES.md` says where the three guard tests go: in the folder the project's test runner includes, one level under the project root next to `.claude/`, copied byte for byte (BACKLOG 295).
- A list's foot shadow paints only inside its own box, at a fractional box edge too (K304, KF-28, from Bingo's final result at 1280 x 630 at 1.5): a dark line one device pixel thick showed under the held own row's plate, at the box's bottom edge at a fraction of a device pixel. The shadow's layer is rasterised and filtered at that fraction, so its darkest end reached one or two device pixels below the box; `clip-path: inset(0)` cuts the shadow to its own rectangle (`will-change: transform` alone did not stop it). Its place is unchanged: it still does not scroll with the rows and never lies over what is outside the box (K294). `showcase/footEdge.spec.ts` (`?screen=dock-foot&held=1`: six scales, three edge fractions, six offsets off the pixel grid, and the shadow still at the foot of a scrolled box) fails on f71f832 in 14 of 108 cases. Nothing to change in a game.

### Added

- `capture` and `compare`, the kit's two picture tools (owner order of 2026-12-27, K270, "kit step 2, the test tools"; test code only, `@seasonal/kit/testing`). `capture(page, screens, { out })` takes a set of screens at a set of sizes in both colour schemes, alone and (where a screen has `openEmbedded`) embedded, the same every time: a fixed clock, a seeded `Math.random`, a `fixtures` hook for outside data, the colour scheme given to the browser, the raster flags `RASTER_ARGS` for the Playwright project, and `only` for just the screens `screensFor(map, changedFiles, names)` names (a map from source files to screens, kept next to the screens list; a file in no entry takes every screen). `compareTakes(takes, out, before?)` and `sk-compare takes master=<folder> branch=<folder> ... --out <folder> [--night <folder>]` set two or more takes against each other, open only what differs, and write `verdict.md` and `verdict.json` (every difference with its screen, size, scheme, mode, pixel count and area; a picture that cannot be compared never counts as changed); `--night` adds NEW, GONE and STAYED against the night before. Manual: `docs/tools/capture-compare.md`; the inventory of the old tools: `docs/concepts/test-tools.md`. The showcase takes its own picture set with them (`showcase/takes.spec.ts`, the `capture` project).

### Changed

- `captureScreens` is now a thin re-export of `capture` in light at the four old sizes, and `sk-compare` (the adoption's before/after images) compares through `compareTakes`: the take's list is `take.json` (was `captures.json`), the folder's list is `verdict.md` (was `index.md`) and the changed images are under `changed/new/`. Seasonal Mini Games, Bingo Royale, Cases and Party still import `captureScreens`; the adoption of this version removes it (`src/testing/compareCapture.ts` names them). Removed with their tests: `compareRun.ts`, `compareEntries.ts`; the showcase's `compare.spec.ts` is `capture.spec.ts` and `captureModes.spec.ts`.

## [0.68.0] - 2026-12-27

Four lines of work in one minor version, each by an owner decision: the small security version of the audits of 2026-12-25 (`isLocalPath`, `storedAddress`, `rateLimitKey`, the keyed recovery hash alone: breaking for a game that still uses `recoveryLookups`); the building-block system (K263: the base blocks); the prototype "simple fit" (K250 to K262: the fit is one search, the "More below" sign and its machinery are gone); and the audit of 2026-12-26 (simpler, no behaviour change unless a bullet says visible). The games' changes are listed in docs/DELIVERY.md "v0.68.0 for the games".

### Added

- The five code-quality gates are built in the kit (K272, owner order of 2026-12-27; no change to `src/`, `css/` or `dist/`): knip, jscpd, dependency-cruiser, eslint-plugin-sonarjs and stylelint, each with one config, as pinned devDependencies (`jscpd` 5.4.3, `eslint-plugin-sonarjs` 4.2.3, `stylelint` 18.3.0 and `stylelint-config-standard` 41.1.0 are new; the first because the static workflow ran it by `dlx`, the others for the two gates they make). `ci.yml` has one job `gate` for each, in parallel, failing only on findings new against the pull request's base branch (`tools/gate.mjs`, `tools/newFindings.mjs`, `tools/gateKeys.mjs`); the new nightly `quality-stock.yml` counts the whole stock (summary and artifact) and replaces `knip.yml`; the kit's `static.yml` no longer runs jscpd and dependency-cruiser. One behaviour-preserving change in `showcase/csp.ts` (the style-refusal pattern grouped so its `^` is plain) because the gate found it new against `master`. Manual: `docs/tools/quality-gates.md`.
- Docs of the audit of 2026-12-26, chain 4 (no code changes): `docs/TAGS.md` names the pull request of each of its 24 rows that said "merge of the release PR" (02-6); the notes of the v0.67.0 and v0.67.1 final checks and "What a refit costs" are in `docs/archive/HOW-TO-CHECK-notes.md` (02-7); four archived decisions carry "Superseded by K…" where a later entry replaces them (02-11); the install-proof preamble and the ops bundle's checksum are written once in `docs/archive/DELIVERY-archive.md`, whose last sections are now in release order (02-14, 02-15).
- The security pass for v0.66.7 to v0.67.6 in `docs/security-pass.md` (gitleaks and osv-scanner clean; one finding, the cosign checksums, fixed on `night/kit-security`) replaces the note that no entry existed (audit 03-9).
- The base blocks (HANDBOOK "Building blocks"), exported from `@seasonal/kit/react`, styled in `css/blocks.css` (taken in by `components.css`), shown on the showcase's `?screen=blocks`: `useAction` and `ActionButton` (busy, a second click does nothing, the refusal as one sentence), `ConfirmButton` and `useConfirm` (the confirmation in the page), `FieldMessage`, `ActionMessage` and `Banner`, `LoadState` and `useLoad`, `HelpButton`, `HelpPanel`, `checkHelp` and the `help` prop of `AppHeader` and `GameBar`.
- The docked screen's overlay layer (K264): `DockedScreen` renders its content box and an empty `sk-docked-layer` in one positioned wrapper (`sk-docked-content`), the layer in the box's place by CSS alone; the help panel is portalled into it and fills it, and is `position: fixed` over the window with no docked screen. Nothing is measured. The layer is a general slot for later overlays (HANDBOOK "Help").
- The probe's `shortBlocks` (`src/testing/probeBlocks.ts`): a block (`data-sk-block`) with less space than its minimum in the HANDBOOK table is a finding of the sweep.
- **`isLocalPath`** (package root, `@seasonal/kit`): whether a path stays on this site (printable ASCII, one leading slash, no `//`, no backslash, no tab or newline the URL parser would drop). It was the kit's internal check behind every redirect and frame address; games and the website use it for their own redirects (website audit 03-1 and 14-1; the website keeps its own copy until it adopts).
- **`storedAddress` and `rateLimitKey`** (`@seasonal/kit/server`): what a game may store of a visitor's address (IPv4 as its /24, IPv6 as its /48) and what a rate limit counts by (IPv4 as itself, IPv6 by its /64); an IPv4-mapped IPv6 address is the IPv4 address, a zone id is ignored, text that is no address gives `null` and the caller stores nothing. Replaces the games' own copies (HANDBOOK "Addresses a game stores or counts"). `isPublicAddress` reads the mapped form through the same code.

### Changed (breaking)

- **`recoveryLookups` is removed and `recoveryMatches` knows only the keyed hash** (`@seasonal/kit/server`): the plain SHA-256 legacy hash is gone (K27 ends). `recoveryHash(code, style, key)` is the one lookup value and `recoveryMatches` compares against it alone. A game that adopts changes its statement from `code_hash = ANY($2)` with `recoveryLookups` to `code_hash = $2` with `recoveryHash` (one value instead of a list of two), and recovery codes stored under the legacy hash stop working, as decided: those members sign in with their TOTP code or a new set of recovery codes.

### Changed

- A margin under a fitted part is no longer counted by the fit (K259, kit fault KF-15, 2026-12-28; it was said nowhere in this section before): since v0.66.3 a part's bottom margin counted as room it takes (added for Mini Games' placings panel), and `src/fitMeasure.ts` of this version removed it on purpose. A game that kept air under its lowest parts as their `margin-bottom` (the direct parts of a fitted root, the last parts of a fitted grid) sees that air outside the fit's reading and its screen may scroll by a few px (Mini Games' result room, 2 to 8 px at 1280 x 630 and 1279 x 663 at DPR 1.5). Air under the last parts belongs in the fitted root's own `padding-bottom`, which the fit counts (the root's padding after its last part). Nothing in `src/` or `dist/` changes; `docs/ADOPT-v0.68.0.md` lists the check.
- The text floor and the badge floor are written once (audit 01-22, K41 kept): `css/tokens.css` defines `--sk-floor-text` and `--sk-floor-badge` (14 px at a 16 px root font, in the `:where(:root)` rule of zero specificity), `css/fit.css` sets only the floors it adds (display, row, target), and `ball.css` and `plain.css` read `var(--sk-floor-text)` without a 14 px fallback. The unread badge of the bar has its floor without `fit.css`. A game that loads `fit.css` and `tokens.css` sees the same values as before.
- The result frame's large-text rule has no px minimum (audit 01-29 with 12-4, K268; K195 is replaced): `css/frames.css` lets the first part grow with its content under 16 rem wide, and under 50 rem wide where the new mark `data-sk-large-text` of `<html>` is on (`src/viewMarks.ts`: the root font is over 16 px; set while a result frame is mounted). The two minimums `340px` and `801px`, which only kept the rule from applying at 100 %, are gone, so at 100 % nothing changes. At large text the rule now also holds for a result 21 rem to 801 px wide, a width the minimums left out. A game that styles `html[data-sk-large-text]` itself gets a mark more to read; none is needed.
- `readOnly.mjs` no longer exports `READ_ONLY`, the table nobody imports (audit 01-4, K273); the two exports a test imports (`scan` from `command-guard.mjs`, `words` of the scan) stay; the template copy follows, byte for byte; the pointer to the old place of the standard settings file in the BACKLOG now names `docs/templates/claude/settings.json`.
- Where every project copies its Claude Code files from (K273, owner decision of 2026-12-27): `docs/templates/claude/` holds the four guard files (`command-guard.mjs`, `shell-scan.mjs`, `readOnly.mjs`, `envRead.mjs`), their three tests and `settings.json` (the standard settings file, moved from `templates/claude-settings.json`; it lost its covered `git push origin --delete *` entry and denies `gh release delete`), with `command-guard-NOTES.md` (moved from `docs/templates/`, rewritten for today's files). The guard files and tests are byte for byte the kit's own; each header says "copied unchanged from seasonal-kit; change it in the kit only". `tests/renovate.test.ts` reads the files of `docs/templates/` and no longer its folders; ESLint leaves the copies alone.
- `.claude/settings.json` cleaned up (K273, owner decision of 2026-12-27): 14 allow entries removed (four `npx` forms and eight `git` forms and `gh repo view`, each covered by a wider entry of the same command, and one dead `winget install` entry); `gh release delete` is denied, nothing else is added to deny and merging stays allowed; the machine paths stay. A test keeps the list free of duplicates and covered entries.
- Tests of the audit of 2026-12-26, chain 4 (no code of the kit changes): the Pester, shell and showcase tests wait for a sign and not a sleep (04-1, 04-4, 04-5, 05-11, 06-25), the leak test mounts every export of the entry and fails on one it lacks (`tests/leakParts.tsx`, 07-11), the stylesheet assertions of four component tests are one `tests/frame-css.test.ts` read through `tests/css.ts` (08-16), and ten probe tests share one jsdom stand-in, `tests/jsdomBoxes.ts` (10-14).
- Tests of the audit of 2026-12-26, second part (chain 3; no code of the kit changes): the compare idle test runs on fake timers with exact times, the real-shell compare tests moved to `compareReal.test.ts` without a sleep, the picture and game-settings helpers of three compare tests are `tests/compareKit.ts`, the header tests share `tests/dom.ts`'s `matchMedia` stub, the pinned-row and shell tests restore what they stub, two showcase specs name their field and their squeeze once.
- Tests of the audit of 2026-12-26 (theme tests; no code of the kit changes): a describe of three games' rounds that passed a game's data through unchanged is gone (`openRounds`); the append-only test no longer pins the last item or the whole headwear list; a title that promised a second surface checks two (`plain-css`); the hook's path is one `HOOK` in `command-guard.test.ts`.
- Renovate also updates the Postgres image of the integration test and of `ops/test/backup.test.sh` (a regex manager for the one written `<image>:<tag>@sha256:<digest>` in each file), as it does the workflows' images (audit 04-6, 11-12; no change for a game).
- More config (audit of 2026-12-26, theme config, chain 3; no change for a game): Trivy's image is the `TRIVY_IMAGE` of the job's `env` in `.github/workflows/static.yml` and `docs/templates/static.yml` (the form Renovate reads), and the two minimatch overrides of `pnpm-workspace.yaml` are gone with the `overrides:` block of the lockfile: without them the lockfile holds only minimatch 11.0.19.
- Config (audit of 2026-12-26, theme config; no change for a game): the CI shellcheck step takes every `*.sh` the repository tracks (`git ls-files`) instead of a list kept by hand, which had left out `scripts/gitleaks-staged.sh`; `.prettierignore` keeps only what `.gitignore` does not already hold; a test (`tests/gitleaks-image.test.ts`) makes the gitleaks image of the pre-commit script equal the one in `ci.yml`.
- The HANDBOOK has one section "Working rules for every project" (owner order of 2026-12-27, K269; docs only, nothing a game sees): one branch per task, one commit per piece, no patch on patch, the task file and check list, the checks once at the end, deterministic picture proofs. Each project's handbook links to it. "The code-quality gates every project gets" describes knip, jscpd, dependency-cruiser, a complexity plugin and stylelint as pull request jobs that fail only on new findings, with a nightly report of the stock; none is built yet.
- The per-file line limit is a guide (owner decision of 2026-12-24, K267; tooling, nothing a game sees): `max-lines` stays at 300, and a file that is clearer longer carries `/* eslint-disable max-lines -- <reason> */` as its first line; `tests/max-lines-reason.test.ts` holds the form and the reason and `reportUnusedDisableDirectives` is an error. `src/testing/sweep.ts` is the first. The HANDBOOK, `docs/HOW-TO-CHECK.md` and `CLAUDE.md` say the same.
- **Visible (owner decision of 2026-12-26, K266, audit 01-26):** the chat bar's unread badge writes its text in the kit's `--sk-color-on-season` (`#14171c`) instead of the `#0a1233` copied from Mini Games; the contrast on the accent stays at 4.5:1 or more in both themes, and the last colour literal outside the tokens is gone.
- More numbers named once (audit of 2026-12-26, theme magic, chain 3; nothing a game sees): the wait loops of `ops/lib/admin.sh` and `backup-restore.sh` name their step and limit, the figure's drawing names the bottoms, beards, glasses, headwear and head it treats on its own by their catalogue keys (`idOf`, found by a test), one pixel of rounding is `runsOver` in `src/px.ts` for the scroll tab stop and the long words, `SLICE_BUDGET_MS` is one in `playLoop.ts`, the probe's clip slack is `slack()`, the default sweep's dark windows are `OWNER_WINDOW` and `PHONE`; in the showcase `floorPx` and the played match's `TIMES`.
- Numbers named once (audit of 2026-12-26, theme magic; nothing a game sees): the code's six digits and the 30 s step of `totp.ts` are two constants, and the link to the authenticator app is written from them; the compare capture's 1100 ms wait is `SETTLE_MS`; the showcase's port 4317 is `SHOWCASE_PORT` in `showcase/policy.ts` (preview, base URL, wait URL and the specs' origin); the sweep grid's 14.25rem is `--sweep-list-floor`; the install's `install.conf` is `sk_admin_install_conf` in `ops/lib/admin.sh`.
- The probe's text-size check (`offScaleText`) judges what it found in one read with no pause in it, instead of three re-checks (a text that left the page, whose size changed, whose parent's sizes changed) spread over the loop; a page that does not change during the pause gives the findings it gave (audit 10-7).
- The showcase's policy harness (`showcase/csp.ts`) leaves uncounted, while a picture is being taken, only the policy refusal of a style sheet or a style (every other message still counts, a script error or any other refusal fails the spec), and a round trip to the page, not a pause, ends that window. The audit's rebuild 05-12 (no picture asks Playwright for a style sheet) was wrong: in WebKit Playwright writes one for every picture whatever the picture asks (`shouldToggleStyleSheetToSyncAnimations`), and the nightly Browsers run of 2026-12-27 found 45 specs refused. Showcase only, never shipped.
- More game names out of the kit (audit of 2026-12-26, theme special, chain 3; no behaviour): the showcase's and the ops tests' fixtures use `demo` and `X-Demo-Proxy-Secret` (`showcase/standin.spec.ts` uses `X-Test-Secret`), the sweep's header screens are `Demo` and `DemoLong` (`PARTED_SCREENS` and the workflow's list together), the comments of `css/call.css`, `css/frames-base.css` and the probe say the rule and not the game, and `src/react/casesRequests.test.tsx` is gone: its tests are in `dockRequests.test.tsx` and `barControls.test.tsx`.
- Game names out of kit code (audit of 2026-12-26, theme special; comments only, no behaviour): `useScrollTabStop`, `steps` and `play` describe the rule and not the game that first met it; `showcase/cases.spec.ts` no longer carries a copy of Cases' own CSS rule and the test that showed it redundant (the kit's own brand rule is proved by the fold and Menu tests beside it).
- The two files of edge tests, `src/server/edges.test.ts` and `feedEdges.test.ts`, are folded into the test files of the modules they test (steps, return path, trust, identity name, TOTP, recovery codes, rate limiter, failure brake, open rounds, season feed and its reader): the same 46 tests with the same 142 assertions (audit 08-13; no code of the kit changes).
- The failure brake and the rate limiter share one bounded key map (`src/server/keyMap.ts`): the key cap, the forgetting of idle keys and the pacing of the scans are written once, and their behaviour is as it was; a `maxKeys` that is no whole number of at least 1 now says that the key cap is wrong, not the rule (audit 08-1, 08-2). The tests that spied on private methods read what a person sees of the brake and the limiter (08-12).
- The probe's row mark has one spelling (`rowMark` in `probeBase.ts`, read back by `playPlace`), a cut-text finding names its box by `plainName`, the sweep's first-rows check chooses its rows once, and the night's play windows take the sweep's sizes (audit 10-3, 10-4, 11-5). No result of the sweep changes, except that a box whose text has a line break no longer keeps its quoted text in a cut-text finding.
- More copies made one (audit 2026-12-26, theme copies, chain 3; no change of what any function returns or of the exported API): the random generator of the figure and of a showcase spec (`src/mulberry32.ts`, not exported), the frames' sandbox strings (`src/react/frameSandbox.ts`), the stand-in's session cookie (`SESSION_COOKIE`, `sessionCookieHeader`), the step icon address of the stand-in and the tests (`stepIconPath`), the identity header names in lower case, the reveal's share (`REVEAL_SHARE`, kept equal to `css/frames.css` by a test), the clean-up report of `compareFolder`, `BallTone` from `Season`, the database dump of the backup and of the admin's database step (`dump_database`), the ops tests' helpers (`ops/test/check.lib.sh`), the bar's text size in `css/bar.css`; in the showcase `openAt`, `openFitted` and `settledFit`, `addShippedCss`, `SAMPLE_STEPS`, and the result spec's container-query numbers (`showcase/resultQueries.ts`, held to `css/frames.css` by `tests/result-queries.test.ts`); in the tests `tests/fc.ts` and `tests/workflowText.ts`. Also one hook under `useDrawingBox` and `usePinFit` (`useWatchedBox`; `usePinFit` now renders no new state for an answer equal to the last), one call box under the call slot and the shared call (`CallBox`, `useSlotForm`; the frame is `CallViewFrame`, which with the chat frame takes its sandbox from `frameSandbox.ts`), the figure's aspect ratio from its view box (`figureAspect`) and the probe's token names (`tokenNames`). New tests: the Trivy image of the scan workflow equals the static workflow's, the dump's two failures, `REVEAL_SHARE`, the bar's one text-size rule.
- Copies made one (audit 2026-12-26, theme copies; no change of what any function returns): the size name `1280x720` (`sizeName` in `src/testing/screens.ts`, used by the sweep, its share and the compare capture), the rule for a game's name (`GAME_NAME` in `src/testing/gameConfig.ts`, used by `compareFolder`), the folder `dist-compare` (one constant in `src/testing/compareBase.ts`), the refusal reasons of `writeCheck` (one type), the wheelchair's shoe colour (`SHOE`); a test now compares the expression keys with their type, and two showcase specs take `THEMES` and `instantAfter` instead of a retyped list and instant.
- **Visible (owner decision of 2026-12-26, K265, audit 07-6):** the chat frame takes a change of the page's theme as a message, as the call frame does, instead of loading anew on a new address, so a theme switch no longer loses what the chat holds (a message being written, its place). `connectChat`'s `visible` is optional (none: no `visible` message), which is how a frame outside a dock gets the theme.
- Mechanisms of the audit of 2026-12-26 (no visible change): the CI workflow `scan-test.yml` is gone, its trigger is the `image` pattern of `ci.yml`'s `changes` call (01-16); the setup action takes an input `cache`, and the scheduled and manual workflows use it instead of three copied steps (01-19); one visually-hidden rule in `css/shell.css` for the five that were spread over four files (01-25); `sk_admin_remove_game` prunes the images through `sk_admin_prune` (03-3); `contrast.mjs` takes the backgrounds of the text tokens from `backgroundsOf` (04-9); the showcase specs share `report`, `measuring`, `settled` and `scrollerOf` (05-8, 05-9, 06-15); the chat link's reader is a table by message type, as the call link's (06-27); `sk-compare`'s signal handler reads the options of `compareCommand` (09-4).
- `admin restore` asks once, in the admin's one wording (`sk_admin_confirm`, "Type yes to go on:"), and passes `--yes` on to the backup script, which no longer asks a second time in its own words (`[y/N]`); the drill asks nothing (planner's decision on audit 03-5; ops tests added). The question now comes before the backup's own checks.
- One cut of a string to UTF-16 units (`src/server/cutUnits.ts`, not exported from the entry): `./identity` (a name of 24 and of 128 units) and `./openRounds` (a title and a kind) each had a copy of the rule (audit 08-10). No change of what comes out.
- **Visible change** (K262, owner decision of 2026-12-26): the placings' least height no longer counts the viewer's own row among its three rows. A list that must show three rows shows three rows of the other players plus the own row held at the edge where there is one (four rows reserved), and three where there is none: `--sk-places-min` (`usePlacingsFloor`) and a list's least rows (`watchLeastRows`) read it by one function, `shownEnd` (`src/leastRows.ts`), which replaces the placings' own `floorOf`; a move of the own row (`data-sk-own`) measures again. The pictures change only where the floor binds, by one row of room: the showcase's `boxed-list&own=5` and `own=2` on a phone (375 x 667, 390 x 844), where the placings gain 18 to 44 px from the reveal above them. Tests: `src/leastRows.test.ts`, `src/react/usePlacingsFloor.test.tsx`, `showcase/ownRoom.spec.ts`.
- Audit of the prototype's own files, rest (`docs/audit/SIMPLER-PROTO-2026-12-26.md`, owner order of 2026-12-26, no visible change): the shared call tells its view it is in sight where the live call changes (`ready`, `ended`) and nowhere else; the showcase routes its screens by one table; the event names `sk-fit-page` and `sk-root-font` are constants beside `sk-draw` and `sk-refit` (`src/refit.ts`) that sender and listener both use; `css/frames.css` no longer imports `scrollbars.css` a second time and the own row's gap has no fallback; `DOCK_NEED`, `DOCKED_MAIN` and `VISIBLE_HEIGHT` are in `src/dockRoom.ts` for the docked screen and the sheet; `TARGET_PX` is the probe's one 44 px; the placings' three rows, the fit's step and a half, the branch ref and the window's height in a test are named. Tests: cleanup in `afterEach` instead of at the end of a body, one case for each reason to fit again, the fonts and the least rows' observer are asserted, the page's slot rule is read from `css/fit.css`, `wholeCount.test.ts` is `sweepFloorsCount.test.ts`, `pageFit.spec.ts` waits by polling and `resultBox.spec.ts` has a flag in its table. Headers and docs say what is true (`css/scroll-box.css`, `index.ts`, `playCompare.ts`, `sweepFloors.ts`, `MenuFold.tsx`, `showcase/main.tsx`, `showcase/shipped.ts`, the tests' headers; `docs/tools/sk-compare.md` marks the parts that are not on the prototype; DECISIONS marks the sign's decisions; BACKLOG 260 and OPEN 262 to 265 are written); `mutation.yml` names files that exist.
- Prototype (K261, owner order of 2026-12-26, rework piece 4): one call frame (`src/react/CallViewFrame.tsx`) for the chat's call view and the shared call, with `sandbox` and `allow` written once (the unit test pins both frames' attributes); `FLOORS.row` is the one source of the row floor (`src/sheetLeast.ts` read its own copy of 22 px); `styleOver` (`src/styleOver.ts`) is the one way to set `!important` inline styles for a reading and put them back (`fitMeasure` and `sheetLeast` had one each); `ScrollBox` no longer sets `data-sk-least-rows` (no game and no website reads it: searched on GitHub); the sweep reads the reveal's floor from the page (`--sk-reveal-floor`) instead of copying 4 rem; the showcase's `cases-header` screen is `role-header`, its fixture generic.
- Prototype (K261, rework of 2026-12-26): in the phone view the docked screen's result frame stands together (`css/frames.css`): the frame's rows are `auto` and its room goes after the last part, not between the first part and "Standings follow here" (the first part, now as high as its content, had left a `1fr` row of about 140 px under it; master stretched the card instead). The desktop docked screen is not touched.
- Prototype (K261, owner order of 2026-12-26): the fonts are heard in one place (`whenFonts`, `src/refit.ts`): one `loadingdone` listener while anyone waits, instead of one for the fit and one for each redo of `afterFit`. The header of `src/refit.ts` is true again (it named `scrollMore` and `foldHeadings`, which are gone).
- Prototype (K261, owner order of 2026-12-26): the page's fit reaches the bars one way (`src/fitPage.ts`): `data-sk-fit-page` on `<html>` for scripts and `--sk-fit-page` in the kit's own rule for the bars, written through the CSS object model. The constructed sheet and the property on `<html>` that stood in where that rule cannot be read are removed: there (a kit sheet of another origin) the bars do not grow.
- Prototype (K261, owner order of 2026-12-26): the fit's search is one search (`src/fitSettle.ts`). It had two: an aimed one for six readings and then halving. Now every reading is aimed at where the content would use exactly its room, kept inside the open range between the largest scale that fitted and the smallest that did not, and the middle of what is open is taken where aims creep (two in a row within a step of the scale just read: a content that does not follow the scale, as a width at its limit) or, with both ends known, an aim did not halve the range (at most 20 readings). The answer is the same (the largest scale on the grid that fits). `nextScale`, exported but used by no game and not by the search, is removed.
- Prototype rework (K256 to K258): a list counts toward the fit with its least rows only, and a screen grows above 1 only while every row of its lists shows; a page that scrolls shows every row of its lists; the own row keeps a game's highlight (zero-specificity default ground); the foot shadow is taller and darker (22 px, 45 % of the ground colour).
- Prototype (K261, owner order of 2026-12-25): no game builds a hidden copy of the own row any more (Mini Games and Bingo removed theirs), so `css/scroll-box.css` has no rule or exception for `data-sk-own-pin`; the row in the list is the one row.
- Prototype (K261, owner order of 2026-12-25): the box the fit turns into a screen's scroller no longer takes the list class `sk-scroll-box` (`markFit`, `src/fitScroll.ts`): it has its own mark, `data-sk-fit="scroll"` (`css/fit.css`, `css/scrollbars.css`). The phone page's list rule selects lists only, so the exception of 131ade1 (a fitted root named in the selector) is gone.
- Prototype (K261, owner order of 2026-12-25): one tolerance in `src/fitMeasure.ts`. The room is read as the fraction layout gives it (rect less borders and scrollbar), not as the whole number `clientHeight` and `clientWidth` round to, and a measurement fits if it is within `TOLERANCE_PX` (0.05) of it, on both axes, in `limitOf` only; the same tolerance names a part flush with the box's edge. `ROUNDING_PX`, `FLUSH_PX`, `steadied` (268eca1) and the pixel added in `heightRoom`, the width room and `collapsed` are gone.
- Prototype (K259): `src/fitParts.ts` is deleted and `src/fitMeasure.ts` reduced; its unit tests are new.
- Prototype (K260): the fit's search starts at the last scale and aims by the last two readings; `src/leastRows.ts` reads the first lines only, renews all lists of a screen in one pass (`renewLeast`, replaces the `sk-least` event) and observes the box, not each row.
- Prototype (K260): the fit's search ends at the ceiling itself where no scale ever failed (it reported one step under it), and `showcase/shipped.ts` lists `dist/leastRows.js` for the script. Cost on a 400-tile board after the round: longest main-thread task 2.93 s (v0.67.6) to 1.3–1.9 s; still over a second. Tests for the sweep's floor count, the root-font gauge, the bars' frames, `markFit`, the page's fit and the capture's walk keep branch coverage at 95 %.
- Prototype (K260, piece 1b): the round-end freeze on a 400-tile board. Measured: a fitting probed three scales and each probe laid the screen out about nine times (every list was read after its neighbour's writes, and a `scrollTop` read after each write); a spurious window resize told the fit again. Now the lists are renewed in steps that only read or only write over all of them (`renewLeast`), where a box is scrolled is noted by its scroll events (`trackScroll`, `scrollOf`), the first reading that fits is followed by the step above it (two readings for a settled screen), and the view listeners hear a change of the view or a mark only. Longest main-thread task after the round: 2.93 s (v0.67.6), 1.88 s (before), 0.45 s now; a refit of the settled screen 360 ms to 175 ms.
- Prototype (K261): the sticky own row is held 3 px (`--sk-own-gap`) inside the box's edge and its rounded corners and that gap are painted on the list ground, so the rows scrolling under it no longer show through (measured at 390 px, 100/130/150 % text: no overlap with the dock). The foot shadow is drawn over the rows (the last child of the box, faded by the view of the box's last child, see the entry on the padding below) and does not inherit its height; `measure` judges a box taller than its scroller by the scroller; the sticky own row has an opaque ground (`--sk-list-ground`), so no row shows through; the lists of the phone page (no fitted screen around them) show every row.
- The fit is simple: it reads the content once per scale and takes the largest scale between the floor and the ceiling (`settle`); where the content is over at the floor the lists are read at their least rows, and only if it is still over does the whole box scroll. Otherwise the lists scroll inside their boxes and the screen stays still.
- A list that goes on shows a soft shadow at its foot (`css/scroll-box.css`, the last child of the box, faded by a view timeline), and the viewer's own row (`data-sk-own`) is `position: sticky` at its edge.
- `leastRows` writes the part's `min-height` and nothing else.
- The docked screen's need (`--sk-dock-need`) and the open sheet's least height (`--sk-sheet-need`) read edges, box model and the height seen from one place (`src/dockRoom.ts`); the kit's sheet no longer names a game in its comments. The two keep their own reckoning of what the content above the dock holds to (merging would change the published values).
- Audit of the prototype's own files (`docs/audit/SIMPLER-PROTO-2026-12-26.md`), first fixes: fonts are heard in one place (`whenFonts` also calls its redo once when `ready` settles, and `useLeastRows` and the fit use it, so a late `ready` no longer writes after the placings box is gone); the fit's two list-reading rules in `css/fit.css` are one rule; `fitMeasure` and `leastRows` read lengths with `px`, `leastRows` takes its rows' selector from `placingRows`; the unused `settle` re-export and `Fitting.wide` are gone; two axe screens that no longer exist are off the list. Comments and headers no longer name a game or describe the removed "More below" sign, `useScrollHint`, `scrollMore` or `fitFollow` as present; the stale figures of this section are corrected.
- The call slot's form (collapsed, window height) is one hook, `useSlotForm`, for the chat's own slot and the shared call's; headers of `viewMarks`, `useResultBox` and `MenuFold` say why the view's marks are script, why the result's height is not the fit's and why the menu is not a native popover.

### Fixed

- The viewer's own table row shows no hairline at its column edges (K296, kit fault KF-23, Mini Games' standings, 1279 x 663 at 1.5): the row's fill (the card's wash over the list ground) was a `background` of the `tr`, which the browser draws cell by cell, each cell anti-aliased to its own edge; at a column edge that lies at a fraction of a device pixel the two cells covered that pixel 24 % and 76 %, together 82 %, so 18 % of what lies under the row (the rows that scroll under it, the page) showed there as a one-pixel line. The fill is now the row's own `box-shadow` (two inset shadows: the wash over the ground, one box for the whole row), with the game's `--sk-own-shadow` on top. A game's look of the table row that is a `background` of the `tr` would lie under that fill: it is given as `--sk-own-shadow` (docs/ADOPT-v0.68.0.md). `showcase/tableOwn.spec.ts` (separate and collapsed borders, held at the head and at the foot, 1279 x 663 and 1280 x 630, six scales, Chromium, Firefox and WebKit; fails on 23b3ec6).
- A held own table row lets nothing of the next row show under its lower edge (K301, kit fault KF-25, Mini Games' Bomb Defusal result, 1279 x 663 at 1.5): the row was held flush with the box's edge with no plate, but the box clips at a whole device pixel, so at a fraction of one the last device row of the box was part gap and the next row showed in it as a strip. A table row now has the plate every held own row has (one px of the list's ground round its box, only while the kit marks it `data-sk-own-held`; `css/scroll-box.css`), in separate and in collapsed borders. `showcase/tableOwn.spec.ts` reads the gap rows too (fails on 23b3ec6). Nothing for a game to do.
- The own row is marked and plated wherever it is held, not only where its kit box scrolls (K302, kit fault KF-26, Mini Games' Guess The Number ranking on its docked round page, 412 x 915 at 2.625): the phone's every-row rule opens the kit box (`overflow: visible`), the row stays `position: sticky` against the scroller around it, and `src/react/ownHeld.ts` read the box's own scroll position, so the row was never marked `data-sk-own-held`, the plate stayed `0 0 0 0` and the next row's rank digit showed through its rounded corner. The kit now reads the scroller the row is held against (the nearest ancestor from the box up that is not `overflow: visible`, else the page; the body's overflow is the page's), listens to every scroll that holds the box (capture on the document) and to the window's resize, and where that scroller is not the box sets `--sk-own-held-top` and `--sk-own-held-foot` on the row itself (the box's own scroll-driven numbers read 0 there). A game's own scroller around a kit list stays supported. `showcase/ownOpened.spec.ts` (`?screen=own-opened`: a game's container and the docked main, six scales, held at the head and the foot; fails on 23b3ec6). Nothing for a game to do.
- The held own row's plate covers the four corners of the row plus its gap, for a rounded row too (K303, kit fault KF-27, the round-4 pictures and Mini Games' Guess The Number ranking at 412 x 915 at 2.625): the plate was a ring of the row's own shape, so its outer corners were rounded and about 4 x 2 css px of the square corner stayed bare at a radius of 10 px (a neighbour row's glyph fragments showed there). Two more shadows of the ring, moved sideways by the row's corner (`--sk-own-corner`, which `src/react/ownHeld.ts` reads from the row's computed rounding), put the corners on a flat edge; no pseudo-element, the row keeps its own look. Its first form lay over the box's padding sideways by the row's corner, in the ground colour, and was rebuilt in round 6 (K305, KF-29). `showcase/ownCorners.ts` reads every device pixel of the four corner areas (`showcase/ownOpened.spec.ts`, `showcase/ownHeld.spec.ts`: square, 10 px and 16 px rounded, six scales; fails on ecaf574 in all rounded cases). Nothing for a game to do.
- The held own row's plate no longer reaches past the sides of the row (K305, kit fault KF-29, caused by K303; Mini Games' Guess The Number phone ranking at 412 x 915 at 2.625 with a 16 px root font, 14 px rows): the two sideways copies of the ring painted the list's ground up to the row's corner (14 px) further out, 2 css px into the game's dark frame beside the list, held at the foot and at the head. The corners are now covered by shadows with square corners (a spread of minus the row's corner, `--sk-own-corner`, makes the row's shadow a rectangle drawn in by it), three at each corner, moved to lie with their outer corner in the corner of the row plus its gap: all inside that rectangle, so the plate reaches the gap plus 1 px past the row at every side and hides nothing of a neighbour row past the gap. A row covers its corners fully while its height is at least a third of seven times its corner plus a third of the reach (a 40 px row with a corner of 16 px is inside it) and its width at least three times its corner plus the reach. `showcase/ownCorners.ts` `expectSidesKept` reads the first device pixel past the reach on both sides at the row's top, middle and foot (`showcase/ownOpened.spec.ts`, `showcase/ownHeld.spec.ts`: square, 10, 14 and 16 px, six scales; fails on f71f832 in all 144 rounded cases). Nothing for a game to do; a game does not widen its padding.
- A folded header is measured again whenever the page's fit is announced settled, whatever its size (K297, KF-24; `useHeaderFold`; taken from `next/v0.69.0` into this version because the Browsers run on the round-4 head failed on it): a fold made while the fit was still on its way kept a folded header folded at 1536 x 768 in WebKit on CI (`showcase/cases.spec.ts:76`, once), since a folded header's box does not change with the unfolded layout it was measured for.
- The foot shadow lies only on lists (K271, owner decision of 2026-12-27): the help panel's body is running text and lay as a grey band over a heading ("Controls" at 1280x630). Its body is `.sk-help-body`, a box of its own with the thin scrollbar and no `sk-scroll-box` class (the class of a list); `HelpPanel` no longer uses `ScrollBox`. Lists keep their shadow as before. `dist/` is rebuilt.
- The command guard's gaps are closed (K273, owner decision of 2026-12-27; `.claude/hooks/`, no change to `src/`): a reading command (cat, head, tail, less, type, Get-Content, grep, rg, sed, cp and the like, also in a pipe, a substitution, a shell string, PowerShell or as `< .env`) given a `.env` file is blocked, `.env.example` stays readable (new `envRead.mjs`); a git `-c`, `--config-env`, a `git config` of a key that is not harmless, and the options that name a program (`--exec`, `--upload-pack`, `--receive-pack`, `--extcmd`, `rebase -x`, `submodule foreach`, `bisect run`) are blocked; a long option given by an abbreviation (`sort --out`, `git diff --outp`), a brace list that makes an option (`find -{delete,}`) and a `$'-o'` word no longer hide an option from the read-only list; a wrapper's options no longer hide the command (`env -i git push --force`, `sudo -u x git push -f`, `nice -n 5 git worktree add x`, audit 01-1), and a command string or substitution nested more than three deep is blocked as unreadable instead of passing (01-2). Tests in `tests/command-guard-secrets.test.ts`.
- Comments, headers and docs made true, second part (audit of 2026-12-26, theme docs; no behaviour change): 25 more stale statements in workflow, CSS, spec and source headers, `docs/DELIVERY.md` (three peers, the `"files"` list once, no dangling HANDBOOK section names, the release sections of v0.64.0 to v0.64.6 oldest first), HOW-TO-CHECK, SHOWCASE, the archive of decisions (K124 to K135 in order, two removed files named as removed) and the concept pages (status lines). `dist/` is rebuilt for the header comments only.
- Comments, headers and docs made true (audit of 2026-12-26, theme docs; no code changes): 31 stale or wrong statements, among them wrong paths (`docs/templates/sweep.yml`, the real pin spec files), a missing section pointer (`sk-compare.md` "A held clock", HANDBOOK "Ports and folders of a game"), two pnpm versions named for one pin, an `OPERATIONS.md` table row with four cells, `Used by` and `Depends on` lists that missed their modules, a doc comment above the wrong member in `websiteStandIn.ts`, a stack of two comments on `DevStubOptions`, the three defaults of the preview, and the "two years ahead" of a stand-in contract that is 100 days.
- **`ScrollBox` with a `boxRef` from `useScrollTabStop` leaked its observers** (found by the leak test when it came to hold every export, audit 07-11): `ScrollBox` took what the caller's ref callback gave back and dropped it, and React 19 does not call a ref callback with `null` once it has returned a release, so the ResizeObserver, the MutationObserver and the scroll listener of the tab stop stayed on a box that was gone (the help panel was the first part to show it). `ScrollBox` now returns one release that calls both the least-rows hook's and the caller's, and sets an object ref back to `null`. `tests/leakParts.tsx` holds a row for each of the base blocks, `HelpPanel` among them.
- The release workflow builds with a pinned QEMU installer and a pinned BuildKit (tag and digest, in the job's `env`, read by Renovate like the other images) instead of `binfmt:latest` and a floating BuildKit (audit 01-14).
- The two cosign checksums in `ops/lib/image.sh` are those of cosign 3.1.7 (the version bump had changed the version only, so the installer refused its download; found in the security pass for v0.67.0 to v0.67.6).
- `testersOnlyWatcher.current()` made a call that came while the first read of the feed was still on its way wait for that read; it used to answer `false` (everyone admitted) from the empty state (audit 09-1).
- The backup restore refuses a link or a folder under a name it knows (`db.dump`, `secret-*`, `vol-*.tar`), not only an unknown name (audit 03-1).
- The preview's "Coming soon" switch (testing stand-in) answers 403 unless the request's Host is this machine's own name, so a name that resolves to 127.0.0.1 no longer passes with a matching Origin (audit 11-7).
- The comment at `CALL_SANDBOX` (`src/react/CallViewFrame.tsx`) says `allow-scripts` with `allow-same-origin` lets a same-origin frame lift its sandbox (audit 07-17).
- **`guardedFetch` sends a binary body** (website audit 24-1): a body that was no string was dropped, so web-push's encrypted `Buffer` never arrived and the request hung until its timeout. A `Uint8Array` (a `Buffer` is one) is sent whole, text still works, and any other kind of body (`URLSearchParams`, `Blob`, a stream) is refused with a `FetchRefused` instead of being dropped.
- **`createApiClient` has a timeout** (BACKLOG 261): every call carries an `AbortSignal` of 10 000 ms by default, `timeoutMs` on the client (or on one call) overrides it, and a call that gets no answer in time, the body included, fails as `ApiError` with status 0 and code `NO_ANSWER`, like any call without an answer. A game that had its own timer can drop it; a long upload sets a longer `timeoutMs`.
- Prototype (K261, found in the picture pairs of 2026-12-26, master against prototype): the result's placings box has no `gap` (`css/frames-base.css`); the space between its header and its rows is a margin. The foot shadow is the last item of that grid and takes no room, but the 8 px gap before it stood under the last row: every placings box, and so every result card on a desktop, was 8 px higher than its rows (measured in Chromium at 1280 x 720: box 97 px, master 89, now 89).
- Prototype (K261, found taking the showcase's pictures): the page's fit is taken off when the screen's box no longer fills the page (`publishFit`, `src/fitPage.ts`). It was kept while the scale stayed the same, so a window that had been taller once (the capture of a whole page is one) left the bars at the scale of the tall window; two pictures of one page differed by the bars' size, with the capture and the refit racing. Now the bars follow the page as it is.
- Prototype (K261, found by the kit's showcase job): the sweep's look at a result's first part (`resultLines`, `partFacts.page`, `src/testing/sweepResult.ts`) finds nothing where the part stands in the phone's page (the docked main that scrolls, every row shown): the part is as high as its content there, as the phone-page result rule above has it. The rule "ends inside its screen where head, reveal floor and three rows fit" is for a part held to a box's height.
- Prototype (K261, found by Bingo's e2e in CI: "still moving after 5 s: ul.waiting-players"): `motionEnded` (`src/testing/sweepMotion.ts`) no longer waits for an animation that has no timeline. The foot shadow of a scroll box with no child, or whose last child is not shown, names a view timeline that nothing provides (`animation-timeline: --sk-foot`): the animation stays pending for ever and never moves. Measured in Chromium: an empty box and a box whose last child is `display: none` have `timeline === null`, a box with a shown last child a `ViewTimeline`.
- Prototype (K261, found by the kit's own showcase job in CI): the result's first part in the phone page (`html[data-sk-view='phone']` inside the docked main, `css/frames.css`) is as high as its content, with `auto` rows, wrapped in the game's `<main>` or not. Its reveal and placings no longer scroll in boxes of their own there (the phone-page list rule), and the part still held to the box's height (`--sk-result-box`) and to floors and shares of it let the two run over each other (`wrapped-*`, `long-*-docked` screens at 16 px). The showcase's specs follow the prototype: `giveWay.spec.ts` is removed (the give-way is gone), `pageFit.spec.ts` and `plain.spec.ts` no longer expect the removed "More below" sign (`data-sk-more`), `resultBox.spec.ts` bounds only the boxed screens.
- Prototype (K261, found by Mind Games' e2e in CI, journeys 38 and 45): the list that ends an area (`.sk-list-area > .sk-list-rest`, `css/scroll-box.css`) has its size contained again (`contain: size`, as in v0.67.6; the prototype's first commit dropped it). Without it the rows of the list counted toward the area's height, and on a phone with a long log the stage above it was squeezed to a sliver of 60 px (the cards could not be clicked). Measured: journey 45 failed with the kit before, passes with it.
- Prototype (K261): one rule for the own row's shadow band (the foot shadow's gradient over the rows above it): it is seen only where the held row covers list content above it inside the same scroll box. The box clips it, and a list that is part of the phone's page does not clip, so it has none there (`css/scroll-box.css`); it had lain over the list's caption (Seasonal Target and Mini Games rankings on a phone). It replaces three exceptions that were tried one after the other (first child, after a hidden copy, phone-page lists).
- Prototype (K261): the foot shadow's view timeline (the box's last child, so the box's bottom padding takes nothing from the fade) reaches far above the box (`view-timeline-inset`), so a box whose last child is taller than the box shows the shadow at the top too. Without it the shadow was off there (Bingo's final placement, found in the final pictures; the same for a single child that overflows by less than the box). Measured in Chromium: tall child 1 to 0, a 15 px overflow 0.68 at the top, padding only 0, rows with padding 1 to 0.
- Prototype (K261, found in the final pictures): the own row's top offset is `var(--sk-own-top, var(--sk-own-gap))` (the `3px` fallback is gone: `:root` always sets `--sk-own-gap`). A table whose head is held at the top edge sets `--sk-own-top` on its rows to the head's height; a row held at the top covered that head (Mini Games' standings table).
- Prototype (K261, found in the final pictures): a viewer's own table row (`tr[data-sk-own]`) is held flush with the box's edge (`--sk-own-gap: 0px`). A table row has no plate to paint the 3 px gap, so the rows scrolling under it showed through there as a sliver of cut text (Mini Games' standings tables).
- Prototype (K261, owner order of 2026-12-25): the foot shadow ignores a box's bottom padding. It is faded by the view of the box's last child (`view-timeline: --sk-foot`, scoped by the box) instead of the box's scroll position, so a scroll that only the padding makes (Cases' sign-in card at 1280 x 630: content 270 px, 6 px padding, the shadow at 27 %) shows no shadow; at the end of a real overflow the shadow is gone as before (`css/scroll-box.css`, measured in Chromium at 0 px, 6 px and 15 px of padding-only or real overflow).
- Prototype (K261): the own row's ground plate (corners and gap) reaches 1 px beyond the gap (`css/scroll-box.css`): at a fractional scale (1.5) the box's last device pixel row is part gap, and the next row's hairline showed there (Bingo, 1279 x 663).
- Prototype (K260, piece 1b, corrected): `watchView` listeners hear every resize again, with a second argument that says whether the view or a mark changed by it (`src/viewMarks.ts`); only the fit (`src/fit.ts`) skips a resize that changes neither. Piece 1b had filtered for every listener, so the header's fold and the chat sheet no longer decided again at a new width (`src/react/headerFold.test.tsx`, two tests, failed from 1ff7932 on; found by the end-of-run full suite).
- Prototype (K261): a box as high as its content has its margin of rounding back (first as `steadied`, now the one tolerance of the entry above): where the room is the box's own height, nothing scrolls in it and the content is within a pixel of it, the content's fraction over the box's whole-pixel client height (242.23 against 242) was read as "over" at every scale, so the Cases start card on a 390 px phone went to the floor 0.6 with 160 px of the page unused; it now fits at the ceiling as v0.67.6 showed it.
- Prototype (K261): the room of a box skips an ancestor that has no box of its own (`display: contents`, as Cases' start page has around the start card): its height of 0 was read as "no room", so the card was never judged over, stayed at the ceiling and was cut (Cases, start page at 1280 x 630 and 1279 x 663).
- Prototype (K261): the rule that shows every row of a list on the phone page (`css/scroll-box.css`, from 0289f71) no longer takes a fitted screen's own scroller for a list. A fitted root that scrolls at its floor is a `sk-scroll-box`, and the rule gave it `flex: none; height: auto; min-height: 0`: Mind Games' table (899 x 700, 320 x 568) was as high as its content (327 px in a stage of 301 px) and lay over the info line and the log below it. Measured: the table's box 130 to 457 px in a stage that ends at 365; with the fix it is as high as its game's rule says (v0.67.6: 234 px).
- The result frame's reveal content (`.sk-result-reveal > *`, `css/frames-base.css`) is `flex: 1 1 auto`, not `flex: 1` (a basis of 0%): in a box with no height of its own, as the first part's is where it grows with its content, WebKit took the basis for 0 and the content (30 lines) stood 1000 px over the part's end, in Safari at a 32 px root font (found by the nightly Browsers run of 2026-12-27, `resultBox.spec.ts` wrapped-list at 1280x720 and 1024x600). Chromium and Firefox were unchanged and are unchanged.
- The fit's proof (`showcase/fitGuarantee.spec.ts`, nightly Sweep of 2026-12-27) no longer expects the scrolling box to carry the list class `sk-scroll-box`: since the prototype it carries its own mark `data-sk-fit="scroll"` and no list class (`css/fit.css`), which the spec now asks. Five more specs of `showcase/fitGuaranteeGrid.spec.ts` failed since the prototype (BACKLOG 277, closed): the two `&squeeze` specs and their test screen are removed (their only subject was the natural height of a squeezed part, which K259 removed), and the three `&short` specs prove the guarantee itself: the page fits, the box shows every part whole, no text under the floor, nothing cut off.
- The foot shadow takes no room in its box, a row gap included (K275, kit fault KF-1 found by the games' v0.68.0 adoptions): it was a sticky last child, so a flex or grid box with a row gap got one gap more scroll height than its rows (flex, gap 6 px: scrollHeight 136 against clientHeight 131 where the rows fill the box) and scrolled, with the shadow showing, though every row was in sight; its negative margin cancelled its own height and not the gap. It is now the box's `::after` out of the flow (`position: fixed`, anchored to its own box, `css/scroll-box.css`): it has no place in a flex or grid and no gap. A game re-takes `dist/` and changes nothing. `showcase/footShadow.spec.ts` fails on the sticky child and passes on this.
- A list that shows every row is as high as its rows (K277, kit fault KF-3): two rules made a list show every row (`css/fit.css`: a screen that scrolls as a whole and the fit's whole reading; `css/scroll-box.css`: a list on the phone's page), and neither undid the size containment (`contain: size`) that `.sk-list-area > .sk-list-rest` gives its list, so in a fitted root at its floor the list measured 0 px and its rows stood over the panel below it (a result at 1024x600 in a game's host, a pre-picks list in another). It is now one rule in `css/scroll-box.css` for the three cases, which also sets `contain: none`; the copy in `css/fit.css` is gone. `showcase/listShown.spec.ts` (list height 0 on the old rules, 96 now) and the pin in `tests/fit-guarantee-css.test.ts`. A game re-takes `dist/` and changes nothing.
- A list's least height counts the own row's room once (K278, kit fault KF-4): `ownRoom` (`src/leastRows.ts`) took the own row to stand among the lines read only where it came before the last row read in the document, so an own row that stands on a line read but follows the last row read in the document (a grid filled by columns) got its room added again (a result of 4 players at 1024x600 in a game's host: least height 159 px instead of 135, the root `data-sk-fit="scroll"` instead of fitting at 0.7). It now stands among the lines read where it comes before the last row read in the document or lies on the very line of a row read, the row being read where it lies in the flow and not where a sticky hold draws it. K261 stays as decided (three rows of the others and the held own row). `src/leastRows.test.ts` (176 px on the old reading, 142 now). `dist/` is rebuilt; a game re-takes it and changes nothing.
- A root whose box leaves it no room is over, not undecided (K279, kit fault KF-5): `measure` (`src/fitMeasure.ts`) called a box collapsed only where its own height was at most 0.05 px; where the box that clips it left it none (the box lies below the top of the box that clips it, `heightRoom` is 0) its room was 0 with no flag, `share` took the height axis as no decision and the width alone decided, so the scale climbed to the ceiling (a round at 320x568 with the chat sheet open, standalone: 556 px of content clipped into 32 px at 1.5, after `sk-refit` too). A box with no room while content stands in it is now over, whichever of the two leaves it none. `src/fitMeasure.test.ts` (`{ used: 100, room: 400 }` on the old reading, `room: 0, collapsed` now). `dist/` is rebuilt; a game re-takes it and changes nothing.
- `ROOT_FONT_EVENT` is exported (K280, kit fault KF-6): the name of the event that tells the page its root font was set (`'sk-root-font'`, `detail.fontSize` in px) was a constant inside the kit (`src/refit.ts`, used by `viewMarks`, the sweep and the capture) that no entry exported, so games copied the string (`e2e/windows.ts` of Cases, `useComposition.ts` of Mini Games). It is exported from `@seasonal/kit` and from `@seasonal/kit/testing`; the value is unchanged. `src/testing/index.test.ts` (undefined from both entries before). A game replaces its copy with the import; nothing else changes. `dist/` is rebuilt.
- The testing tools wait for the fit (K281, kit fault KF-7): `settle` and the one wait behind the sweep, the capture, the compare tool and the probe (`motionEnded`, `src/testing/sweepMotion.ts`) waited for animations and a quiet moment only; `data-sk-fit-scale` is set at the first fit and stays, and the fit's own hook (`afterFit`) was not visible to them, so a look straight after `setViewportSize` could catch the screen while the fit still laid it out again (a game's Sweep found two findings at 1279x663 and 1024x600 that did not come back locally). The fit now sets one signal, `data-sk-fit-pending` (`FIT_PENDING`, `src/refit.ts`): the fitted root carries it from the call for a fitting until the last fitting of the chain has run (`src/fit.ts`), and a list that measures itself carries it from the call for its measure until it has run (`src/leastRows.ts`). Each look of `motionEnded` first waits for the next rendering, where a resize or a change of content reaches the fit's observers (an observer of its own, delivered after the fit's), then counts a page with the mark as still moving; at the limit it names "the fit". No fixed time. `src/testing/sweepMotion.test.ts`, `src/fit.test.ts` and `src/leastRows.test.ts` fail without it; `showcase/fitSettled.spec.ts` sees the mark in Chromium. `dist/` is rebuilt; a game changes nothing.
- The own row's plate shows only while the row is held at an edge (K282, after the review of the pictures of KF-1 to KF-7): the shadow band over the row above the viewer's own row and the plate that paints its corners and gap (`css/scroll-box.css`, the row's `::before` and `::after`) faded by the box's scroll position alone, so a row that stood at its own place in the middle of a scrolling list (content lies below) still laid a grey band over the row above it (the showcase's `least-columns`). They are now shown by the held numbers of K276 and, where the browser has scroll-state queries, only while the row is `stuck` at the edge (the row is a `scroll-state` container); the scroll-driven animations of the two are gone. A browser without scroll-state queries keeps the numbers alone. `showcase/ownRow.spec.ts` fails on the old rules (opacity 1 where 0 is expected). A game re-takes `css/scroll-box.css` and changes nothing.
- The probe does not judge a part while it is entering (K283, kit fault KF-8): a part that slid in while it faded in (Cases' owner plaque) was flagged as cut and past the window from its first frame to about 200 ms, when the Played match sampled it in play (`shown`, `src/testing/probeBase.ts`, counted any opacity above 0 as shown). `shown` now says no for a part whose own or an ancestor's animation or transition runs and ends; the list of such motion is the one the wait for rest uses (`stillRunning`, moved into `probeBase.ts` and run in the page by both), not a second one. A part that stays half-transparent or outside for good is still judged. `src/testing/probeEntering.test.ts` fails without it. A game re-pins and changes nothing.
- The foot shadow lies in its box's layer (K285, kit fault KF-10, rebuilds K275): the shadow (the box's `::after`, `position: fixed`, `z-index: 1`) was painted over a dock that overlaps the box's foot, as it was in the page's stacking context. `.sk-scroll-box` is now `isolation: isolate`; the shadow stays out of the flow, so a row gap that fits still never scrolls. `showcase/footShadow.spec.ts` (`#under-box`).
- The fitting runs with the transitions inside the root off (K286, kit fault KF-11): a `transition` on a size that follows `--fit` (padding, gap, text size, a width) was not at its new value when the fit read it, so every reading saw the size of the scale before and the fit settled on a scale at which the content, once the transition had run, was over its box (Seasonal Cases' start card as players joined: 7 px; 7 to 196 px in the rebuilt case), and the same state fitted again gave another scale. `settle` marks the root `data-sk-fitting` for the fitting, `css/fit.css` switches the transitions inside it off, and the style is read once before the mark goes. `showcase/fitGrowth.spec.ts`, `src/fitSettle.test.ts`.
- One notion of "moving" for a part, and a part in motion is not judged (K287, kit fault KF-12, completes K283): the probe judged parts that were still moving by a motion `stillRunning` does not list (Cases' owner badge, driven by a script, as lying over the case numbers; 123 findings marked `moving: true`). `inMotion` (`src/testing/probeBase.ts`) is the one notion for the probe, the sweep and the played match: an animation or transition that ends on the part or an ancestor, `data-sk-motion` on it or an ancestor, or a box not where the pass noted it a moment before (`noteBoxes`, `forgetBoxes`); `shown` is no for such a part, so no rule judges it. A part that stays over another at rest is still judged. `showcase/probeMoving.spec.ts`, `src/testing/probeEntering.test.ts`.
- `settle` accepts that the caller holds the page's clock (K288, kit fault KF-13): since K281 it waits for `data-sk-fit-pending` to clear, which needs a frame that a held clock (`page.clock.pauseAt`) never gives, so every wait ended "still moving after 5 s: the fit". `settle(page, meant, { heldClock: true })` (also `setTheme`'s last argument) advances the held clock one frame at a time while the fit is on its way, within the same limit; without the option it behaves as before and its error names the held clock and the option. `showcase/settleHeld.spec.ts`, `docs/tools/sk-compare.md`.
- The kit draws the focus ring of the scroll boxes it makes Tab stops (K291, kit fault KF-17, Bingo): `useScrollTabStop` marks the box `data-sk-scroll-stop` while it is a stop, and `css/shell.css` rings it and a scrolling ancestor's stop (`data-sk-ancestor-stop`) on keyboard focus only, 1 px of `--sk-focus-ring` inside the edge (`outline-offset: -1px`); a click gives no ring. A game removes its own ring for kit scroll boxes. `showcase/focusRing.spec.ts`.
- The held own row keeps its own look to its last device row (K292, kit fault KF-18, Bingo): the kit marks the row `data-sk-own-held` while it is held at an edge (`src/react/ownHeld.ts`, run by `ScrollBox` and `useScrollTabStop`), and the plate over its neighbours is the row's own `box-shadow` in the ground colour, spread by the gap and 1 px, instead of a pseudo-element laid over the row (`--sk-own-lap` is gone). The mark's value is the edge, `top` or `foot`; the band over the rows above is off at `top`, which a browser with no scroll-state query (Firefox) needs. A game gives the shadow of its own row as `--sk-own-shadow` (an inset bar), which the kit composes with the plate; a `box-shadow` of the game on the own row is replaced. `showcase/ownHeldLook.spec.ts`.
- The foot shadow is clipped by the scrolling ancestors of its box (K294, kit fault KF-20, Cases): it is `position: absolute` instead of `fixed`, so it no longer lies over a docked chat under the column's edge. `showcase/dockFoot.spec.ts`.
- `--sk-list-shadow-height` set on a box reaches its shadow and its own row's band (K295, kit fault KF-21, Cases): `0px` takes the shadow off; a list nested in the box keeps its own. `showcase/shadowHeight.spec.ts`.
- Two fitted roots on one page no longer refit each other without end, and a fitted card is no longer left over its box (K293, kit faults KF-19 and KF-22, Cases; one cause): a list's least height (`min-height` of a part) stood at the scale of the fit's last reading, not at the one it settled at, and the list's own watcher wrote the settled scale's a frame later, a new size for the board (its own box) and for the card in the grid beside it. `settle` renews the least heights at the settled scale. No cap on fittings, no timer. `showcase/twoRoots.spec.ts`, `src/fitSettle.test.ts`.
- The held own row lets nothing of another row show in the gap or the corners, at any device scale (K290, kit fault KF-16, Bingo, third fix at this place after 03d0805 and K282): at 1.25, 1.5, 2.5 and 2.625 a thin line of the foot shadow or of the next row's top showed between the held row and the box's edge. The row and the plate met at the row's edge, and a held row stands at a fraction of a device pixel, so each shape covered a part of that pixel. The plate is now the ground around a hole `--sk-own-lap` (2 px) inside the row, one shadow across the row's edge, the corners and the gap; the allowance past the box's edge is as it was. `showcase/ownHeld.spec.ts` (held at the head and at the foot, six scales, light and dark: fails at the four fractional scales on the old plate).
- A list area's rest keeps scrolling in its box on a phone (K289, kit fault KF-14, rebuilds KF-3): the phone's "every row" group of `css/scroll-box.css` also took `.sk-list-rest` and undid its containment, so a long log took the room of the stage above it. The phone's selectors now leave the rest out (one rule, no exception per selector); where the screen scrolls or is read whole a rest still shows every row. `showcase/listShown.spec.ts`.
- A fitted card with padding after its last part (K284, kit fault KF-9): reported as settling 4 px over its box (Cases' start card, 1024 x 600, DPR 1.5). Rebuilt in the showcase (`showcase/fitTrailingPadding.spec.ts`, 139 fittings at fractional heights, the same root fitted again after a change) and read on the kit's own start card at six sizes: nothing settled over its box, so the fit is unchanged and the spec stays as the guard; not reproduced is not proved gone, and Cases' own page would reopen it.
- The viewer's own row is lifted by `--sk-own-gap` only while it is scrolled out of sight (K276, kit fault KF-2): it was `position: sticky` with `bottom` and `top` of the gap at every scroll position, so the last row of a list, at its own place on the box's foot, stood 3 px higher than its neighbour in the other column and covered 3 px of the row above (the first row likewise 3 px lower at the top), though nothing scrolled. The box now sets two numbers by its scroll position (`--sk-own-held-top`, 0 to 1 over the first shadow height of the scroll, and `--sk-own-held-foot`, 1 to 0 over the last, `css/scroll-box.css`), and the row's offsets are the gap times them: 0 at its own place, the gap while held. A table row (gap 0) is unchanged. `tests/fit-guarantee-css.test.ts` has the shadow's and the row's rules as they are now (its pins of the sticky shadow, left standing by the commit of KF-1, are corrected here); `showcase/ownRow.spec.ts` fails on the old offsets (3 px) and passes on this. A game re-takes `dist/` and changes nothing.

### Kept, and why

- Prototype (K261, owner order of 2026-12-25): `fitGrow` stays. Built without it, the showcase's `fitted-grid` screen is cut by 503 px (1280x720) and 307 px (390x844); Mini Games' 62 phone pictures are the same without it, so the reason named in K259 is out of date and now stated as the showcase screen.
- Prototype (K261, owner order of 2026-12-25): the one pixel of the own row's ground plate stays, measured: in Chromium at 1.25, 1.5, 1.75 and 2.5 times scale a plate cut exactly at the gap leaves up to 75 % of a row's colour in a device row of the gap, one pixel more up to 25 %. The comment in `css/scroll-box.css` states why no form without it was found.

### Removed

- The "More below" sign, strip, blur and pixel masks, the heading fold, the whole-rows and band rules, the pinned copy and its room, the fit's memory, follow, give-way and clip: `useScrollHint`, `useOwnPin`, `useWholeItems`, `watchMore`, `stripShown`, `stripWhenScrolling`, `watchFold`, the probe's sign and whole-rows checks (`signOverlaps`, `signJumps`, `signWords`, `wholeCount`), and the marks and variables that served them.
- The base components' page of the showcase draws the kit's column alone: the three games' columns of the closed look review (K78, closed by K95) and the games' CSS copied for them (`looks.css`, `looks-minigames.css`) are gone; its spec's checks (44 px controls, axe, no sideways scroll) stay (audit 05-1). Showcase only, never shipped.
- Four exports that only tests used (audit 2026-12-26, theme dead, 09-14) are kept as named test seams, each with its reason in a comment: `MARKER` and `withRoot` of `compareFolder`, `QUIET_MS` of `compareIdle` and `kitVersionOf` of `compareCommand`. Nothing a game sees changes.
- Dead code of the audit of 2026-12-26 (theme dead; nothing a game sees): the unused exports `AA` and `NON_TEXT` of `scripts/contrast.mjs`, the `console.log` in every name test of `showcase/names.spec.ts` (what it printed is `report`'s, silent unless `SK_MEASURE=1`), the never-read `before` column of `showcase/startTitle.spec.ts`, and the never-called `tables()` of `ops/test/backup.test.sh`.

## [0.67.6] - 2026-12-24

Owner decision of 2026-12-24 (K247, K248, K249). No new kit part (K210); games change nothing.

### Fixed

- The fade at "More below" is reworked at its cause (K247): the opacity fades of v0.67.4 and v0.67.5 (K239, K243, K245, K246) are replaced by a pixel mask on each direct child of the box, so only the part of an item that lies under the sign fades, a row fades as one unit with all its cells, nothing above the sign fades or hides, and no item vanishes whole. Fixed with it: Cases' registration (a row of cards or card 1 gone, 100 to 120 px blank) and result (the third prize plaque gone, about 130 px blank), Bingo's standings on the phone (the own row's second line faded) and result (a band above the pinned own row, one row fewer), and Mini Games' ranking (the cells of a row faded alone). The viewer's pinned copy is not masked. Where a browser has no scroll-driven animations or no `entry-crossing` range nothing is masked and the blur layer stays.
- `watchOwnPin` no longer writes `--sk-own-pin-room` (K245 is removed): the copy stands above the strip and needs no room for the fade.
- The probe's `clippedFits` accepts a part cut by its own `text-overflow: ellipsis` box (K248): the Bingo sweep reported a name after its first 10 characters (K177) as a clipped fitted root.
- The viewer's pinned copy works like the sign (K249): a row that lies partly under it stays visible above it, only the part under the copy is hidden, and the copy's ground is opaque so nothing shows through; no row is hidden whole because of the copy and no gap appears above it. Nothing in the code changes (the copy was restored to its form before K245); the rule is pinned by a browser test. Found by Bingo's sweep (the final standings at 1024 x 600: row 9 under the pinned own row), reproduced on Bingo's seeded result screen.
- The fade no longer dims content with no sign near it where `foldHeadings` stands the sign in a tall border below the port (Cases' owner screens at 390): `--sk-fade-zone` (default the sign's height) is set by the fold to the part of the sign that lies over the port, 0 where it lies wholly below (a hard cut, as before the fade); the fold gives it back on `stop()`.
- A list's own markers stay visible under the mask: Chromium by a transparent outline on the item (the marker is painted outside the box), WebKit by `list-style-position: inside` on the masked box's items (there any `mask-image` drops an outside marker; checked in Playwright's Windows WebKit build, not in Safari).
- The sweep no longer leaves out `color-contrast` findings on text the fade dimmed (`dimmedBySign` removed): a mask is not in axe's contrast.

## [0.67.5] - 2026-12-24

Owner decisions of 2026-12-24 (K241 to K245). No new kit part (K210); games change nothing.

### Fixed

- The text of an item that mixes text and inline things fades out with the rest (K243): a list item with a bold name, a link or an emphasis in it is one small thing, so its own text fades as it comes in at the box's foot, not only what is inside the inline things. Mini Games' seasonal-target-next-round at 1279 x 663 at 1.5 still showed half a line (the item's own text) over the sign after v0.67.4. What an item holds inline does not fade a second time, except inside an inline wrapper (it may have no box, as a `display: contents` span in Bingo's standings); an item that holds a block, a button, a link used as a button or a picture is no line, those fade each by themselves (a tall item with a button at its foot is not dimmed whole).
- A wrapped item whose last line is across the port's edge fades out as one (K246): the fade ran over the whole height of the item, so the last line of a wrapped item stayed half in the strip (Mini Games' seasonal-target-next-round at 1279 x 663 at 1.5, after K243). It now runs over the element's last 18 px (a long paragraph is faded by its last 18 px too, its first lines stay clear).
- A row cut by the viewer's pinned copy at the foot fades out like one cut by the sign (K245): Bingo's between-rounds screen, watching, at 1279 x 663 at 1.5 showed row #6 half cut with a faint "pts" over the copy's top edge (still there on v0.67.4). `watchOwnPin` writes how much a shown copy at the foot covers (`--sk-own-pin-room`) and the fade's port ends above it.

## [0.67.4] - 2026-12-24

Owner decisions of 2026-12-23 (K238 to K240). No new kit part (K210); games change nothing.

### Fixed

- What comes into the "More below" strip fades out, whatever it is: each control, picture and element with nothing inside it fades in by a scroll-driven animation of its own opacity as it comes in at the box's foot (K239). A blur only spread a half-hidden dark button into a smudge. Bigger things, the pinned copy and the page itself are left alone; the blur of K235 stays under the words.
- A list's least height counts the viewer's own row once, wherever it stands (K240): Mini Games' seasonal-target-next-round gave 0.88 or 1.04 at 1279 x 663 with the standings' tie order, and gives 1.04 (BACKLOG 179).
- The testing helpers do not wait for a scroll-driven animation as motion (`motionEnded`, `sweepAxe`) and leave out a `color-contrast` finding on text the sign's fade has dimmed.
- `mutation.yml` names the Vitest runner plugin (`--plugins`): under pnpm Stryker did not find it on the first run of v0.67.3. The first report (79.40 %) is in BACKLOG 142.
- `src/contentBelow.test.ts` names every drawn tag and every border side Stryker showed untested.

## [0.67.3] - 2026-12-23

Owner decisions of 2026-12-23 (K233 to K237). No new kit part (K210); games change nothing.

### Fixed

- A half row under "More below" is wiped, not ghosted: the sign's layer blurs 12 px and fades in over the 12 px before
  the strip (K235). It reaches 8 px below the box, not 24, so no lighter band shows over a dark room (K234).
- The phone chat bar's text matches its `aria-label` with an unread count (axe `label-content-name-mismatch`, WCAG 2.5.3).

### Added

- `showcase/axe.spec.ts`: axe over 44 showcase screens at the owner's three windows in both themes (K236); the showcase's
  scroll boxes are Tab stops while they scroll.
- `.github/workflows/mutation.yml`: Stryker over the fit and scroll core, by hand only, report only (K237).

### Documented

- Cases' result band above the sign was measured: 7, 40 (painted 15 to 38) and 0 px, the heading fold's band of the 2026-12-22 rule, so it stays (K233).
- `docs/TAGS.md` has the lines of v0.67.1 to v0.67.3.

## [0.67.2] - 2026-12-23

Owner decisions of 2026-12-23 (K226 to K232). No new kit part (K210); games change nothing.

### Fixed

- Row text no longer ghosts behind "More below": the words stand on a blur layer that reaches past the strip (K226).
- "More below" shows only where real content lies below the edge, not for padding, margins or an empty band
  (`src/contentBelow.ts`, K227).
- A viewer's pinned own row stands whole above the sign of the box that scrolls around its list, for rows of any
  height (`src/ownPin.ts`, K230).
- `useTheme` shares one state per page and follows the theme that is shown, so two toggles agree and a live
  system-theme change is followed (K228).
- Firefox `leastLine.spec.ts` (80 for 82): the showcase fixture depended on the font's line height, not the kit (K231).
- The test image takes Alpine's fixed packages (19 HIGH Trivy findings).
- A box that paints a dark ground of its own marks itself `data-sk-ground="dark"`: inside it the text, muted text,
  line and mark tokens take their dark-theme values in either page theme, so a dark room on a light page needs no
  colour override of its own (`css/tokens.css`, K232).

### Changed

- Trivy `fs` joins the nightly static analysis (K229).
- Dead exports removed, `dependency-cruiser` is a devDependency, stale `ops/` paths in the docs name the games' files.

## [0.67.1] - 2026-12-23

Owner decisions of 2026-12-23 (K219 to K222) and the leftovers of v0.67.0.

### Changed

- A list's least height counts the pinned own-row copy's room wherever the own row stands (`src/leastRows.ts`): it
  was left out where the own row lay among the counted lines, so two tied players swapping places moved the least
  height by the copy's height and the fit flipped (Mini Games' seasonal-target-result: 0.76 / 0.94 or 0.60 / 0.74
  at 1280 x 630 and 1279 x 663 with the standings' tie order).
- "More below" has no ground of its own (K220): a blurred band, so no pale rectangle shows over a gradient, a
  transparent panel or a dark card. `--sk-scroll-ground` is gone (v0.67.0 added it): a game that set it deletes the
  line. The words take the box's own text colour at 85 %, so a dark card needs no colour of its own for them (its `--sk-color-text-muted` line for the sign can go too).
- The heading fold also keeps a game's drawing whole (K219, `src/foldHeadings.ts`): a drawing (`data-sk-draw`) the
  sign would cover waits below the fold as a whole, and the page scrolls rather than cut a board.

### Added

- `templates/claude-settings.json`, the standard Claude Code settings file of every project (K224), and the
  HANDBOOK section "Project settings" with the GitHub settings a new project needs (K225). Documents, no kit part.

### Removed

- The modules `fitInner` (now in `fitScroll`), `scrollFloor` (in `scrollMore`), `react/ancestorStop` (in
  `react/useScrollTabStop`) and `react/usePlacingsFloor` (in `react/useLeastRows`); the one helper `src/px.ts` takes
  the six copies of `px`. `css/dock.css` and `css/frames.css` import `dock-bar.css`, `dock-sheet.css` and
  `frames-base.css`: a game imports the same two files as before.
- The stale "cut box" case of `ownPin.test.ts`; three stale header lines.

## [0.67.0] - 2026-12-23

Simplification (owner decisions of 2026-12-22, K208 to K217; docs/DELIVERY.md "v0.67.0 for the games"). A breaking
release for the games' code, with no new kit part: the kit ends smaller in code and in docs.

### Changed

- "More below" is an overlay on the box's bottom edge, on a fade of the page's ground, and no longer the box's
  bottom border (K210, K213). A box's height never depends on its sign, and a wheel or a swipe over the sign scrolls
  the box as anywhere. `scroll-padding-bottom` keeps what the keyboard scrolls to above it (`css/scroll-box.css`).
- Lists show their least rows whole and, below them, whatever fits: a half row under the sign is allowed, also when
  a screen is newly shown. No row is moved, shrunk or hidden to end the view on a whole one. A heading is never cut:
  where the foot would cut one, the part goes below the fold and a narrow empty band stays above the sign
  (`src/foldHeadings.ts`; K213 replaces K204, K205 and K206 on lists).
- A fit takes no game and always fits again after web fonts have loaded: `useFitScale(signature, self?, { grow? })`,
  `watchFit(root, self?, { grow? })`, `StartCard` and `ResultFrame` without `game` and `fit` props. One set of floors
  (`FLOORS` in `src/fit.ts`, not exported from the package).
- The deprecated `--sk-dock-low-height` is gone; `--sk-dock-strip-height` is the one token for the strip's height.

- The sign's ground is `--sk-scroll-ground` (default the page's `--sk-color-background`): a panel that sets its own
  ground and its own `--sk-color-text-muted` (a dark card on a light page) sets this too, or the words stand on a
  pale band (found in Mini Games' dark panels). The fade is 4 px of the 22, so a row under the sign is cut softly.
- The viewer's own row pinned at the foot stands above the sign, and a row under the sign counts as out of sight, so
  the copy shows for it (`css/scroll-box.css`, `src/ownPin.ts`; found in Bingo's standings, where the copy covered the
  sign). The copy's cover is 4 px under it, so no row shows between it and the sign.
- A screen that stands over at its fit floor fits again when its content holds less than before
  (`src/fitFollow.ts`): the lists give way to their first line there, and the room that frees is no size change any
  more (the strip's border made one, and with it the fit looked again by accident; found in Bingo's cut screen, 0.6
  against 1.0).
- The heading fold judges the fold at the sign's top and gives the box a border style; the probe reads the sign's
  height from `--sk-scroll-fade-height`, not the border.

### Removed

- The whole-rows cut: `<ScrollBox wholeRows>`, `useWholeRows`, `src/wholeRows*.ts`, `--sk-scroll-cut`. What the heading
  fold needs of them stays in `src/foldRoom.ts` and `src/foldWatch.ts`.
- The strip's probe and carry: `src/scrollLimit.ts` and `src/scrollStrip.ts` (the overlay needs neither).
- Exports no repository used: `useDockReserve`, `lowStripHeight`, `FIT_FLOORS`, `FitFloors`, `FitOptions`, `FitGame`,
  `MIN_POINTER_TARGET`, `ChatDock` and `ChatDockProps`, `useOpenDockChat` (and its slot in `DockedScreen`),
  `SharedCallSlot` and its props type, and `<ScrollBox as="ul">`.
- The showcase specs of the whole-rows cut and the strip carry, and the specs' fixture `whole` switch.

### Docs

- `docs/HANDBOOK.md` is the one shared rule page, rewritten (1453 to about 940 lines); the tool manuals are in
  `docs/tools/`; settled decisions and old release sections are in `docs/archive/`; `CLAUDE.md` is a pointer and the
  kit's own rules (K208, K215).
- The command guard lets read-only commands be chained (`.claude/hooks/readOnly.mjs`, K214).
- The fit's memory was timed with it off and is kept (K216): 300 refits of a screen of 20 rows, 627 ms against
  8932 ms of main-thread work.

## [0.66.11] - 2026-12-22

Findings of Mini Games' pre-test round (BACKLOG 188 to 190) and a requested part, K207 (docs/DELIVERY.md
"v0.66.11 for the games").

### Added

- A fitted part may be marked `data-sk-gives-way`: where the screen does not fit at scale 1 with it, the fit drops
  it (`data-sk-gave-way`, `display: none`) before it scales below 1, the last first and only as many as needed;
  where it fits at 1 with it, it stays (`src/fitGiveWay.ts`, used by `src/fitSettle.ts`; `css/fit.css`).

### Fixed

- A list's least height no longer stands out of a panel that cuts it for good: the part takes the room the panel
  gives it, so its box is whole and shows its strip (`src/leastRows.ts`, `clippedBy` with `forGood` in
  `src/fitClip.ts`). Mind Games' round log in the host view had 99 px in a slot of 23 px and its first row half cut.
- The whole-rows pass judges the strip again after it releases a cut (`rejudge` in `src/scrollMore.ts`): a box whose
  rows fit the room it has shows no strip, so its height does not depend on its sign (Guess the Number's "just in"
  box, 80 px against 78 px).

- A row keeps its own height: the kit no longer stretches the shown rows to fill the room under the last whole one
  (`spread` in `src/wholeRowsRoom.ts` is gone, with `Look.sticky` that only it read). Bingo's "My matches" rows of
  24 px stood 67 px high at 1280 x 630 (and the same on v0.66.8).
- Above a pinned row the band under the last whole row is cut within the half of the view (`footCut` in
  `src/wholeRowsPlan.ts`): Bingo's result_player at 1280 x 630 had row #10 half over the pinned own row, cut through its
  text (v0.66.9, v0.66.10). A half row under the strip stays allowed (K205).
- A screen that is over at its floor is never cut flat at a scroller of the game's own: `markInner` (`src/fitInner.ts`, called by `markFit`) gives the scrollers inside the fit's box the strip and the sign. Mini Games' seasonal-target-result at 1280 x 630 (0.60) had its "Match standings" panel cut 17.6 px at the foot of `.round-result` with no sign.
- A box whose height follows its content never gets the strip: `limited(box)` (`src/scrollLimit.ts`) is asked before a
  box counts as scrolling. Bingo's standings box was 1123 px with the sign and 1101 without (390 x 844); a row sliding
  by a transform was past the box and the strip made it 22 px higher for half a second.

### Docs

- `docs/HANDBOOK.md`: the part that gives way; the rows keep their height; the pin; the strip and the height; the table of
  fit scales in the final check. `docs/DECISIONS.md` K207.
  `docs/DELIVERY.md`: the v0.66.10 delivery proof and the v0.66.11 section.

## [0.66.10] - 2026-12-22

Finding of Cases (BACKLOG 187), K206 (docs/DELIVERY.md "v0.66.10 for the games").

### Fixed

- The heading fold leaves no blank band above "More below" (`src/foldHeadings.ts`, `foldCut`): a heading that the
  foot shows whole stays where it stands, its first row partly under the strip; only a heading the foot itself cuts
  moves below the fold with its row, under the one limit the whole-rows cut has (`bandFits` in
  `src/wholeRowsPlan.ts`, used by both: one rule, not a copy). The sixth-of-the-view rule of v0.65.1 and the moving of
  a part for a cut first row are gone. Cases' bands of 80 px (organiser result at 1279 x 663), 47 px (1280 x 630),
  57 px (admin settings) and 120 px (the phone's start screen) came from this fold: the first rows there are 90 px
  high, so a band of 20 to 53 px was always smaller than the row (measured; a rule of "band smaller than the first
  row" alone kept them, and gave Mini Games' waiting screens at 390 x 844 a band of 131 px). Unit tests in
  `src/foldHeadings.test.ts`, `bandFits` in `src/wholeRowsPlan.test.ts`, `showcase/foldHeadings.spec.ts` (a whole
  heading 100 px above the fold stays; it failed with v0.66.9's fold).

### Docs

- `docs/DELIVERY.md`: the v0.66.9 delivery proof; the v0.66.10 section.

## [0.66.9] - 2026-12-22

Findings of Bingo (BACKLOG 182), Mini Games (BACKLOG 184) and the nightly (BACKLOG 185), K205 (docs/DELIVERY.md
"v0.66.9 for the games").

### Fixed

- A swipe that starts on a scroll box's strip scrolls the box (`src/scrollStrip.ts`, `carryStripTouch`, hooked with the
  wheel in `watchMore` through `carryStrip`): Chromium at a display scale of 1.5 or 2 gives a touch on a box's border
  to nobody, so a swipe on "More below" moved nothing on the phone. A vertical swipe now follows the finger exactly
  from the browser's touch slop (15 px) on, as a swipe on the rows does (150 px of finger: 135 px of scroll on both),
  and stops where the finger leaves it: no momentum, nothing written after the touch ends; the browser is held back
  from the first move on (a page that scrolls as a whole stays put). The touch's target may be a descendant of the
  box (the browser gives a touch near the strip to a control close by: Cases' SVG case token, Mini Games' cells).
  A sideways swipe, a second finger and a box that has nowhere to go are left to the browser.
  `showcase/stripTouch.spec.ts` (touch events at 390 x 844 at 2).
- A whole-rows cut is one rule (`src/wholeRowsPlan.ts`, `footCut`, `hiddenAfter`): the band under the last whole row
  is smaller than the row it hides (a heading is not counted: the row alone, as the owner reads it) and no more than half the view, else the
  box is not cut and only its strip is under the rows. The half-view limit of v0.66.8 and this one are the same
  limit now, not two. Mini Games' `seasonal-target-round` at 390 x 844 was cut by 57.33 px (79 with the strip): the
  last whole row ended at 598.6, the ranking card's own row is 41.9 px high and starts 40.8 px further down, so the
  band was bigger than the row it hides (`showcase/wholeRowsBand.spec.ts`, `&column=round`: 9 rows, a gap, a row of
  100 px across the foot; the old planner cut 109 px there).
- The strip carry is for Chromium only (`src/scrollStrip.ts`, `carryStrip`): Firefox and WebKit scroll the strip
  themselves and report a wheel's pixels undivided, so v0.66.8's carry moved the box 150 px for a step of 100 at 1.5
  (the nightly's `wholeRowsScroll.spec.ts` in both).

### Tests

- `showcase/wholeRows.spec.ts` "a small panel …": the viewer's own row (a cell with `top` and `bottom` both) stuck at
  the foot covers the rows from its top down, whose end lies past the foot and is not seen; the test counted those
  px as a cut row (Firefox on the runner's image, BACKLOG 185; seen in the browsers run of v0.66.8 on master).

### Checked

- A wheel step over the strip moves the box exactly as far as the same step over the rows (steps of 53, 100, 120 and
  240, one and three, at 1.5 and 2: equal in every case in Chromium, BACKLOG 183); `distance` is unchanged.

### Docs

- `docs/DELIVERY.md`: the v0.66.8 delivery proof; the v0.66.9 section.

## [0.66.8] - 2026-12-21

Finding of Bingo (a list that moves after the user has scrolled it), K204 (docs/DELIVERY.md "v0.66.8 for the games").

### Fixed

- A scroll box moves only by the user. The whole-rows watcher no longer plans at the end of a scroll
  (`src/wholeRowsWatch.ts`: `watchRest` and its `scrollend` / 150 ms look are gone) and writes no `scrollTop`, no
  cut and no hidden row after a wheel, a drag, a touch, a key or the scrollbar. A box a user has scrolled keeps
  its position; the rows of a screen are whole where the screen is newly shown or laid out without a user scroll
  (`src/wholeRows.ts`: one pass, the box set once; a kit-made scroll triggers no other pass). The fold's strip
  (`src/foldHeadings.ts`) no longer changes its height by the scroll position at the end of a scroll, which stopped
  the phone's page short of its end.
- A cut larger than half the view is no cut (`src/wholeRowsPlan.ts`, `BAND`): the lobby's 183 px of a view of 299
  was a blank band the wheel took without scrolling. The alignment goes to the nearest row start, no longer by the
  direction of the last scroll.
- A wheel over a scroll box's bottom border scrolls the box (`src/scrollStrip.ts`, `carryStripWheel`, BACKLOG 180):
  Chromium at a display scale of 1.5 or 2 gives that wheel to nobody, so the "More below" strip and a cut band
  were dead for the wheel in the owner's windows.

- A measure no longer moves the box it measures (`src/leastRows.ts`, `take`): the least height lifts the rows'
  room and hides the pinned copy while it reads, the content is shorter for that moment, and a box scrolled to its
  end was pulled up by the browser (533 to 524 px in Bingo's host result, again at every wheel step, because the
  note "More below" coming and going made the measure run). The position is put back as found, once the box has
  its height again (it is taller while the least height is lifted: Mini Games' ranking at 390 px, 83 px for 65, so
  a position put back before cut itself to 972 of 990 and the own-row copy came and went at the end, about every
  400 ms); before, the list stepped back at its end and the wheel never settled there.
- A box that does not scroll gives the wheel on (`css/scroll-box.css`, `data-sk-scrolls="false"`): a game's
  `overscroll-behavior: contain` on a list that fits took the wheel and passed it to nobody (Bingo's standings on
  the phone, where the page scrolls: the page stopped at 500 of 787 with the pointer over the list).
- The whole-rows watcher lays a box out anew for a change of the strip's mark, not for a mark written `false` and
  `true` again in one step (`src/wholeRowsWatch.ts`).

### Added

- `checkServerBuild`, `headCommit` and the type `ExpectedBuild` are exported from `@seasonal/kit/testing`
  (`src/testing/index.ts`); a game no longer imports `dist/testing/serverBuild.js` by path.

## [0.66.7] - 2026-12-19

Finding of Mini Games: a screen's fit depended on how it was reached (K203, docs/DELIVERY.md "v0.66.7 for the games").

### Fixed

- A list's least height no longer depends on whether the pinned own row's copy is on show at the moment of reading
  (`src/leastPin.ts`): the copy is hidden while the rows are read and its room is counted once, where the own row lies
  past the counted lines. Before, the standings list flipped between two heights every few hundred milliseconds and
  the fit read whichever it caught.
- A screen's first fitting reads the fitted text sizes as every later one does: the root is marked before the first
  reading (`src/fitSettle.ts`), not at its end.
- A refit starts from the remembered scale only where that scale still holds; otherwise it searches as a load of the
  screen would (`src/fitSettle.ts`, `fromOne`). A refit that no longer holds costs one more layout.
- A fixed part that stands below a box that scrolls or clips between it and the fit's box is read as using the px
  (`src/fitClip.ts`, `clippedBy`): that box is the part's room where it is lower than the fit's. Mini Games' result
  grid scrolls by design and is 2 px lower than the box; its "Match standings" panel ended 1.6 px below the grid's edge,
  lost its corners and was read as fitting (seasonal-target-next-round at 1280 x 630: 0.95 where 0.9 fits).

## [0.66.6] - 2026-12-18

Finding of Bingo (the accent bar missing on the pinned own row since v0.66.3), K202 (docs/DELIVERY.md "v0.66.6 for
the games").

### Added

- `--sk-own-pin-shadow`: a game sets its own shadow for the viewer's row on the row itself, and the pinned copy shows
  it in front of the kit's edge cover. A game that sets nothing has the cover alone, as before.

### Changed

- The repair audit's report of 2026-12-13 is in `docs/notes/repair-audit-2026-12-13.md`; the branch it lived on is
  deleted (BACKLOG 173 points at the file).

## [0.66.5] - 2026-12-18

Findings of Bingo (a strip at the pinned row's foot), Mini Games (a line under a list) and the nightly browser runs
(Safari), K201 (docs/DELIVERY.md "v0.66.5 for the games").

### Fixed

- The pinned own row's copy reaches the box's clip edge at every display scale: it is held 1 px past the edge and
  covered 1 px outward (none under a pinned table head), so no pixel of the neighbouring row shows at 1.5 (Bingo's
  standings at 1279 x 663). The v0.66.3 covers that hid a pixel of the neighbouring row are gone.
- `leastRows` counts any content that goes on past the counted rows (a line, a note, a team line), not only more rows:
  the least height then includes the "More below" strip, and three whole placings stay (Mini Games' Guess The Number
  result).
- The fit page's value is written through the CSS object model into the kit's own rule (`css/fit.css`), as WebKit
  refused the constructed style sheet under the website's policy (`style-src 'self'`) since v0.64.0; the constructed
  sheet and the root's inline style stay as fallbacks.

### Changed

- The browser specs do what a person does in WebKit (Tab skips links) and Firefox (a second wheel step reaches a
  page's end); the CSP spec ignores the style sheet Playwright injects into a WebKit screenshot.
- docs/HANDBOOK.md "Checking a release in the real games" (K201): reproduce first, check in the real games, write
  to none of them.

## [0.66.4] - 2026-12-18

Findings of Cases (the fold, the phone bar, its last own box measuring) and Mini Games (a style-only change), K200
(docs/DELIVERY.md "v0.66.4 for the games").

### Added

- `usePinFit({ share })` (`src/pinFit.ts`, `src/react/usePinFit.ts`): says whether a part fits pinned, that is
  whether its height is at most `share` (default one half) of the docked screen's room in sight, without a loop or
  a long task. A game deletes its own observer for it (Cases' BACKLOG 112).
- `REFIT_EVENT` (`'sk-refit'`): `document.dispatchEvent(new Event('sk-refit'))` asks the fit for one refit.
- `src/sightWatch.ts`: the room-in-sight reading and its observers, shared by the drawing box and the pin fit.

### Changed

- The fit refits when a style sheet changes (a `<style>` or `<link>` added, removed or rewritten, a `media`,
  `disabled` or `href` change) as the document's head changes; nothing runs in normal play.
- The phone game bar keeps the screen's gutter above it, as it has it at its sides (`--sk-bar-gutter: 0` takes both).

### Fixed

- The fold stands below a part's whole foot: a panel that draws its own foot (border, background or shadow) and
  ends at the fold gets the page's and its own top padding (three quarters of each) so the foot is shown, not
  only a border (Cases' winners panel at 1280 x 630 at 1.5).

## [0.66.3] - 2026-12-18

Findings of Cases (the phone stage), Mini Games (the Placings panel) and Bingo (the pinned row, the package),
and the owner's decisions of 2026-12-18 (docs/DELIVERY.md "v0.66.3 for the games"). A box as high as its content
stands larger, a part with air under it takes that air from the scale, and the pinned row covers its edge.

### Added

- `docs/DELIVERY.md` is in the package (`files`): a game finds each release's steps beside the installed code.

### Changed

- The `vite` peer range is `^8.3.7`: 8.3.0 to 8.3.6 carry GHSA-p4f5-76q4-ffq7 (critical). A game on 8.3.4 or later
  8.3.x updates Vite with the kit (a security update, taken without asking).

### Fixed

- A fit box whose height is its content's (it has none of its own: Cases' phone stage) has no height limit: the
  scale it stands at is the one its width and the ceiling give, not the floor (BACKLOG 175).
- A part's bottom margin counts as room it takes, so a panel that stood past its rows into the game's air makes
  the screen take a smaller scale (Mini Games' Placings panel at 1280 x 630).
- The pinned copy of the viewer's row covers a pixel past its edge toward the rows, so no row shows under it at a
  display scale of 1.5 (Bingo's standings at 1279 x 663).

## [0.66.2] - 2026-12-18

Mini Games' findings from adopting v0.66.0 (docs/DELIVERY.md "v0.66.2 for the games"). Screens with a list's
least height, a table in a list box or a band under "More below" look different.

### Added

- `.sk-list-area` with `.sk-list-rest` (`css/scroll-box.css`): an area that ends with a scrolling list.
- `useWholeItems`: the count line may be an element inside a child of the box, such as a button in an `li`.

### Fixed

- A pinned copy of the viewer's row answers at any depth in its box, stands below a pinned head, and shows in a
  box whose rows are cut.
- A list box that ends its panel keeps its height, and "More below" stands at the panel's foot: no blank band.
- The fit reads each list's least height at the scale it judges, so a screen no longer keeps the least height of
  another scale; a least height that grew with new content is fitted again.
- At the fit floor a list that leaves the screen over its box asks for its first row only.
- A table wider than its list box counts as not fitting.

## [0.66.1] - 2026-12-17

Cases' findings on v0.66.0 (docs/DELIVERY.md "v0.66.1 for the games"). Nothing looks different at rest.

### Fixed

- A screen that stands at its fit floor is tried there first: a refit reads one scale where it read about ten.
  On Cases' phone stage, whose box takes its height from its content, each step did that about three times.
- `useDrawingBox` says `inSight`, the height seen at once (the docked screen's content box, else the window),
  and is new when that alone changes.

## [0.66.0] - 2026-12-17

A game's own drawing gets its box from the kit (docs/DELIVERY.md "v0.66.0 for the games"). Nothing changes for a
game that does not use it.

### Added

- `useDrawingBox({ least })` from `@seasonal/kit/react`: the width and height a game's drawing may fill on a
  fitted or docked screen, the screen's scale and the least height at it, new on each change. The element is
  marked `data-sk-draw`; its size is contained, so drawing cannot make the box grow.
- The fit keeps a drawing box's least height, and looks again where a game's least height changes.

## [0.65.2] - 2026-12-17

Bingo's findings from adopting v0.65.0. A game adopts this version in place of v0.65.1 (docs/DELIVERY.md
"v0.65.2 for the games").

### Added

- `data-sk-more-rest` on a `useWholeItems` box: how many more the game knows of and renders no item for. They
  count into `{n}`, and the line shows even where every item fits.
- `ScrollBox` takes `as="ol"` and `as="ul"`.

### Fixed

- The viewer's pinned row never showed inside a docked screen: the screen's own scroll area hid every copy in
  the lists inside it. A copy is answered for by the box it is a child of.
- A game's rule for its rows (`position: relative`) no longer takes the copy out of its place.
- A translucent row background no longer lets the row under the copy read through: the copy is opaque.
- A played match files "the match did not end" and "the phase never came" under the match, not under the first
  viewer's role and window.

## [0.65.1] - 2026-12-17

A game adopts this version in place of v0.65.0 (docs/DELIVERY.md "v0.65.1 for the games").

### Added

- `playMatch`'s option `summaryLines`: a game's own lines under the table of `summary.md` (Cases prints the
  night's random seed there).

### Changed

- The fold of a docked screen cuts a part's first row, instead of moving above its heading, where moving
  would leave more than a sixth of the view blank and the heading is whole (K195).
- The phone game bar is inset like the screen's parts (the page's gutter, was 4 px, 2 px under 400 px); the
  inset gives way only where six 44 px buttons would not fit one row beside it.

### Fixed

- A part whose bottom border or padding alone the fold would cut is moved up out of it, from the top paddings
  around it (Cases' winners at 1280 x 630).
- The docked screen's need counts the dock's margins and the least height the content above it keeps, and
  is read again when a part inside the dock grows: the dock no longer stands over what follows the screen
  (Mini Games' "Send" over the build badge at 320 x 568 and a 32 px root).
- The open phone chat sheet keeps a frame at a message line and a field (the frame was 63 px high), and Close
  stays beside the title at a large root font.
- The probe's `fitScrolls` names only a marked screen that really overflows. A game's own rule on
  `data-sk-fit="scroll"` may give the room back (Mini Games' Mind result at 1024 x 600 hides its winners'
  table and then holds everything); the mark stays, since the rule needs it.
- The fold is read again when only the box's own height changes (the dock below it growing or shrinking). It
  kept the fold of the larger box, which cut a control under "More below" after a reload (Mini Games' waiting
  room at 390 x 844; in the kit since the fold).

## [0.65.0] - 2026-12-17

A game adopts this version in place of v0.64.6 (docs/DELIVERY.md "v0.65.0 for the games"). It can alter
screens.

### Fixed

- **A list box cut to whole rows left its room blank** elsewhere (since v0.64.4: at the end of the column,
  about 100 px in Cases at 1280x630): a row that misses by little gets it from the gaps and paddings around the
  list and of the frames around it, else the shown rows take the room.
- **The fold cut a part's heading** on the docked screen (Cases' "All cases" at 1279x663): the part now waits
  below the "More below" strip.
- **A screen could stay smaller than it needs** after a change that moved the tighter side from width to
  height or back (a margin going): the last fitting's size now counts only where the same side decides.
- **A screen fitted on the page itself showed no "More below"** (BACKLOG 150).
- **WebKit gave a game's board a part of its height** in a phone view of nested subgrids (Seasonal Target,
  375x367: 147 px of 490): the fit's grid takes a least height instead of `height: auto`.
- **A result's "more" part kept little room** at a 32 px root on a 320 px window (BACKLOG 163).

### Added

- The viewer's own row is pinned while out of sight: `data-sk-own` on the row, a copy `data-sk-own-pin` in the
  box (`ScrollBox`, or `useOwnPin()` on a game's own) (BACKLOG 157).
- `sk-docked-page`: the kit sizes the page around a docked screen (header above, the docked screen taking
  what is left, the phone's visible height).
- `useWholeItems({ lines, fromEnd })`: a box shows the items that fit whole and counts the rest ("+N more").
- `<ScrollBox leastRows={n}>` and `useLeastRows(n)`: a list keeps at least n
  lines of rows in sight, measured from the rows.
- The game bar publishes its foot as `--sk-bar-bottom` on `<html>`, for a sheet's height below it
  (BACKLOG 151).
- A game bar whose parts would wrap shows its buttons' icons alone where that keeps one row (BACKLOG 152).

## [0.64.6] - 2026-12-17

A game adopts this version in place of v0.64.5 (docs/DELIVERY.md "v0.64.6 for the games").

### Fixed

- **The website's chat was one line high on a phone** with the sheet open, on a page with
  `style-src 'self'` (since v0.64.4): measuring the sheet wrote the old styles back as a `style`
  attribute, which the policy refuses, so the measuring styles stayed. Styles go through the CSSOM
  alone.
- **A bar button that is also `.sk-btn` had side padding on a phone** where `components.css` was
  imported after `bar.css`: the kit button's padding leaves the bar button's own alone.
- **The test tools' pages** (the stand-in's frames, switch and wait page; sk-play's report, whose
  rules are now `report.css` beside `index.html`) carry no style element or attribute.

### Added

- **`play.yml` takes `env`**, the calling game's variables for the job, one `name=value` a line.

### Changed

- **The kit's showcase and browser specs run under `style-src 'self'`**, and a violation fails the
  run (`showcase/csp.ts`).

## [0.64.5] - 2026-12-16

A game adopts this version in place of v0.64.4 (docs/DELIVERY.md "v0.64.5 for the games"). It can alter a
phone's result screen and the scale a screen opens at.

### Fixed

- **A screen stayed at the fit's floor after loading** (Bingo's spectator, 1280x630 and 1279x663 at 150 %,
  since v0.64.4): while loading, the screen was for a moment too high at every scale; the game's floor rule
  made it fit there, so the floor was remembered and every later fitting started from it and stayed. A
  result at the floor is no longer remembered.
- **CI pulls no image from Docker Hub** (K191), whose limit on anonymous pulls turned shared runners away:
  the kit names `mirror.gcr.io` (ZAP: `ghcr.io`), and `release-image.yml` and `scan.yml` pull a project's
  Docker Hub images through the mirror.

### Changed

- **A phone's result shows its first three placings without scrolling** (K138, K190): where the whole
  reveal, shown since v0.64.2 on a page that scrolls, would push the placings out of the first view, the
  placings stand first and the whole reveal follows below them (`data-sk-reveal-whole="after"`). The page
  scrolls once.

## [0.64.4] - 2026-12-16

A game adopts this version in place of v0.64.3 (docs/DELIVERY.md "v0.64.4 for the games"). It can alter
screens: a cut list box, the header at large fits, the open phone chat sheet and a result's first part (each
below).

### Fixed

- **The fit settled one step too high** (Bingo, 1279x663 at 150 %): the app header pinned its own scale, so it
  grew only after the fit and took room the fit had counted. It now sets only its limit (`--sk-bar-cap`) and
  follows every scale the fit tries. The fault is older than v0.64.1 (v0.64.0 shows it too).
- **A board 0 px high in WebKit** (Mini Games): a root that scrolls at its floor in a grown grid takes its
  content’s height (`height: max-content`).
- **The floor mark fed back into the fit** (Mini Games): `data-sk-fit-floor` is off while scales are tried, and
  the floor's result is measured again with it.
- **The open phone chat sheet** keeps its head, what the game puts in its body and one message line, at any
  root font (K188), never more than the screen has. On a short phone where that has no room above the bar,
  the sheet lies over the screen (`data-sk-sheet-over`), above the bar; where a game's scrolling box
  around the docked screen would cut its head off, it is fixed to the window instead. "No room" reckons with
  such a box, with a screen whose least height a page's own rule took away and with the height the content
  above the dock keeps; the least counts the sheet's padding on a `border-box` page. Its title stays whole,
  with Close on a line of its own where both do not fit.
- **A list box cut to whole rows** is that much lower, instead of keeping a blank border under its sign. The
  sign stands on its own box only: `--sk-scroll-sign-lift` is gone. A tall block that is not a list row
  (more than half the box) is never cut away, and inside a size observer's delivery the rows are only hidden,
  so no "ResizeObserver loop" notice comes of it. The boxes in a `display: contents` element are rows too
  (a board of cells was not seen, and the cut left blank room where it stood).
- **The sweep waits 450 ms of quiet** (was 250), past the fit's second look after a resize.
- **The placings' first three rows** are whole also where their height came after the box had decided for its
  sign: the box looks again.
- **A result's reveal** shows whole wherever the page scrolls anyway, so there is one "More below";
  `data-sk-floors-over` is now `data-sk-reveal-whole`.
- **Buttons before WebKit 17.4**: a link styled as a button centres its text there too.
- **A button that holds elements** (an icon, a count) lays them in a row with its gap again.
- **The probe** takes an open kit menu, popover or sheet as meant to lie over the page (K188), and says of a
  cut text which box cuts it, where the text stands and the fit's state.
- **`Figure`** needs no `name` and `size` when `decorative`.

## [0.64.3] - 2026-12-16

A game adopts this version in place of v0.64.2 (docs/DELIVERY.md "v0.64.3 for the games"). It can alter
screens: the result's first part in Firefox and a button's long word (each below); Chromium and WebKit
look the same.

- Nightly runs (K186, owner rule of 2026-12-15): `browsers.yml` runs the showcase in Firefox and WebKit every
  night on `master`; Renovate keeps `seasonal-kit/.github/workflows/<name>.yml@<tag>` pins current, and a test
  holds every pin in the workflows, templates and docs to the kit's version.

### Fixed (found by the first nightly Firefox and WebKit runs, K186; Chromium unchanged)

- **The result's first part in Firefox**: its `min-height: min-content` came to the head alone (Chromium and
  WebKit: the rows' floors), so at large text a board result was cut by 100 to 1000 px and a part that scrolls as
  a page sat in a box too low. `useResultBox` now sets `--sk-first-min`, the part's least height (head, floors,
  gaps, frame; ./resultFloors `floorsHeight`), in the page too, and `css/frames.css` takes it as `min-height`
  (the keyword stays as the fallback before the script). Where the floors are over the box, the part is as tall
  as its rows (`height: auto`) in every browser and is not stretched to the docked screen's row.
- **`.sk-btn`** keeps `overflow-wrap: break-word` (K177: a word breaks only where it is longer than the whole
  line) and is never set wider than its room (`max-width: 100%`); it is a block
  (`display: inline-block`, its text centred in the height by `align-content: center`, not a flex container),
  so its least width is its longest word and a longer word ("Administration" at 200 % text) breaks inside its
  button in Firefox too instead of running out of it. Two first takes were dropped before any release:
  `overflow-wrap: anywhere` broke words that fit a line in a narrow row of buttons in every browser, and a
  grid column did the same in Firefox ("Open" in a short row). `align-items`, `justify-content` and `gap` stay on
  `.sk-btn`, for a rule that makes a button flex (the folded Menu button): without them its text sat at the
  top, found by Bingo's pictures at 390 x 844. Inside a block button a child has no `gap` from its text.

## [0.64.2] - 2026-12-15

A game adopts this version in place of v0.64.1 (docs/DELIVERY.md "v0.64.2 for the games"). It can alter
screens: the "More below" sign of a list that shows whole rows, the result frame on a phone, the docked
screen on a small phone and the game bar on a phone (each below).

### Added

- **`data-sk-fit-floor`** on the fitted root while its scale stands at the floor (K185): a game lets a list
  give way by whole rows there by this mark and not by a rule on a scale number.
- **`data-sk-floors-over`** on a result frame's first part while the floors of its reveal and its places
  together are more than the box has (K185): the reveal then shows whole and the part scrolls once, instead
  of the reveal scrolling inside a page that scrolls (two "More below" signs).
- `--sk-dock-need` on the docked screen: the room its dock needs; the screen is never less high than that.

### Changed

- **The sign stands under the last whole row** (`wholeRows`, K185): the room the cut leaves is below the sign,
  not above it (`--sk-scroll-sign-lift`); the box keeps its outer size.
- **The fit counts a part with paint containment by its own box**, not by its scroll size (a flight trail
  drawn outside Cases' stage dropped `--fit` from 1 to 0.6).
- **A fit that began at the last scale and ends on a screen that does not fit is searched again as a new
  screen** (K185): after any window change the fit equals a fresh load's. A test reproduces Mini Games'
  Mind result (0.6, "scroll", where the parts fit at a larger scale).
- **A fit reads the style of what is in a part once**, not at every measure (K185): Bingo's round spent 757 ms
  of one task in a computed style per descendant; the answer is kept until the part or the page changes.
- **The probe's covered-parts check tests one target in a step** (BACKLOG 171): a step was 40 targets and took
  up to 1178 ms on Cases; the parts that take no pointer are lifted only where they are near the target.
- The game bar on a phone keeps 0.75rem between two facts (was 4 px), a docked screen is never less high
  than its dock needs (a page that gives it less scrolls; the chat bar no longer lies over what is below),
  and the open sheet in a short phone's flow gives back all but its least height.
- **An inline `flex-grow` on a part is kept through a measure** (found on the way: taking the `flex` shorthand
  off removed it too).
- Docs: a phone reserves nothing for `--sk-dock-strip-height` (a test, `showcase/dockPhoneReserve.spec.ts`).

## [0.64.1] - 2026-12-15

A game adopts this version in place of v0.64.0 (docs/DELIVERY.md "v0.64.1 for the games"). No screen looks
different at rest: every fitted screen of Mini Games and Cases took the same scale at the three windows.

### Added

- **`sk-after-fit`** (`css/fit.css`, K184): an animation with this class stays paused until the screen's
  fit has settled (`data-sk-fit-scale` is set on the fitted root before its first paint) and then runs, so
  a game's entrance, drum or ball animation does not play while the fit still restyles the screen.

### Changed

- **A fit costs fewer layouts of the whole screen** (K184, BACKLOG 158): the next scale tried is where the
  line through two measurements crosses the room, and straight the ceiling where the parts take no more
  room at a larger scale (was: doubling steps); the parts that end at the box edge are read in one layout
  (`naturalBottoms`) instead of one each; the scale a search ends on is not measured a second time. The
  largest scale that fits is the same as before (a test compares it with a brute force over random rooms).
- **A look that finds the same scale writes nothing** (found by the fit proof, red since v0.64.0): the one more
  look 300 ms after a fit for a reason from outside set `data-sk-fit-scale` to the value it already had, which a
  mutation observer sees as a fit; the attribute is now written only when it differs
  (`showcase/fitGuaranteeFill.spec.ts`, `src/fitSettle.test.ts`).
- Docs: the owner's decision that "More below" also shows for a panel's rounded bottom edge (K183) and the
  closing of BACKLOG 160 are on master since #179.

## [0.64.0] - 2026-12-15

A game adopts this version in place of v0.63.2 (docs/DELIVERY.md "v0.64.0 for the games"). The probe has
new checks, so a game's first comparison after adopting also shows findings of those checks.

### Added

- **The probe reports three more faults** (sweep and played match): `coveredParts`, an opaque part
  lying over text or a control; `emptyPanels`, a panel that shows its heading and controls but no
  rows or content; `twinRows`, a list row seen both in the list and pinned.
- `buildStamp` marks a working tree with uncommitted changes (`-dirty`).

### Changed

- **A played match's findings while something moved are a class of their own** (`data-sk-motion`, or an
  animation that ends): listed apart in the page and in `compare.md`, each with its picture, with
  their own NEW / GONE / STAYED. A NEW one still fails the run.
- The comparison keys a finding in a list by the row's place, not by the name a test id carries; the
  probe's element names say the row (`{row 3}`).
- **A screen fitted again is measured, not restyled** (K180): the search starts at the last scale, and
  where nothing on the screen became smaller and it still fits, nothing is written and no frame is
  lost. A new screen starts at the predicted scale. The scale at rest is the same as before.
- `--sk-fit-page` on `<html>` is `max(1, scale)`, written only where it changes, and is not taken off
  between two fits of one screen: a refit no longer restyles the whole page at every step.
- Content that grows past its box while the box keeps its size (a later badge, a longer name,
  another digit) is fitted again.

### Fixed

- A width a fraction of a pixel past its box no longer shrinks a screen: the fit's width check takes
  the same 1 px rounding its height check does (a Bingo classic result at 1279x663 was drawn at the
  floor, 0.61, for a column ending 0.28 px past the edge). A width more than 1 px over still shrinks,
  and the height is judged as before, even where the width uses more of its room.
- The probe clips at a box's padding box, as a browser does: a row under the "More below" strip or
  the whole-row cut is no longer counted as seen ("the same row twice" with one row in sight) or as
  cut text.
- The probe no longer calls a panel empty whose rows a box around it has scrolled out of view.
- **Above the dock nothing is cut without being told.** The docked screen's content box is the one
  box that scrolls there, in both layouts, and says "More below" (`dock.css` brings
  `scroll-box.css`): a phone's scrolled unmarked, a desktop's ran behind the strip. The result frame
  inside it no longer scrolls on its own, and its reveal and placings boxes say "More below" too and
  show whole list rows (`frames.css` brings `scroll-box.css`).
- A screen fitted inside the docked screen is fitted to the box above the dock, not to the page.
- The result's first part takes off what a game's wrapper adds under it: a result that fits no
  longer scrolls by those few px. In the wide board layout the placings scroll where they are higher
  than the part, instead of being cut.

- **A whole-row box is whole from its first painted frame.** The sign, the cut and the fit act in
  one step before the paint (`src/refit.ts`): up to v0.63.x each waited for its own frame, so the
  first one showed half a line under "More below".

- **A name in a result is no longer broken in two beside other text.** The result wraps at spaces;
  only where a single word is longer than its line does it break inside it (`break-word`, with
  `data-sk-wide` as the fallback for flex rows and tables; K177). A game's own
  `overflow-wrap` override of this may go.
- **A part that grows into free room no longer shrinks the screen.** A flexible stage with a bar below
  it was counted at its grown height, so the screen never fitted and stood at the floor scale (Cases'
  organiser drew a smaller stage than the players). Growth in a flex column is now left out of the
  measure; a least height stays. A part that is or holds a scrolling box counts as before.
- **A fit that tries a scale above 1 no longer restyles the whole page** (BACKLOG 158). The page's
  fit was a custom property on `<html>`, so every element heard each scale tried. It is now in one
  rule for the kit's bars (`.sk-header`, `.sk-game-bar`, `.sk-phase-strip`) and, for scripts, in
  `data-sk-fit-page` on `<html>`. `--sk-bar-scale` is defined on those bars, no longer on `:root`.
- **A name after a long sentence in a result headline is seen** (BACKLOG 172, K177). The headline is
  no longer held to two lines: it shows whole, and the screen is fitted around it. A headline that
  took two lines or fewer looks as before.
- **The open chat stays on the screen where very little is left above the keyboard** (audit F4). The
  sheet keeps its least height; where the room above the bar is smaller, it now lies over the bar
  instead of reaching past the top of the screen.
- **A change of the browser's font size reaches the whole kit** (audit F8). The reserved space for
  the chat to come, the call slot's low form and the header's fold heard a resize only; they now
  follow the same notice as the page's marks.
- **A fit is no longer stale after a window resize** (BACKLOG 161). The screen was fitted before the
  game had rendered its layout for the new window, and smaller content in a box of the same size asked
  for nothing. A fit for a resize, a font or a view now looks once more 300 ms later.

### Migration, per game

- **Bingo, Mini Games, Cases:** a game that gives `.sk-docked-main` the class `sk-scroll-box`,
  `useScrollHint` or an `overflow-y` of its own may drop them. A game that reads `--sk-bar-scale`
  outside `.sk-header`, `.sk-game-bar` or `.sk-phase-strip` no longer finds it on `:root`.

## [0.63.2] - 2026-12-14

A game adopts this version in place of v0.63.1.

### Fixed

- **`sk-preview` takes its port by `--port` again** (K178): required, with no default. v0.63.1 took it
  from the game's `"seasonalKit"` entry, whose port is the game server under test; the preview is a
  second server and must not share it.

### Changed

- Development dependencies and CI: the minor and patch updates (pnpm 12.29.0, Playwright 1.66.0, Vite
  8.4.2, jsdom 31.2.0, typescript-eslint 8.75.0, knip 6.55.0, lefthook 2.3.2, CodeQL 4.39.6). No peer
  range changes. The leak test leaves out the timer jsdom 31.2.0 sets for its own style updates.

### Migration, per game

- A game that starts `sk-preview` with `--port` changes nothing; one that relied on the default 4400
  names a port of its own.

## [0.63.1] - 2026-12-14

The name rule (K177) and each game's own ports (K178): the closed chat bar and a plain list's row
look different with a long name.

### Changed

- **A shortened name keeps at least its first 10 characters** (K177). The closed chat bar's newest
  line shows an author's first 10 characters as a part of their own, which is never cut; the rest
  takes the ellipsis, the whole name is the line's tooltip and the button is named with it in one
  piece. The line's words are as before.
- **A plain list's row is never wider than its list**: a word of a name longer than a whole line
  breaks, where it was cut before (it amends K148). Values and ranks stay in one piece.
- **sk-play and sk-compare take the game's own port and folder, and check whose server they measure**
  (K178): `"seasonalKit": { "game", "port", "folder" }` in the game's package.json, no shared default;
  before anything is measured the server's build badge must name the game and commit under test.
- **sk-preview listens on the port of the same entry** (K178): `--port` and the default port 4400 are
  gone; without the entry it does not start.

### Fixed

- **Four probe checks offered the page no break** (BACKLOG 171): `fixedOverlaps`, `collapsedFits`,
  `signJumps` and `signWords` now answer in steps like the rest, so a played match can paint inside
  them.

### Added

- `buildStamp(game)` in `@seasonal/kit/vite`: the server's build badge.

### Migration, per game

- A game that runs sk-play or sk-compare adds the `"seasonalKit"` entry to its package.json and
  `buildStamp('<game>')` to its Vite plugins (HANDBOOK "Ports and folders of a game"); without them
  both tools stop with a message that says so.
- A game that runs sk-preview adds the same `"seasonalKit"` entry, drops `--port` from its command
  and names the entry's port in its preview's public address.
- Look at a long name in the closed chat bar and in your plain lists; the result headline shows two
  lines, so put the winner's name within them.

## [0.63.0] - 2026-12-13

The size and layout freeze ends (K176). This release fixes the open defects and adds the run comparison (K175).

### Added

- **sk-play compares each run with the previous one of the same branch** (owner decision of 2026-12-13: a
  repair must not create a new fault; a list's rows, whose test ids carry the item, are matched as one row):
  a NEW / GONE / STAYED table with phase, role, window and match time and
  the counts by kind, in the output and in `compare.md`; `playMatch` throws where a finding is NEW, after it
  has written its reports. A game whose play spec caught every error as "the match did not run" shows the
  message instead.

### Fixed

- **Parts that could shrink to nothing have a least size** (BACKLOG 165): a box that scrolls and has no least
  height of its own (or 0) keeps one row and its strip (`data-sk-floor`; a game's own floor stands), the glossy ball 24 px, the open chat of a tall phone its head and one line above a keyboard, the
  closed chat bar's newest line 6em or 60 % of the bar. A part above its least is as before.
- **In a browser without `computedStyleMap` (Firefox) an empty part is measured as before**, so a part whose
  height is in % is not taken for a height of its own and the screen can still fit.
- **A played match is no longer moved by the probe.** The "content under the sign" rule scrolled each list to
  look half way and at its end; it now looks once, which covers all three (the strip lies outside what
  scrolls), and the height check puts back every scroll position it moved. Its findings no longer carry
  "(rest)", "(mid)" or "(end)".
- **A pass holds the page in short slices**: the checks that go through many elements pause between two of them,
  not only between checks. In the release gate the median of a pass's longest slice is 14 to 21 ms (v0.62.1: 38
  to 123 ms); a few passes still have a slice over 50 ms (BACKLOG 171).
- **An open header menu is no longer "content under the sign"** (BACKLOG 164): only the box's own content counts.
- **The fit counts an empty part's own height** (BACKLOG 170): a part with nothing in it and a set height that
  ends at the box's edge (Mini Games' least row of a list) was measured at no height and dropped out, so its
  screen was 1 to 1.3 px over. Such a screen now settles a step (0.01) lower.
- **The fit sees content past the edge of a root narrower than its box** (BACKLOG 159): where a part's content
  spills past the fitted root's right edge, the root's width is the room (Bingo's standings column in the
  standalone game, up to 46 px past it). A game no longer needs `self: true` for that.
- **A screen is no longer painted over its box when a part appears beside it** (BACKLOG 155): the fit waited
  for the next frame, so the over screen stayed painted while the fitting ran. A new size that comes with a
  change of the page's content is now fitted before the paint.
- **No "ResizeObserver loop" notice from a scroll box's tab stop** (BACKLOG 154): it added a scrolling
  ancestor to its size observer inside that observer's own delivery; it does so in the next frame.

## [0.62.1] - 2026-12-13

Fixes to the played-match tool sk-play (BACKLOG 167, 169). No change to any screen or size.

### Fixed

- **A probe pass no longer stalls the match** (BACKLOG 167): the text-size rule adds far fewer measuring boxes,
  two other rules do less work for the same findings, and sk-play runs the checks in slices with the page free
  between them. On the kit's showcase page at 1280 x 630 @ 1.5 the page was held 349 ms at once before and
  56 ms now, a whole pass 113 ms. In Bingo's demo match, on a loaded machine: 772 ms before, a longest slice of
  50 ms in the median now (99 ms at the 90th percentile).
- **The probe's cost line** now gives the longest unbroken slice of a pass and the whole pass, and names every
  check, the cut texts and the fitted roots included (they were not timed, so "slowest part" could mislead).

### Notes

- BACKLOG 169 needed no change of the rule: a play script that leaves out `declared` reports the game's decided
  sizes as findings. Pass what the game's sweep is given.

## [0.62.0] - 2026-12-13

List boxes that scroll show whole rows only (owner decision of 2026-12-12, K173, BACKLOG 156).

### Added

- **Whole rows in a scrolling list box**: `<ScrollBox wholeRows>`, or `useWholeRows(ref)` on a game's own scroll
  box, both in `@seasonal/kit/react` (`src/wholeRows.ts`, `src/wholeRowsPlan.ts`; from Bingo's `useWholeRows`).
  Above the "More below" strip only whole rows show, at rest and after each scroll: the box's transparent bottom
  border widens by what is left of a row (`--sk-scroll-cut`), so its outer size and everything around it stay.
  Rows of one or mixed height, grids of cards, groups under headings (a heading is never the last thing shown,
  `data-sk-row="head"` for a game's own) and sticky heads and rows are handled. A row that a transform is still
  moving (a rank rising into place) counts where it will rest. Under a heading whose card is too high to
  follow it the box rests a step further, on the card. Where not one row fits, nothing is cut. A box with sticky
  rows no longer takes part in the browser's scroll anchoring: a head that grows with the scroll position (Mini
  Games' pinned own row) otherwise set the box jumping without end.

### Migration, per game

- **Mini Games:** `useWholeRows(body)` in `RoomPanel`, `wholeRows` on the ranking, "Just in" and the round log
  (DELIVERY "v0.62.0").
- **Bingo:** delete `useWholeRows.ts` and use the kit's in its four places; `data-sk-row="head"` on the group and
  divider rows.
- **Cases:** `wholeRows` on the registration board's and the lobby's `ScrollBox`.

## [0.61.0] - 2026-12-12

Proof by a played match (owner decisions of 2026-12-12, K171, K172): the rule, and its tool sk-play. No visible
change in the games.

### Changed

- **The probe's text-size rule measures in one style pass** (`src/testing/probeText.ts`): the same findings; on a
  large page the rule took about 330 ms a pass and now 60 to 100 ms.

- **K169's "compute, do not look" is now "compute and look"**: numbers say whether a rule holds, a person looking at
  the full-size picture says whether it makes sense.
- **A change that can alter a screen is proven by one played demo match** (HANDBOOK "A played match proves it"):
  animations on, every role, three windows, the hard cases forced, the probe following the whole match, pictures looked
  at by the author and then the planner. The full sweep runs only at night; only the last run's pictures are kept.
- **Every rule that lets a part shrink or grow states where it stops** (HANDBOOK "Where a part stops shrinking or
  growing", with the kit's rules; four without a stop point are BACKLOG 165).
- **Releasing** (RELEASING.md): a release that can alter a screen is proven in each game before it is tagged; the
  delivery proof runs on the branch and is recorded in the release's own PR.

### Added

- **sk-play** (`playMatch`, `PLAY_DAY`, `PLAY_NIGHT` in `@seasonal/kit/testing`; `src/testing/play*.ts`): a game's
  demo match played in every role and window and watched all the way through, the probe every 5 seconds and at every
  change of phase, one self-contained picture page (HANDBOOK "The played match").
- **A reusable workflow `.github/workflows/play.yml`**: the nightly windows on a game's schedule, report only, the
  pictures kept one day.
- DELIVERY: the delivery records of v0.60.4 and v0.60.6.
- BACKLOG 165 (parts without a stop point), 166 (the sweep does not reach played states); 158 notes Bingo's fix of the
  drum stall at its cause.

### Migration, per game

- **Every game:** take "A played match proves it" and the stop-point rule into its `CLAUDE.md` and check sheet; write
  the demo match with the hard cases and its start button on the test server, the play script, `data-sk-motion` on
  moving parts and the nightly call.

## [0.60.6] - 2026-12-12

Findings of Cases and Bingo on v0.60.5: tools and one variable. No visible change in the games, no change to any size;
the freeze stays.

### Added

- **A compare screen may advance the clock** (`SweepScreen.advanceClockMs`, `src/testing/compareCapture.ts`): after the
  screen opened, the page's fixed clock is set that many ms past `COMPARE_INSTANT`, the same in both runs, so a screen
  that advances on time (a ceremony) reaches its end. The sweep ignores it; unset, the clock does not move.

### Changed

- **`--sk-scroll-fade-height` is defined on `:root`** (`css/scroll-box.css`), not on `.sk-scroll-box`: the same formula,
  the same strip, readable by a parent of the box too (it read 0px there).

### Fixed

- **The probe no longer reports text that ends in an ellipsis on purpose** as cut: where the nearest clipping box has
  `text-overflow: ellipsis`, it is no cut. An element with `text-overflow` and no clip is no longer reported either (it
  draws no dots and cuts nothing).
- **The probe bounds SVG content by what is drawn** in a fitted root: a shape's own box through its transform; a group
  draws nothing of itself, so a turned group's box is no content.

### Migration

- **Cases:** replace the mirrored formula of the strip with `var(--sk-scroll-fade-height)`; a screen that runs on time
  may set `advanceClockMs`.
- **Bingo, Mini Games:** nothing to change.

## [0.60.5] - 2026-12-12

The "More below" strip is as high as the words need (K170, owner decision of 2026-12-12, `docs/notes/strip-room.md`). A
size change inside the K170 fix: nothing else changes, the freeze stays.

### Changed

- **`--sk-scroll-fade-height` is `calc(var(--sk-font-size-small) + var(--sk-space-1))`** (`css/scroll-box.css`): 1.375rem,
  22 px at a 16 px root, instead of `calc(var(--sk-space-3) * 1.5)` (2.25rem, 36 px). The words stay centred in the strip,
  at the small text size, in the muted colour. A box with the strip shows more rows (Bingo's final placement at
  1280 x 630: 8 of 13 whole rows, 7 before).

### Migration

- A `min-height` floor that adds `var(--sk-scroll-fade-height)` follows with no edit; one that wrote 2.25rem or 36 px for
  the strip writes the variable instead.
- **Bingo:** remove the result page's `--sk-scroll-fade-height: 0px` override (`dock.css:67-72`), so the hint shows.
- **Mini Games:** nothing to change for the strip; "Next round" has 0 whole rows from its own layout
  (`roomResultSide.css:44-70`), a finding for Mini. **Cases:** nothing.

## [0.60.4] - 2026-12-12

"More below" no longer lets rows pass under it, and no longer changes the box's size (K170, BACKLOG 153). A defect
fix under the freeze: no new size, threshold or game rule.

### Changed

- **The sign's strip is the scroll box's own bottom border** (`css/scroll-box.css`). While a box scrolls
  (`data-sk-scrolls="true"`), it has `border-bottom: var(--sk-scroll-fade-height) solid transparent`
  (`--sk-scroll-fade-height`, the sign's line height, now a registered length). The kit sets `box-sizing: border-box`
  on `.sk-scroll-box`, so the outer height is the same with the strip and without it. The words are the box's
  `::after`, out of flow (`position: fixed`, anchored to the box), drawn over the border: no row lies under them.
  They need anchor positioning (Chrome 125, Firefox 147, Safari 26); without it the strip stays and the words are not
  drawn.
- **The words show only while the box's bottom edge is visible** (`src/scrollMore.ts`): `watchMore` also marks
  `data-sk-edge` (`cut` or `seen`) from one IntersectionObserver, so a box an ancestor clips in part shows no words
  outside its visible part.
- **"Scrolls" is judged with the strip released** (`src/scrollMore.ts`), so the strip cannot decide whether it stays.

### Removed

- The sticky line, the line hold of 0.60.3 and `--sk-scroll-fade` (the colour of the old line fade). A game that set
  `--sk-scroll-fade` deletes it.

### Fixed

- **A box that gets room after a window resize drops the sign** (Bingo, held match, 1024 x 600 to 1280 x 630 and
  1279 x 663 at 150 %): the strip is judged by the content alone.
- **A change seen in a ResizeObserver callback is written a frame later**, and `fitScroll` starts the watcher in a
  frame, outside the fit's own observer delivery, so the watcher causes no "ResizeObserver loop" notice.

### Added

- **Probe checks** (`src/testing/probeSign.ts`, in `probe`, `sweep` and the lines): `signOverlaps` (content under the
  strip, at rest, mid and at the end of the scroll), `signJumps` (the outer height changes when the strip shows or
  hides) and `signWords` (the words' box lies in the box's own strip and in its visible part, also inside a
  transformed ancestor or a clipped box).

### Migration, per game

- **Every game:** delete `--sk-scroll-fade` where it is set. A game that reads the strip's height keeps using
  `--sk-scroll-fade-height`. A box with `box-sizing: content-box` of its own, or a `min-height` floor that counts the
  strip, adds `var(--sk-scroll-fade-height)` to the floor. The exact lines per game are in
  [docs/DELIVERY.md](docs/DELIVERY.md) and [docs/ADOPTION.md](docs/ADOPTION.md).

## [0.60.3] - 2026-12-11

Defects of the fit's guarantee (K168) and of its tools, found by Mini Games (rounds 15 and 16), Cases and Bingo (§28)
on v0.60.2. A defect fix under the freeze: no new size rule, no change to floors, ceilings or the 14 px text floor.

### Fixed

- **A fit root that is a row of a grid keeps its content's height in the phone view** (`src/fitGrow.ts`, `css/fit.css`).
  While the fit measures and runs, the grid that holds the root has `height: auto` (`data-sk-fit-grow`), so a row of
  `minmax(0, max-content)` takes its content instead of 0 px; the mark goes with the fit.
- **A fixed part squeezed by its layout is counted at its natural height** (`src/fitMeasure.ts`), also where a grid
  or a height the root is given shrinks it, so fixed parts that overlap no longer count as fitting; a root with a
  height of its own below its box's is measured against that height (Bingo §28: the standalone spectator).
- **A box that scrolls by design is not hidden content** (`src/fitMeasure.ts`): `overflow` auto or scroll counts by its
  own box; only `hidden` and `clip` hide.
- **A box with no height around content is never a fit** (`src/fitMeasure.ts`, `src/fitSettle.ts`): a fitted root laid
  out 0 px high while content stands in it was measured as 0 and settled at the ceiling (Mini Games' scene object at a
  32 px root font); it now takes the floor and scrolls, as any screen that does not fit.
- **"More below" has a line of its own** (`css/scroll-box.css`, `src/scrollMore.ts`): the strip is a line the box
  reserves while it scrolls, so no row lies under the words; the thin scrollbar rule and the fade's look stay.
  `--sk-scroll-gap` is gone.
- **A scroll box whose height follows its content no longer resizes on every frame** (`src/scrollMore.ts`): the
  "ResizeObserver loop completed with undelivered notifications" notice, about 40 a second in Cases' start card at a
  32 px root font. The strip's line made such a box taller, so it read as not scrolling, lost the line, shrank and
  scrolled again. A box that has grown by no more than the line since it came on keeps `data-sk-scrolls`.
- **The preview frame takes no window space** (`src/testing/standInSwitch.ts`): the game's frame has the website's size.

### Added

- **The probe names fixed parts that overlap** (`fixedOverlaps`) **and content in a collapsed box** (`collapsedFits`),
  and **waits until no animation or transition runs** (at most 2 s, then measures and says what still moved in
  `moving`; `intendedMotion` is excused). Sweep lines: "fixed parts over one another", "content in a collapsed box".

### Docs

- **Working principles for every repository (K169, owner decision of 2026-12-10).** HANDBOOK "Working principles":
  one solution for everyone, the goal in numbers first, compute do not look, cause before fix, done means frozen;
  the fit (K155, K156, K168) is the first application. CLAUDE.md names them, ADOPTION asks a game's `CLAUDE.md` to
  link the section. No source, CSS or test change.
- K168's corrections of 2026-12-11 (DECISIONS); BACKLOG 151 and 152 (wishes "after the freeze").

### Migration, per game

- **Every game:** no change is needed to take 0.60.3. A fit root's own row floor is not needed any more.
- **Games with their own "More below" line:** remove it (Mini Games' RoomPanel); the kit's strip has its own line.
  A game that set `--sk-scroll-gap` removes it.
- **Bingo:** `self: true` may go for the standalone spectator once its sweep passes without it.
- **Mini Games:** the scene round's fixed screen in the phone view (`docked.css`, `overflow: hidden` and
  `container-type: size`) is the game's own size rule (K155) and leaves a 0 px object row; the probe now names it as
  "content in a collapsed box".

## [0.60.2] - 2026-12-10

Defects of the fit's guarantee (K168), found by Bingo adopting v0.60.1 (its kit-adoption §27). A defect fix under the
freeze: no new size rule, no change to floors, ceilings or the 14 px text floor.

### Fixed

- **A layout that fills its box fits** (`src/fitMeasure.ts`). A grid or flex that takes the height the docked strip
  leaves (K127) is as high as the box at every scale, so it left no pixel back and never fitted: it settled at the
  floor, 0.6. A part that ends flush with the box's bottom edge is now measured at its natural height (its stretch
  turned off for the measure and put back), so what counts is content that does not fit; a part past the edge, or
  content too high at its natural height, is over as before, and a reported fit still shows no scrollbar and nothing
  over.
- **The settled scale is the largest of a fixed grid and never falls as the window grows** (`src/fitSettle.ts`, moved
  out of `src/fit.ts`). It is the largest hundredth at which the parts fit, found by halving between a scale that fits
  and one that does not; the first guess changes the speed, never the result. It was within 1 % of the largest, and
  where it fell inside that depended on the first guess.
- **A fit whose result changes its own box settles** (`src/fitFollow.ts`, moved out of `watchFit`). The size the
  fitting left is noted, so it is not a reason to fit again, and a new size that follows a fitting within a second with
  nothing from outside to explain it (the window, a font, the view) fits again at most three times in a row. A reason
  from outside, or a size that comes later, starts the count again.
- **The probe accepts the kit's own grown bars** (`src/testing/probeText.ts`): a text size also passes at the
  `--sk-bar-scale` the page resolves where the element is (the app header, the game bar and the phase strip grow by it,
  each size never past the next larger token; the header may take a scale of its own between 1 and the page's).

### Changed

- **sk-compare takes four pictures per screen** (`COMPARE_SIZES`): 1920 x 950 and 390 x 844 as before, and the owner's
  two windows, 1280 x 630 and 1279 x 663 at a device pixel ratio of 1.5 (a `Size` has an optional `scale`). The
  pages of the last two have that ratio; the pictures keep the window's CSS size.

### Added

- The fit's proof has a screen that fills its box (`?screen=fitted&fill`) and a second spec,
  `showcase/fitGuaranteeFill.spec.ts`: the same scale as the screen that does not fill, never a smaller scale in a
  larger window (by height and by width), no off-scale text in the probe at 1920 x 1080 and 1280 x 720, and a quiet
  page after the fit.

### Migration, per game

- **A game that measured its own box to avoid a fit loop** (Bingo's host console against the docked box) may go back to
  the docked box: the fit settles. Look at the screen once at 1920 x 1080 and 1280 x 630 at 150 %.
- **A game whose screen fills its box** (a grid or flex that takes the height that is left) now fits: its scale is no
  longer the floor, so look at it once at 1280 x 720.
- **The probe's header findings disappear**: the app header, game bar and phase strip text no longer shows as
  `textSizes`; a game keeps no list for them.
- **sk-compare makes four pictures per screen** instead of two: the compare folder is twice as large and takes longer,
  and the owner sees the screens at the two 150 % windows too.

## [0.60.1] - 2026-12-10

The app header grows with the page's fit too (K168; owner decision of 2026-12-09: header and game bar grow on large windows).

### Changed

- **The app header grows by `--sk-bar-scale`** (the variable v0.60.0 added; no second one): padding, gaps, the
  emblem, the nav pills, the account's buttons and chip, and the text, each text size never past the next larger
  token. The 44 px targets stay and below a page fit of 1 nothing changes.
- **The header's fold is decided at scale 1**, so it is the same as before and never depends on the fit; an
  unfolded header then grows only as far as it keeps one row (`useHeaderFold`, which also measures again when the
  page's fit changes, the new `sk-fit-page` document event of `src/fitPage.ts`).

### Added

- The fit proof's test screen carries an app header, and `showcase/fitGuarantee.spec.ts` checks the header and the
  game bar at 1920 x 1080 (scaled) and 800 x 500 (not).

### Fixed

- The "one row" layout spec compares the items' vertical centres, not their tops (a taller brand is no second row).

### Docs

- docs/DELIVERY.md: the v0.58.0 entry (from its night sheet) and the v0.60.0 delivery proof.
- docs/OPEN.md: from v0.60.1 the kit's sizes and layout are frozen until a game is in production.

## [0.60.0] - 2026-12-09

The fit's guarantee for every game (K168; owner decision of 2026-12-09, found with Mini Games).

### Changed

- **Fits means not one pixel over** (K168). `settle` keeps 1 px of the box back for rounding (it let 0.5 px over)
  and counts a root's own padding and border after its last part, so the final overflow is 0 px on both axes at
  any browser zoom or display scale.
- **The fit refits on every root-font change.** `watchFit` listens to `viewMarks` (load, resize,
  `sk-root-font`) and, new, to the root font size itself (a 1 rem gauge), so a browser font setting refits
  without a resize.
- **The game bar and the phase strip grow with the fit above 1**, by `max(1, --fit)` up to the shared 1.5
  (`--sk-bar-scale`); below 1 and for the 44 px targets nothing changes.
- `useScrollHint`'s watcher is `watchMore` in `src/scrollMore.ts` (no change for a `ScrollBox`).

### Added

- **The last resort, `data-sk-fit="scroll"`**: at its floor and still over, the fitted root and its box are
  marked, the box scrolls as a whole whatever `overflow` a game gave it, with the thin scrollbar and "More
  below"; otherwise `data-sk-fit="fit"`. The probe's new finding `fitScrolls` reports a `scroll` mark at
  1024 x 600 or more at the default root font in the desktop layout.
- **The fit's proof**, `showcase/fitGuarantee.spec.ts` (23 windows, root fonts 24 and 32, a window under
  1024 x 600), run by the sweep workflow's new `fit` job and nightly, not per pull request.

### Fixed

- The 0.59.0 entry called `useViewMarks` new: it is internal (not exported); a game uses `useDockView`.

### Migration, per game

Every game, on moving to v0.60.0 (ADOPTION.md "The fit's guarantee"):

- Remove any zoom or size rule of your own on a fitted screen, and any `overflow: hidden` on a fitted box.
- The bar grows on large windows: look at the screens at 1920 x 1080 once.

## [0.59.0] - 2026-12-09

Every shared switch point in root-font steps (K167; owner decision of 2026-12-09, on Bingo's sweep 48378286077).

### Changed

- **The phone layout and every other shared switch point follow the root font** (K167). Bingo's sweep on
  v0.58.0 had 73 findings at the 32 px root font: a 1280 x 720 window at 32 px kept the desktop layout and the fit
  hit its 0.6 floor. The same points, no new one (K155), now measured in rem (the px value at a 16 px root font
  divided by 16): the phone under 56.25 rem wide or in portrait, its steps at 40, 37.5, 25 and 22.5 rem, the low
  strip under 47.5 rem high, the phone's open chat at 40 rem high, "Signed in as" from 100 rem, the result's two
  columns from 56.25 rem. One function, `src/viewMarks.ts`, decides from the window's size and the computed root
  font size, on load, resize and `sk-root-font`, and marks `<html>`; the kit's CSS switches on the marks and has
  no media query on a width, height or orientation. `useDockView`, `useHeaderFold` (`foldBelow` counted at a
  16 px root font), `useDockReserve`, `CallSlotBox` and `SharedCallSlot` read the same function. At a 16 px
  root font nothing changes at the kit's check sizes (a square window is a phone in the script too, as it was in
  the CSS).

### Added

- **Marks on `<html>`** besides `data-sk-view`: `data-sk-under-640`, `-600`, `-400`, `-360`,
  `data-sk-two-columns`, `data-sk-signed-in-as`, `data-sk-low-strip`, `data-sk-low-sheet`. A kit component that
  has a switch point marks the page itself through an internal hook, `useViewMarks` (not exported: the dock,
  game bar, header, back link, result, call slot, ball, phase strip); `useDockView` does too.
- The showcase shows 1280 x 720 at a 32 px root font (`showcase/switchPoints.spec.ts`).

### Migration, per game

Every game, on moving to v0.59.0 (ADOPTION.md "The switch points in root-font steps"):

- Nothing for a game that follows K155. A game that used a px media query for a kit switch point (forbidden by
  K155) moves to the marks.
- Look at the screens at 1280 x 720 with a 32 px root font once: they are now the phone layout.

## [0.58.0] - 2026-12-09

The collected game wishes and findings of the owner's release of 2026-12-09 (K157 to K166).

### Added

- **The chat tells the website its view** (K160; owner decision 2026-12-07). The website chat frame posts
  `{ type: 'view', view: 'strip' | 'open' }` to the embed on connect, on every change and after every `ready`;
  `DockSight` carries `view`, `connectChat` takes `view`. The stand-in website records it.
- **The stand-in website sends a figure** (K161). Its authorize answer carries `X-Acting-User-Figure` for every
  member: one fixed figure per role, members cycling through four by id; `StandInMember.figure` overrides it.
- **`BackToCall` takes `callLabel`** (K162), the link's words; default "Back to the call". Bingo passes "Join the
  call" (owner choice of 2026-12-08).
- **A cheer pose** (K164): `figureSvg(spec, { view: 'full', pose: 'cheer' })` and `<Figure pose="cheer" />` raise
  both arms, static.
- **`<html data-sk-view="desktop|phone">`** (K164): `useDockView` marks the page's root, a CSS hook for a game's
  own rules by layout.
- **`FIT_FLOORS` and `FitFloors`** are exported from the entry (K158); `FIT_FLOORS.ceiling` is 1.5.
- **One nightly static-analysis workflow** (K165): `.github/workflows/static.yml` and the games' templates
  `docs/templates/static.yml` and `docs/templates/dependency-cruiser.cjs`: zizmor, actionlint, jscpd, Semgrep's
  default rules and dependency-cruiser, pinned, report only, nightly and by hand, never on a pull request.
  Stryker is left out (not shown to run under 30 minutes).
- **`--root <folder>` and `SK_COMPARE_ROOT`** name another root for the sk-compare folders (the option wins).

### Changed

- **The fit grows** (K158; Bingo wishes 1, 2 and 6, Mini Games). `settle` finds the largest scale at which the
  fixed parts fit, now above 1 as well, up to one ceiling for every game, 1.5. Growing is the default;
  `grow: false` keeps the old behaviour. Each scaled text size is capped at the next larger token
  (`css/fit.css`). The width counts as well as the height, the tighter axis deciding (`src/fitMeasure.ts`).
  The kit's own start card, countdown and result headline use the same capped sizes (the start title and the
  headline are never grown past their own size), and the probe accepts the grown sizes of a fitted root.
- **One property for the docked strip's height at every desktop height** (K159; Bingo wishes 5 and c, Mini
  Games). `--sk-dock-strip-height`, 100 to 190 px, on `:root` or any parent of the docked screen (so per
  screen); `dockStripHeight` and `useDockReserve(from)` read it. `--sk-dock-low-height` and `lowStripHeight`
  are deprecated (still working below 760 px high, removed in a later major).
- **The docked content is a Tab stop only while it scrolls** (K159), not always.
- **sk-compare refuses a run that copies nothing into the base** (K157; Seasonal Cases SC-N42). A `--run` that
  names no spec file (itself or in its package script) and comes without `--capture` is refused before
  anything is cloned, naming both ways out.
- **sk-compare deletes only what it made** (K157; SC-N43). A new run (and a failed one) deletes the game's
  version folders that carry a `.sk-compare` marker, never a file of the game's own; the game folder and the
  root go only when empty. `--clean` still deletes the whole game folder.
- **The probe measures in one unit under a page zoom** (K163; Mini Games' night sheet of 2026-12-09). The text
  tokens are resolved inside the text's own parent, a fitted root's client box is read in the rect's unit, and
  the 1 px box for screen readers is judged in page px: a game that zooms its root (CSS `zoom`) no longer gets
  "text size outside the tokens", "clipped fitted root" or a cut text from them. No change without a zoom.
- **`MID`, `buildOf`, `NECK` and `visuallyHidden` are no longer exported** (K164; used nowhere outside their
  file, knip clean).
- **Pester runs from `ops/test/run-pester.ps1`** (K166), so CI's call is one plain command.

### Docs

- No game-own rule for a window size or text size (K155, owner decision 2026-12-08): HANDBOOK and DECISIONS.
- Every repository keeps `docs/HOW-TO-CHECK.md`, the exact command for every check, read before the first
  check of a task and corrected whenever a check had to be searched (K156, owner decision 2026-12-09):
  HANDBOOK, ADOPTION, DECISIONS, CLAUDE.md, and the kit's own sheet.
- CLAUDE.md and HOW-TO-CHECK state the command guard's rule on quotes as it is (K166).

### Migration, per game

Every game, on moving to v0.58.0 (ADOPTION.md has the section of each):

- **sk-compare:** a run that names no spec file needs `--capture <files>`, or the run is refused before
  anything is cloned. A game that kept files of its own in its comparison folder no longer loses them: only
  folders with a `.sk-compare` marker are deleted (an old folder without one stays until `--clean`).
- **The fit grows:** a fitted screen now scales up to 1.5 where it has room, and its text up to the next
  token. Look at the fitted screens again on a large window. To keep the old size, pass `grow: false` in the
  fit options (`useFitScale`, `watchFit`); a game's own CSS that multiplies `--fit` without the kit's
  `--sk-fit-font-size-*` is not capped (K158).
- **The docked strip:** set `--sk-dock-strip-height` (100 to 190 px) instead of `--sk-dock-low-height`, which is
  deprecated and still works below 760 px high only. The docked content's group has no `tabIndex` of its own
  now: a test that expects one always must expect it only where the content scrolls.
- **The view message:** nothing for a game that frames the chat with `WebsiteChatFrame` in the dock: it is
  sent. A game with its own `connectChat` passes `view` to send it. The website shows its pin bar only in
  `open` (its own task).
- **The stand-in's figures:** a game's tests that read the member's figure now get one from the stand-in
  (`X-Acting-User-Figure`); a test that needs a fixed one passes `figure` in its `StandInMember`.
- **`BackToCall`:** a game that words the link itself passes `callLabel` (Bingo: "Join the call").
- **The probe:** a game that zoomed its root and exempted "text size outside the tokens" or "clipped fitted
  root" at its zoomed sizes can drop the exemption (Mini Games' O214).
- **Static analysis:** optional; copy the two templates (ADOPTION "Static analysis, nightly").

## [0.57.1] - 2026-12-08

A security patch: the website route copies and clears every identity header the website sends.

### Security

- **The route clears every identity header a browser sends** (K154; Bingo, Seasonal Cases SC-N41 and Mini
  Games, 2026-12-08). `ops/lib/website-route.sh` copied and cleared only seven identity headers, so a browser
  could send `X-Acting-User-Can-Test: true` (tester rights in a game that reads `canTest`),
  `X-Game-Testers-Only: false` (past "Coming soon") or `X-Acting-User-Figure` to the game beside the proxy
  secret. Its default list is now every header `identityFrom` reads (ten), kept equal by
  `tests/route-headers.test.ts`; a game's own `SK_ROUTE_IDENTITY_HEADERS` that leaves one out is refused and
  the missing headers are named; header names are taken in any case. `ops/test/website-route.test.sh` forges
  all ten in nginx and Caddy, on every path and on both sign-in answers, from a list of its own.

### Migration, per game

Nothing in the npm package changes. Each game that installs the route (docs/ADOPTION.md "The identity headers
in the route"): on the default list, adopt v0.57.1; with its own `SK_ROUTE_IDENTITY_HEADERS` (Bingo), add
`X-Acting-User-Can-Test`, `X-Acting-User-Figure` and `X-Game-Testers-Only` or drop the list; on a server,
run the installer's route step again after adopting. ADOPTION also has the player figure's steps
("The player figure", v0.57.0).

## [0.57.0] - 2026-12-07

The player figure (owner release decision of 2026-12-07), and the ops tests' shellcheck 0.12.0 fix.

### Added

- **The player figure** (K153, owner decisions of 2026-12-07). A small person drawn by the kit as SVG for the
  website profile and every game, from a short code; no uploaded picture, no gender stored. From `@seasonal/kit`
  (browser and Node): the catalogue of every part with an append-only id and an English name (`FIGURE_BODIES`,
  `FIGURE_BOTTOMS`, `FIGURE_PATTERNS`, `FIGURE_CLOTHING`, `FIGURE_SKINS`, `FIGURE_HEADS`, `FIGURE_EXPRESSIONS`,
  `FIGURE_HAIRS`, `FIGURE_HAIR_COLOURS`, `FIGURE_BEARDS`, `FIGURE_GLASSES`, `FIGURE_HEADWEAR`,
  `FIGURE_WHEELCHAIRS`, `FIGURE_ITEMS`), `figureCode` and the strict `parseFigure` (version 1: 19 characters of
  `[0-9a-z]`), the deterministic `randomFigure(seed)` (weighted, calm, and drawn from a frozen table of its own
  so a member's random figure never changes when the catalogue grows; half of the random figures hold nothing)
  and `figureSvg(spec, { view: 'full' | 'bust', expression, pose })`, built from tables and numbers only. Each
  moving part is its own group with its pivot at the joint, for animation later. From `@seasonal/kit/react`:
  `<Figure code | spec name view size decorative fallbackSeed expression pose />`. From `@seasonal/kit/server`:
  `identityFrom` reads the optional `X-Acting-User-Figure` header into `identity.figure` when `parseFigure`
  accepts it (absent or invalid: no figure, the member signs in as before); `IdentityHeaders.figure` is
  optional, so a game's own header names stay valid. The showcase has a Figures screen (`?screen=figures`,
  `showcase/figures.spec.ts`).

### Fixed

- **The ops tests pass shellcheck 0.12.0** (Renovate #152). `ops/test/website-route.test.sh` gives `grep -q`
  a here-string instead of a pipe (SC2337: under pipefail an early exit could fail the pipe and turn a match
  into a miss); `ops/test/admin.test.sh` copies with `cp -R` (SC2336) and guards `$work` in its `rm -rf`
  (SC2115). Tests only; nothing a game installs changes.

### Migration, per game

A minor release before 1.0.0; nothing a game must change to keep building. To show a player's figure, render
`<Figure code={identity.figure} fallbackSeed={identity.subject} name="…" />` (HANDBOOK "The player figure");
until the website sends `X-Acting-User-Figure`, every member gets their random figure.

## [0.56.0] - 2026-12-07

Four items (owner release decision of 2026-12-07): the sweep in parts fixed (both SC-N35 findings) and
proved on GitHub, the check tiers as one shared rule, knip as a nightly report, and bullets in prose
lists.

### Added

- **Check tiers** (K150). `docs/HANDBOOK.md` "Check tiers" is the one rule the games follow for what runs
  locally, per pull request, nightly and before production, the sabotage-proof scope and the short report.
  `.github/workflows/changes.yml` is a reusable change detection (taken from the website's `changes`
  job, fails closed): `docs_only` (root Markdown, `docs/**`, `reports/**`, `.github/**/*.md`, minus what
  `not-docs` names) and `image` (a Dockerfile, a compose file, a lockfile). The kit's `ci.yml` uses both:
  a docs-only change runs only `docs` (links and the changed files' format) and `gitleaks`; the new job
  `image` builds and scans the kit's test image (report-only) only when its files changed and daily.
  `tests/changes-workflow.test.ts` runs both steps on fixtures and a throw-away repository.
- **knip, nightly and report only** (K151). `docs/templates/knip.json`, a base config that knows the usual
  entry points no import shows (load tests, dev stubs, scripts and tools, e2e configs with their setup and
  teardown, lefthook, the pino-pretty transport), and `docs/templates/knip.yml`, a nightly and by-hand
  workflow that writes the findings to the run's summary and never fails (`--no-exit-code`; no push or
  pull request trigger). The kit runs both itself (`knip.json`, `.github/workflows/knip.yml`; new
  devDependency `knip` 6.49.0, pinned, for the nightly report). `tests/knip.test.ts`.

### Changed

- **55 internal exports are no longer exported** (knip's findings in the kit): the probe's in-page helpers
  (`probeBase`, `probeRules`, `probeTargets`, `probeText`, collected in their files' `BASE`, `RULES`,
  `TARGETS` and `TEXT`), constants and helpers of `preview`, `sweepAxe`, `sweepMotion`, the stand-in, the
  compare tool, and three types. None was reachable through the package's `exports`; the public API is
  unchanged. knip now reports nothing in the kit. `vitest.config.ts`'s header no longer writes the
  environment pragma in the shape a tool can read as a package name.

- **Lists in prose keep their bullets.** `@seasonal/kit/plain.css`: a `ul` or `ol` without a class or role,
  outside a `nav`, keeps disc (circle one level in) or decimal markers, outside its text with 1.5em of
  room, in the text's colour, in both themes, also under a game's reset of every list. `.sk-plain-list`
  and every list with a class keep their own look. The showcase's `?screen=plain` has a `#prose` section;
  `showcase/plain.spec.ts` checks it in both themes under such a reset, `tests/plain-css.test.ts` the rule.

### Fixed

- **The sweep in parts** (Seasonal Cases' findings SC-N35, 2026-12-07). `docs/templates/sweep.yml`: each
  part names its blob `report-<job index>.zip` (`PLAYWRIGHT_BLOB_OUTPUT_NAME`), so the summary's merge no
  longer fails on one `report.zip` written over the others. `src/testing/sweepShard.ts`: the units are
  counted over every `sweep` call of the process, so a spec that calls `sweep` once per screen is parted
  too (it was all in part 1, and parts 2 to n were refused); a call with nothing in its part walks nothing
  and returns 0. Proved on GitHub by the kit's own `.github/workflows/sweep.yml` (three parts over the
  showcase, `pnpm sweep`, `showcase/sweep-parts.spec.ts`), whose summary also checks that every screen was
  walked exactly once.

### Migration, per game

A minor release before 1.0.0; nothing a game must change to keep building. One line per item (detail in
docs/ADOPTION.md):

- **Sweep in parts** ("The sweep in parts", since v0.56.0): add
  `PLAYWRIGHT_BLOB_OUTPUT_NAME: report-${{ strategy.job-index }}.zip` to the sweep step's `env`; a game
  that divided its walks itself (Seasonal Cases, `e2e/sweepPart.ts`) deletes that file, calls `sweep` for
  every screen again and drops `shard: ''`.
- **Check tiers** ("The check tiers"): copy the four tiers into `CLAUDE.md`; in `ci.yml` add the job
  `changes` (the kit's `changes.yml`) and gate the full jobs on `docs_only` and the image job on `image`.
- **knip** ("knip, nightly"): add `knip` pinned, copy `docs/templates/knip.json` and `knip.yml`, teach
  the config the game's own entry points; never a pull request check.
- **Lists in prose** (HANDBOOK "The frameless look"): with `@seasonal/kit/plain.css` loaded, a `ul`/`ol`
  without a class shows its markers again even under a reset; a list meant bare takes a class or
  `role="list"`. Compare images may show bullets returning on text pages: that is the fix.

## [0.55.0] - 2026-12-06

The shareable parts of Seasonal Bingo Royale's arena look (its branch `feat/arena-look` at `1acb90d`), as
opt-in parts: nothing existing changes its look. A second release on the same day, on purpose.

### Added

- **The glossy ball** (K146). `@seasonal/kit/ball.css` and `<Ball name label tone color size face />`: a
  round shell in a season colour, the accent or a colour of the game's own, with a highlight at the upper
  left, darker edges and a soft shadow. Face `disc` (a white centre disc carries the label) or `tone` (the
  label on the colour, in the dark `--sk-color-on-season`, 4.5:1 or more on all four seasons and the accent
  in both themes). Sizes as tokens: `--sk-ball-size-large` (100 px at 1280 × 720), `-medium` (52 px),
  `-small` (36 px, 24 px under 600 px wide), each times `--fit`. No motion of its own; the game passes
  the accessible `name`. `css/ball.css`, `src/react/Ball.tsx`.
- **The small uppercase caption** (K147). `.sk-caption` in `@seasonal/kit/plain.css`: small (never under
  the text floor), bold, uppercase, letter-spaced, muted text (4.5:1 or more on the page and the surface in
  both themes). Tokens `--sk-caption-size`, `-letter-spacing`, `-color`, `-space-above`, `-space-below`.
- **The plain frameless list** (K148). `.sk-plain-list` (and `--dense`) in `plain.css`: no panel, no box
  per row, a thin divider above each row after the first. Normal rows 36 px high and 4 px apart,
  dense rows 24 px and 2 px (Bingo's dense rule), as tokens `--sk-list-row-height`, `-gap`, `-height-dense`,
  `-gap-dense`. A name is never broken inside a word; it moves to the next line as a whole. It lies in a
  `ScrollBox` with the K143 fade as it is.
- **A frameless `.sk-panel`** (K149). `.sk-panel--bare`: a layout box with no border, ground, radius,
  shadow or side padding, the same things `ResultFrame frameless` (K144) takes off. `css/components.css`.
- The showcase's `?screen=plain` shows all four in both themes (`showcase/plain.spec.ts` measures them at
  1280 × 720 and on a phone); `tests/plain-css.test.ts`, `src/react/ball.test.tsx`.

### Migration, per game

A minor release before 1.0.0; nothing a game must change to keep building, and every part is off until a
game imports `@seasonal/kit/ball.css` or `@seasonal/kit/plain.css`, or uses `sk-panel--bare`. No compare
image changes for a game that does not. Per game, see docs/ADOPTION.md ("v0.55.0"). Bingo's values became
the tokens: `--tone` is `--sk-ball-tone`; its 100, 52 and 36 (24 on a phone) px balls are the three size
tokens; its caption (14 px, bold, uppercase, 0.1 em, muted) is `.sk-caption`; its dense rows (24 px, 2 px
apart) are `.sk-plain-list--dense`; its `frameless.css` rule for `.sk-panel` is `.sk-panel--bare`.

## [0.54.0] - 2026-12-06

Six collected items (owner called the release on 2026-12-06).

### Added

- **A game may set the height of the docked chat strip in a short desktop window** (K142, owner
  decision 2026-12-06; Seasonal Bingo Royale wants 150). In a desktop window under 760 px high the
  strip is 100 px; `--sk-dock-low-height: 150px` (px, on `:root` or any parent of the docked screen)
  sets its own, kept between 100 and 190; unset is 100, as before. The call slot follows the strip;
  the sweep and the result's first-rows floor (K138) measure the real strip, so the first three
  places stay whole at any allowed height. New: `lowStripHeight()` (the clamped number, for a game's
  script), `callSlot`'s optional `stripHeight`, `useDockReserve` reads the token itself.
  `css/dock.css`, `src/dockStrip.ts`.

- **A frameless result frame** (K144, a wish of Seasonal Bingo Royale). `<ResultFrame frameless />`
  (`data-sk-frame="none"`) leaves out the kit's card around the parts: no border, ground or radius
  on the first part, the middle card, "more" and the dense variant's card, and no side padding.
  Heights, the first-rows floor (K138) and `useResultBox` behave as with the frame
  (`showcase/frameless.spec.ts`). The kit has no frameless `.sk-panel` variant yet; it is not built
  in this release. `css/frames-frameless.css`, imported by `frames.css`.

- **The sweep can run in parts** (K145, a request of Seasonal Cases: its full sweep takes about an
  hour). `SK_SWEEP_SHARD=i/n` in the environment, or `shard: 'i/n'` in the sweep's options (which
  wins), makes one run walk only its part: screen k of the walk is in part `k mod n + 1`, so every
  screen, and every combination of it, is in exactly one part, and screens that share one setup stay
  together. Unset, one part, as before. A malformed part and a part with no screen are refused.
  `docs/templates/sweep.yml` is now a matrix of three parts (each job its own stack and stand-in
  website) and one summary job that merges the parts' blob reports into one report and one list of
  findings. Parts make the sweep faster, not cheaper in GitHub minutes. Several pages inside one
  part are not built. `src/testing/sweepShard.ts`, `src/testing/sweep.ts`.

### Fixed

- **The stand-in's chat and call frames follow the preview's theme** (a finding of Seasonal Bingo
  Royale; `sk-preview` and the stand-in website only, nothing in a game's own build). In dark theme
  they were white boxes, and the call's label still said "theme light" after the game sent its
  `theme` message (the call's address names the theme once). Both pages now have a dark ground and
  light text for `dark` (`auto` follows the browser's scheme), and their label is written again
  from what they show. `src/testing/standInFrames.ts`, `showcase/dock-call.spec.ts`.

### Changed

- **"More below" is a soft fade, not a band** (K143, owner decision 2026-12-06; Seasonal Bingo
  Royale: the solid band with its top border cut list rows). The sign is a fade at a
  `.sk-scroll-box`'s bottom edge with "↓ More below" in it: clear at the top, the page's colour
  (`--sk-scroll-fade`, which a box on a surface or card sets to that colour) from 45 % down; no band,
  no border. Light and dark; the words are 4.5:1 or more on the page, the surface and the card
  (`tests/contrast.test.ts`, `showcase/scroll-box.spec.ts`). Same trigger, same screen-reader note,
  and the probe and the floors still count no cover. `css/scroll-box.css`.
- **The start card's title follows the window's height too** (a finding of Seasonal Cases, SC-N31).
  `--sk-start-title` was the width's size alone (`clamp(3rem, 2rem + 6vw, 5.5rem)`), 88 px at
  1920 × 950, a third of a short desktop window. It is now also kept under 8 % of the window's
  height (`min(5.5rem, 8vh)`). Measured at 16 px root font: 1920 × 950: 88 → 76 px; 1366 × 768:
  88 → 61.4 px; 1280 × 720: 88 → 57.6 px; 390 × 844 (phone): 55.4 px, unchanged; a window of
  1100 px or more high keeps its size. `css/frames-start.css`, `showcase/startTitle.spec.ts`.

### Migration, per game

A minor release before 1.0.0; nothing a game must change to keep building, and every item is off
until a game asks for it, except the three looks below. **Look at the compare images** (`sk-compare`):
"More below" is a fade now (K143), and the start card's title is smaller in a desktop window under
about 1100 px high (SC-N31). Per item: the chat strip's height is the game's own only with
`--sk-dock-low-height` (K142); the frameless result is `frameless` on `ResultFrame` (K144); the
sweep in parts is the new `docs/templates/sweep.yml` (K145); the preview's stand-ins follow the
theme by themselves. Per game, see docs/ADOPTION.md ("v0.54.0").

## [0.53.0] - 2026-12-05

The findings collected on 2026-12-04 and 05 (owner called the release on 2026-12-05).

### Added

- **The kit's own command guard** (`.claude/hooks`, this repository's Claude Code sessions only;
  owner decision 2026-12-05) also blocks the `EnterWorktree` tool, and judges the text of a command
  substitution, `$(…)` or a pair of backticks (also inside double quotes, not inside single ones),
  as a command line of its own: a chain, `git worktree` or a force-push inside it is blocked.
  Nothing in the package changes. Each repository's copy of the guard (the games', the website's)
  can take the same two additions (ADOPTION).

- **A scrollbar inside a kit scroll box shows only when it is needed** (K141, owner decision
  2026-12-05; a wish of Seasonal Bingo Royale). In `.sk-scroll-box` and in the result's reveal and
  placings boxes (`.sk-result-reveal`, `.sk-result-places`: CSS boxes of `ResultFrame`, not
  ScrollBoxes) the scrollbar is thin and transparent until the pointer is over the box, the box has
  focus inside it or it is being scrolled (`data-sk-scrolling`, 700 ms after each scroll, set by
  the existing scroll listeners of `useScrollHint` and `useScrollTabStop`, `src/react/scrollingMark.ts`).
  Touch devices (coarse pointer, no hover) are unchanged; "More below" and keyboard scrolling too.
  `css/scrollbars.css`, imported by `scroll-box.css` and `frames.css`; the thumb is 3:1 or more
  against its track in both themes (`tests/contrast.test.ts`). The docked main's scroller and a
  game's own boxes are not changed.

- **`sk-preview` switches "Coming soon" while it runs** (Seasonal Bingo Royale built its own stand-in
  with a control port to try both K139 states in one session). The bar of `/preview/` has a button,
  "Coming soon: off (turn on)", that turns the flag on or off (`POST /preview/coming-soon?on=1|0`
  on the stand-in, which does what `setTestersOnly(slug, on)` does); the page loads again, the game
  is signed in anew and hears the new `x-game-testers-only`, and the season feed follows. Local only:
  a GET, a request from another machine or from a page of another origin is refused (403). No
  game-side work. **The preview now always opens at `/preview/`**, one member too (it was the
  member's sign-in); a member's own address is still printed and signs only them in, with no frame.

### Changed

- **`sk-compare` on a first adoption needs no scratch script** (K140; Seasonal Cases SC-N24 and
  Seasonal Bingo Royale, 2026-12-05):
  - The default of `--capture` (the spec file `--run` names) now carries the Playwright config the
    run uses (`--config`/`-c`, else the nearest `playwright.config.*` up from the spec).
  - The base clone is **installed** before `--build` with its own package manager from its
    lockfile, frozen and without install scripts (`--install "<command>"` replaces it; `--install ""`
    installs nothing). `--build "pnpm build"` is enough.
  - A `--run "pnpm compare"` whose script the base does not have runs there as the working tree's
    script body (with its arguments, the clone's `node_modules/.bin` on the `PATH`), and says so.
  - `captureScreens` waits for the screen's data before the first picture: it counts the page's
    requests from before it opens and waits for none in flight and none for 500 ms (at most 5 s,
    `idleMs`; an event stream is not counted), then for the motion to end. A screen's `open` must
    leave it showing its data (HANDBOOK K140). After a game adds `data-sk-volatile`, its first
    compare shows that text once as a change: expected.
- **HANDBOOK (Bingo, 2026-12-05):** a game's own first-rows floor above K138's 3 is the game's
  choice, and on small screens it means the result scrolls more often.

### Migration, per game

A minor release before 1.0.0; nothing a game must change to keep building. Every game: the first
`sk-compare` is automatic now (the base is installed, a script it lacks runs as the adoption's, the
config is copied, the picture waits for the screen's data), so `--run "pnpm compare"` and
`--build "pnpm build"` are enough; the first compare after adding `data-sk-volatile` shows that text
once as a change (expected). **A scrollbar in a kit scroll box and in the result's reveal and
placings boxes now shows only when needed** (K141): look at it in the compare images. `sk-preview`
opens at `/preview/`, one member too, with the "Coming soon" button (a game that scripted the old
single sign-in address uses the member's own address, which is still printed). A game with its own
first-rows floor above 3 (Bingo: 7): the result scrolls more often on small screens (HANDBOOK). A
game that keeps its own copy of the Claude Code command guard can take the two additions
(`EnterWorktree`; `$(…)` and backticks judged as command lines).

## [0.52.1] - 2026-12-04

All game findings of 2026-12-04 in one release.

### Added

- **`sk-compare` shows the kit's effect, not random data** (K140; Seasonal Bingo Royale and Seasonal
  Cases on their first compare):
  - `captureScreens` fixes the page's clock (`page.clock.setFixedTime`) at
    `COMPARE_INSTANT` = `2026-01-15T12:00:00.000Z` before each screen opens, the same in both runs: a
    clock or "5 min ago" built on `Date.now()` or `new Date()` reads the same. A timer that counts its
    own ticks still runs: mark it.
  - An element with **`data-sk-volatile`** is painted over with one flat colour in every picture
    (`captureScreens`), so a counter such as "running for 2 min" never makes a screen changed.
  - The index lists the size of the changed area for each changed screen (`area WxH`), so a data-only
    patch is told from a layout change. HANDBOOK K140: a game's capture test uses fixed test data,
    the same in both runs; a data-only difference is a game finding.
  - **`--capture <files>`** (default: the spec file `--run` names) copies the capture test and config
    from the working tree into the temporary base clone, which needs no capture test of its own on a
    first adoption; the base run takes `captureScreens` from the adoption tree's kit
    (`src/testing/compareBase.ts`). Limit: the base must still build and serve the same screens.
  - Several games in one repository: call `captureScreens` once for each game into the same folder
    with **unique screen names** (each call adds to `captures.json`; a name given twice is an error),
    or once with all the screens.

### Fixed

- **`useScrollTabStop` leaves no scrolling ancestor with nothing to focus** (Seasonal Bingo Royale
  PR #90: the spectator's card column at 1920x950, 32 px, axe `scrollable-region-focusable`). When a
  box stops scrolling it stops being a Tab stop, and an ancestor that still scrolls could be left
  with no focusable element. Such an ancestor, up to the page, now gets `tabindex="0"` and the mark
  `data-sk-ancestor-stop`, and is released again when something focusable is in it, when it stops
  scrolling and when the box goes (`src/react/ancestorStop.ts`). The kit sets no name on it: the
  box is the game's, so a name (`aria-label`, a role if it wants one) is the game's too.

- **K138 covers a panel result too** (owner decision 2026-12-03, "every game"): the sweep's first-rows
  check (`floorLines`, `first: true`; `resultLines`) now looks at a `ResultFrame` with `panel` as well:
  `panelCut` counts the first three real rows that a box of the panel (or a bound the game puts on
  its first part) cuts off. A panel keeps its content's height, so the floor there is that it
  shows at least its first three placings wholly before it scrolls; the frame needed no change.
  A game floor above 3 (Bingo: 7) stays valid. Showcase: `resultPanel.spec.ts`, at the sweep sizes
  and 16 and 32 px, and a game that holds the panel at 16 rem, whose cut rows the check finds.

- **The result's first part follows the box it scrolls in** (K138; Seasonal Mini Games sweep run
  47226553425 and Seasonal Cases SC-N23). It was `calc(100dvh - var(--sk-result-top))`, the window
  less a fixed allowance, so a result in a lower box (under its bar, above the docked chat, with
  padding) got a first part taller than the box (81 to 153 px at 16 px in Mini Games' Guess The
  Number, Bomb Defusal and Safecracker), and a frame wrapped in the game's own `<main>` was no
  direct child of the docked main, so no docked rule matched (Cases: 165 px under the docked main at
  390x844). `ResultFrame` now measures the nearest ancestor that scrolls vertically, at any depth
  (`useResultBox`, no game code; reuses the observer pair of `useScrollTabStop` and
  `usePlacingsFloor`) and sets `--sk-result-box` on the first part, which the CSS uses as its height;
  `--sk-result-top` stays as the fallback before the measure, without script and in a page that
  scrolls itself. K138's floors stay (three real rows, the reveal's 4 rem, the accepted scroll).
  `.sk-result-first` is `box-sizing: border-box` now, so its height is its whole box (a game with a
  global border-box reset sees no change). Showcase: `resultBox.spec.ts` on a result in a lower
  scroll box and one wrapped in `<main>` in the docked screen, at the sweep sizes, 16 px and 32 px,
  and with the old rule put back, where the 16 px cases fail.

- **`mappedRoles` adds `tester` only when the game asks for it** (`mappedRoles(who, { tester: true })`,
  default off). v0.50.0 added the role for every identity with `canTest`, and the website sends
  `canTest` for every admin, so a game without a `tester` role failed its admin's website sign-in
  (Seasonal Bingo Royale: a foreign-key error, caught by its e2e before release). That change was
  **not additive** for a game without the role, as the v0.50.0 entry said it was. `canTest`,
  `mayJoinTestRound` and `mayEnter` are unchanged: they read the identity, not the mapped role.

### Migration, per game

A patch release, no breaking change. Every game: check that `mappedRoles` is called with
`{ tester: true }` only if the game has a `tester` role (v0.50.0 to v0.52.0 added it for everyone);
check the panel floor (a panel result now shows its first three placings wholly, K138); give the
capture test fixed data and mark what no data can pin with `data-sk-volatile`. Seasonal Mini Games:
re-run its sweep (the first part's height changed) and `sk-compare`. Seasonal Cases and Seasonal
Bingo Royale: the first compare, with `--capture`.

## [0.52.0] - 2026-12-04

The test-round signals now come as the website really delivers them (owner decisions 2026-12-03;
website PR #105, `docs/GAME-INTEGRATION.md` "Test rounds"): the "Coming soon" flag is on the
sign-in's authorize answer, member and guest, and in the public season feed, not on every request.

### Added

- **`testersOnlyFromSeason(feed, slug)`** and **`testersOnlyWatcher({ reader, slug })`**
  (`@seasonal/kit/server`, `src/server/testersOnly.ts`): the flag of one game from the season feed
  (no feed, no field or no such slug is `false`), and a watcher over the kit's existing
  `seasonFeedReader` whose `current()` re-reads the feed at most once a minute (the feed's own
  `max-age=60`, `maxAgeMs` to change it), keeps the last good value when a read fails and says when
  it was read (`at`). `mayEnter` keeps its signature. The types `TestersOnlyValue`,
  `TestersOnlyWatcher` and `TestersOnlyWatcherOptions` come with them.
- `parseSeasonFeed` keeps the feed's `testersOnly` (slug to boolean; only boolean entries; a
  missing or malformed one is no field and never makes the season unreadable).

### Changed

- **The stand-in delivers `x-game-testers-only` as the website does** (`@seasonal/kit/testing`):
  on both authorize answers (`/api/games/<slug>/authorize` and the sign-in route
  `<base>/auth/website`), the member's and the guest's (`X-Acting-Guest: true`), and on no other
  request to the game. Its season feed has `testersOnly`, an object from every served game slug to
  a boolean; `setTestersOnly(slug, on)` and the option `testersOnly` change both. A header a
  browser sends itself is still dropped. `sk-preview --testers-only` follows. The contract tests
  fail if a game could rely on the header on every request.
- **A command guard for Claude Code sessions in this repository** (owner decision 2026-12-03): a PreToolUse hook, `.claude/hooks/command-guard.mjs`, blocks chained commands, `git worktree`, force-push and history rewrites, and agents with `isolation: worktree`. Repository tooling only: nothing in the package changes. CLAUDE.md "Command guard".

### Fixed

- **The ops bundle test waits up to a minute for its file server** (and not at all for one that has died): on a loaded runner node took over ten seconds to start once (master CI run 47210229477) and the test said "the file server did not start". Test only; no release.

### Migration, per game

A minor release before 1.0.0 with one changed behaviour of the stand-in: **a game that already
reads `x-game-testers-only` on every request must switch** (v0.50.0 and v0.51.0's stand-in said it
on every request, the website does not). Take the flag from the sign-in's authorize answer
(`identityFrom`, `testersOnlyFrom`), and for a guest and for a current value from the season feed:
`testersOnlyWatcher({ reader, slug }).current()`; the newer value wins (HANDBOOK "Test rounds").
`mayEnter(identity, testersOnly)` is unchanged. A game that has not adopted v0.50.0 changes
nothing: it is additive for it.

## [0.51.0] - 2026-12-03

Before/after images on every kit adoption, deleted again after the merge (owner decision
2026-12-03, K140). Additive: nothing changes in a game until it adopts.

### Added

- **`sk-compare`** (a new bin, next to `sk-preview`). `sk-compare --game <game> --run "<capture
command>" [--build "<build command>"] [--base <ref>] [--repo <folder>]` makes a plain temporary
  clone of the game's repository at `--base` (default `origin/master`; no git worktree), builds and
  runs the game's capture command in the clone (old kit) and in the working tree (the adoption
  branch, new kit), compares the two and prints the folder and the count of changed screens. It
  opens no database of its own and stops only the processes it started (a whole tree, on Windows
  too). `sk-compare --clean <game>` deletes the game's folder, `SeasonalCompare` when it is then
  empty and the clone, says each, and ends non-zero naming what it could not delete. A failed run
  deletes what it made.
- **`captureScreens(page, screens, { out })`** (`@seasonal/kit/testing`): the game's own capture test
  calls it with the screens its sweep already declares (`SweepScreen`, with their setups and the
  stand-in's states). It takes each screen at 1920x950 and 390x844, at a 16 px root font, in
  light, walking them as the sweep does (`unitsOf`, `setupGroups`, `applyTheme`, `motionEnded`,
  the `sk-root-font` event). Each screen is taken twice a moment apart: one that differs from
  itself (a clock, a timer, a random value) is "not comparable", with that reason, never "changed".
  `COMPARE_SIZES` is exported.
- **The comparison**: a pixel differs where a colour channel is more than 48 (of 255) away and a
  screen is changed from 16 differing pixels (`PIXEL_DELTA`, `MIN_PIXELS`: anti-aliasing is below
  both). For each changed screen one image, old and new side by side with the changed area
  outlined, and an `index.md` listing changed, unchanged and not comparable screens. A PNG
  reader and writer on Node's own zlib: no dependency.
- **Where it goes**: `C:\Users\<owner>\SeasonalCompare\<game>\<kit-version>\` (a temp folder on Linux
  and CI), outside every repository, never committed or uploaded. A new comparison first deletes the
  previous one of the same game, so one exists per game. The tool writes nowhere else.
- HANDBOOK "Before/after images of a kit adoption (K140)" and row 8 of "A big move"; DECISIONS K140.
- `showcase/compare.spec.ts`: identical screens unchanged, a moved box changed and outlined, a
  running clock and a screen that does not open not comparable, a setup per size.

### Migration, per game

Additive. With its next kit adoption (and every one after) a game has one browser test that calls
`captureScreens` with its sweep's screens, and the adoption step (a) runs `sk-compare` and tells the
owner the folder and the changed screens, (b) does not release before the owner has looked, and (c)
after the merge runs `sk-compare --clean <game>` and reports "comparison folder deleted" or what is
left: an adoption is not done until that line is in its report.

## [0.50.1] - 2026-12-03

The first three placings are wholly in view by their real height (Seasonal Cases SC-N22; owner
decision 2026-12-03, amending K138). Named v0.49.4 in the task; released as 0.50.1 because 0.50.0
is out and a version never goes down.

### Fixed

- **The placings' floor is the real height of the first three rows** (SC-N22). It was a fixed
  4 rows of one line, so a row naming a prize, an artifact and its owner (two or three lines on a
  phone at 32 px) was cut. `ResultFrame` now measures the placings' header, gap and first three
  rows (`usePlacingsFloor`: the box's own `ResizeObserver` and `MutationObserver` pair, as
  `useScrollTabStop`'s, on the box and its children, and the fonts) and sets `--sk-places-min` on
  the first part; `css/frames.css` uses it as the placings row's minimum. Before the measure, or
  without script, the calculated floor stays; fewer than three placings give their own height; no
  rows (no `li`, `tbody tr`, `[role=row]` or `[data-sk-row]`) keep today's behaviour. A game with
  other markup passes `placingRows` (a CSS selector).
- **Docked**: the same floor holds inside the docked screen. Where head, the reveal's 4 rem and
  the three real rows do not fit the docked part above the chat, the docked scroller scrolls so the
  rows stay whole; that scroll is accepted exactly then.

### Changed

- **The sweep measures it, with no list** (`@seasonal/kit/testing`). A floor with `first: true`
  counts the rows after scrolling the result's own scroller (the page, or the docked screen's)
  to the placings box, the box left at its top (`scrollToRows`, then `restoreScroll`); and a
  kit result frame is found where its first part runs past a screen it could have fitted: head, the
  reveal's 4 rem and three real rows are measured in the page against the room (`resultFit`), so
  a scroll is accepted exactly when they need more. Every game gets both through `floorLines`.
- `showcase/resultColumn.spec.ts`: rows of one, two and three lines, at the five sweep sizes, 16
  and 32 px, with and without the docked chat (80 looks), the docked ones with a call in the slot.
  The scroll is accepted at 32 px only, at 320x568 (plain and docked) and at the docked 1024x600.

### Migration, per game

Every game with the result frame takes it with its next kit move: nothing to do for its markup
(`li`, table rows, `role=row`), `placingRows` for any other. Cases: `NOT_WHOLE_AT_32` in
`e2e/sweepSettings.ts` can go. Mini Games: its `IN_THEIR_BOXES` exception for the result placings
stays removable. Every game: no size lists for the result floor; its `first: true` floor names the
rows and the sweep does the rest.

## [0.50.0] - 2026-12-03

Test rounds, for every game: the kit's part (owner decisions 2026-12-03, K139). Additive: nothing
changes for a game until it uses them, and a missing header means today's behaviour.

### Added

- **Two headers and their reading** (`@seasonal/kit/server`). `x-acting-user-can-test` (the account
  is a tester for this game; an admin is `"true"`) and `x-game-testers-only` (the game's card is
  "Coming soon"), names configurable like the others (`IDENTITY_HEADERS.canTest`, `.testersOnly`).
  `identityFrom` gives `canTest` and `testersOnly` (exactly `"true"`, else false; a joined repeat
  fails closed), `mappedRoles` adds `tester` when `canTest` is given and true, `testersOnlyFrom`
  reads the second header where there is no identity (a guest), `mayJoinTestRound(identity)` (a
  tester, a host or an admin) and `mayEnter(identity, testersOnly?)` (the "Coming soon" rule; a
  guest is `null` and never enters while testers-only). Unit tests in `src/server/testRounds.test.ts`.
- **The stand-in and `sk-preview` say both** (`@seasonal/kit/testing`). The authorize answer carries
  `x-acting-user-can-test` (a member with `canTest`, an admin), every request to a game carries
  `x-game-testers-only` (a browser's own copy is dropped); `startWebsiteStandIn({ testersOnly:
[slug] })` and `setTestersOnly(slug, on)`. The preview has a third default member, "Preview
  Tester", `--member "<name>:<role>:tester"` (or `host+tester`), `--can-test` and `--testers-only`.
- **React parts** (`@seasonal/kit/react`, `css/components.css`): `TestBadge` ("TEST", the live colour
  pair, a dashed inner line, on the fit scale and never under the text floor), `TestersOnlyNotice`
  ("Coming soon" and one line that the game is being tested; the game's words by `title` and
  children) and `TestRoundSwitch` (a `role="switch"` button, 44 px, off by the game's value). The
  kit has no host controls, so the switch is for a game's own start controls; no frame changes.
- **HANDBOOK "Test rounds (K139)"**: the rules, the headers, what each game stores (a test flag per
  round, set at start), where it filters (leaderboards, stats, member-summary, open-rounds feed,
  every list for non-testers), the admin deletes, and that backups need nothing special.
- Showcase: `?screen=test-round` and `testers-only`; `showcase/large.spec.ts` looks at both at the
  sweep's sizes and both fonts with axe on the whole screen.

### Changed

- **`sk-preview` signs in three members by default** (a host, a player and a tester): the switch has a
  third link, and `DEFAULT_MEMBERS` has three entries.

### Migration, per game

Additive; nothing changes until a game uses it. With its next kit move a game reads the two headers
(`identityFrom`, `testersOnlyFrom`), stores a test flag per round (default false), filters and
shows as the HANDBOOK says, and tries both sides in the preview. Bingo has live data: the flag
defaults to false for existing rounds.

## [0.49.3] - 2026-12-03

At least the first three placings are wholly in view (owner decision 2026-12-03, K138; Seasonal
Mini Games' PR #62 on v0.49.2).

### Fixed

- **The result shows its first three placings at every sweep size** (K138). With the docked chat at
  1024x600 and a 16 px root font the placings box got only its 3 rem floor: the header showed and no
  row. Now the placings' floor is a header and three rows (4 rows of the larger of 44 px and
  1.5 rem, and the gap), so the reveal gives up height first, down to its 4 rem. The one-column form
  (K137, below 42 rem) now holds on a phone too, and the large-text rule of v0.47.0 that let a
  result's first part grow no longer lifts it: a result with a reveal that is a page of its own is
  one screen high at every width, its reveal and placings scrolling inside their own boxes (the
  reveal's tab stop since v0.48.1). The list layout with a reveal is bounded the same way. A panel,
  and a result without a reveal, keep today's heights. Where head, the reveal's 4 rem and three rows
  do not fit, the rows are kept and the result scrolls to them, at that size only: at 320x568 and a
  32 px root font (the third row ends 94 px below the window, 142 px below the docked part's end)
  and the docked 1024x600 at 32 px (32 px).
- **A box that scrolls sideways is a Tab stop too** (`useScrollTabStop`): a content wider than the
  box with `overflow-x` `auto` or `scroll` counts, as a taller one with `overflow-y` did.
  Unit-tested for a box that scrolls only sideways.

### Documentation

- **The form for a part inside and outside a fitted root** (Seasonal Cases SC-N20): `font-size:
var(--sk-fit-font-size-body, var(--sk-font-size-body))`, named in `css/fit.css` and the HANDBOOK.
- **The sweep template's header** says how to find a copy made before v0.49.1 that has the `checks`
  input and not the step that hands it on.
- **The v0.49.1 entry** no longer carries the wrong first statement about the bundle's checksum and
  its correcting parenthesis; only the correct rule remains.
- K138 in `docs/DECISIONS.md` and HANDBOOK "A screen meant to fit".

### Migration, per game

Every game with the result frame takes it with its next kit move and checks, at every sweep size,
16 px and 32 px, with and without the docked chat, that its first three placings are wholly in view
(`floors` with `first: true`, least 3). A game's own result floor below 3 first rows is no longer
allowed; a game may ask for more. Mini Games: the sweep's `IN_THEIR_BOXES` exception for the result
placings, which cites K137, can go.

## [0.49.2] - 2026-12-03

The result's reveal never gets 0 px (owner decision 2026-12-03, K137).

### Fixed

- **Below 42 rem the result is one column** (K137). At 1024 px with a 32 px root font the wide
  layout's placings column asks for 20 rem (640 px) and the reveal column got 0 px. Now, where the
  result is narrower than 42 rem (the width the head already names, v0.49.1) on a desktop window
  (from 900 px), head, reveal and placings stand in one column in that order. A page's first part is
  one screen high again there (the large-text rule of v0.47.0 had let it grow), and the reveal and
  the placings share the height 3 to 2 with floors of 4 rem and 3 rem, each scrolling inside its
  own box, so the page does not scroll. A panel keeps the height of its content; inside the docked
  screen the first part fills the height above the chat. At 16 px on the wide sizes nothing
  changes. The dense variant shares these columns and is changed the same way (it had the same
  0 px case). Board and list layouts alike. `showcase/resultColumn.spec.ts`: 1024x600 and 1024x768
  at 32 px (the reveal at its floor and the result's width, nothing on the page scrolls, both boxes
  scroll and are Tab stops), 1280x720 and 1920x950 at 16 px (side by side), axe clean on the whole
  screen at all four; `resultHead.spec.ts` judges the whole screen again.
- **The placings box is a Tab stop and a named region while it scrolls** (`"The placings"`, as the
  reveal's since v0.48.1), where the one column makes it scroll.

### Migration, per game

Every game with the result frame takes it with its next kit move and looks at its result at
1024x600 with a 32 px root font: the reveal and the placings each scroll inside their own box, and
nothing in the page does.

## [0.49.1] - 2026-12-03

The result headline is never cut (Seasonal Cases SC-N18), and Seasonal Mini Games' findings of
2026-12-03 on v0.48.0.

### Fixed

- **The result's headline is never cut** (SC-N18). Beside the proof (`.sk-result-proof`, up to
  24 rem) the headline's column was what the head had left: 77 px at a 32 px root font on 1024x600,
  so the two-line clamp cut "The winners" to "The w…", and the container query that lifts the clamp
  measures the head, not the headline's column. Now, where the result is narrower than 42 rem (a
  24 rem proof and 18 rem for the headline, in the text's own rem), the proof goes under the
  headline in one column instead of narrowing it. At 16 px on the wide sizes (from 900 px, always
  wider than 672 px) nothing changes. The dense variant has its own head and is not touched.
  `showcase/resultHead.spec.ts`: 1024x600 and 320x568 at 32 px (headline whole, proof whole under
  it), 1280x720 and 1920x950 at 16 px (proof beside it), axe clean.

- **The ops bundle is reproducible on every checkout** (Mini Games, CI run 46997707666).
  `scripts/ops-bundle.sh` took the file mode of the checkout (git holds `image.sh` as 644; the
  v0.48.0 asset had `rwxr-xr-x`), so the checksum differed between Windows and Linux. The files
  are now staged and given their modes by name (scripts `u=rwx,go=rx`, other files `u=rw,go=r`),
  with owner and group 0, one mtime, sorted names and no name or time in the gzip header.
  `ops/test/ops-bundle.test.sh` builds it from two checkouts with other modes: one checksum.
  The checksum is the one the earlier assets (v0.48.0 to v0.49.0, built with 755) already carry,
  `69701f77…`: a game that pinned an asset's checksum keeps its pin, and only one that pinned a
  value computed from a Linux checkout (644) re-pins, once, to this value.

### Added

- **`scripts/ops-bundle.sh` is in the package** (`files`), so a game's own `verify` calls the
  kit's script to check its pin instead of rebuilding the `tar` line (ADOPTION, "Checking the ops
  bundle's pin").

- **The preview says what it started** (Mini Games). `startPreview` prints, as it starts (to stdout,
  or to a `say` it is given), the address to open, one line per member (name, role, `may host`,
  the address that signs only them in) and that a second member needs a second window or a private
  one; `runPreview` uses the same lines. OPERATIONS shows an example. `DEFAULT_MEMBERS` is
  exported from `@seasonal/kit/testing`.
- **The sweep template takes `checks`** (`docs/templates/sweep.yml`): a `workflow_dispatch` input,
  a comma list of `probe`, `floors`, `axe`, `contrast` (empty, the full run), handed to the game's
  spec as `SK_SWEEP_CHECKS` through env and refused if it names anything else; the nightly run has
  no input and stays full. A narrowed re-check is `gh workflow run sweep.yml -f checks=probe`
  (ADOPTION, "The sweep's checks").

### Changed

- HANDBOOK "A game with phases in real time": the round length is the first setting to shorten,
  then the countdown, hold and pause, with Mini Games' measurement as the why.
- OPERATIONS "A dry run": `gh workflow run` and the Actions tab only offer a workflow that is on
  the default branch or has run once (404 otherwise); the way to a first run is a `pull_request`
  trigger on the game's release workflow, path-filtered to it and the Dockerfile, in dry-run mode.

### Migration, per game

- Every game with the result frame takes the headline fix with its next task; nothing to change.
  Seasonal Cases drops its named allowance for the cut headline (its BACKLOG 90).
- **For a change that came with v0.47.0:** `.sk-result` became a size container, so a game's
  unnamed `@container` rules inside it now ask the result instead of the page; name the page
  container in such rules. Mini Games' large-text rules stopped applying between 900 and
  1050 px until it did. Every game with such a rule checks it.
- A game that pinned a bundle checksum it computed on a Linux checkout re-pins to `69701f77…`
  (once); one that pinned an asset's keeps its pin. Mini Games lets
  its own `tar` line go and calls the kit's script, and lets its own preview wording go (the
  kit's output says it).
- Every game with a sweep workflow may take the `checks` input from the template (ADOPTION).

## [0.49.0] - 2026-12-02

Scaled text tokens for fitted screens, so the probe's text-size rule and `css/fit.css` agree for
every game without a per-game list (Seasonal Cases SC-N17, checked at v0.48.0; DECISIONS K136).

### Added

- **`--sk-fit-font-size-small`, `-body`, `-lead` and `-title`** in `css/fit.css`: the four text
  tokens times the screen's `--fit`, never under the text floor (the title: the display floor, as
  `.sk-start-card`'s). They are declared on the fitted root (`[data-sk-fit-scale]`), the only place
  where `--fit` has the screen's value, and inherited by its text. Showcase check:
  `showcase/fitTokens.spec.ts`.

### Changed

- The probe's `textSizes` rule already accepted the four tokens scaled, floored, inside a fitted
  root; it now says so as the rule for every game (`probeText.ts`, HANDBOOK "Text sizes come from the
  four tokens"), with tests: a fitted body text at 0.8 passes, an arbitrary 17 px on a fitted root
  and a scaled size outside one are reported. `intendedTextSizes` stays for text whose size follows
  its component by an owner decision (Bingo's ball number, K18). `css/fit.css`'s example uses a
  token instead of `18px`.

### Migration, per game

- **Seasonal Cases:** replace the scaled `Npx` bases (`board.css:31`, `scoreboard.css:21`,
  `case.css:188` and the like) by the scaled tokens and drop `OWN_SIZES` from
  `e2e/screens.spec.ts`.
- **Bingo Royale:** move its scaled texts to the tokens; keep `intendedTextSizes` only for what an
  owner decision names (K18).
- **Mini Games:** check its fitted screens; a text already in `calc(var(--fit, 1) * <token>)` may
  use the scaled token.
- **Seasonal Party:** nothing until it takes the kit.

## [0.48.1] - 2026-12-02

The result's reveal box is reachable by keyboard where it scrolls (Seasonal Cases SC-N17, found on
v0.44.1).

### Fixed

- **`ResultFrame`'s reveal box is a Tab stop and a named region while it scrolls.** `.sk-result-reveal`
  has `overflow-y: auto` and had no tab stop, so axe reported `scrollable-region-focusable` on the
  result screen at 900x800 and 1024x600 with a 32 px root font, and a keyboard user could not reach
  the hidden part. The box now takes `useScrollTabStop` (the ref-callback form): while its content
  is taller than it, it has `tabindex="0"`, `role="region"` and an `aria-label`; where it fits it has
  none of the three, so nothing changes. The name is the new optional prop `revealLabel` (default
  "The reveal"); `useScrollTabStop` takes the name as an optional second argument for this, and
  without it behaves as before. Showcase: `?screen=tall-reveal` and `?screen=short-result`;
  `showcase/resultReveal.spec.ts` checks Tab, the name and axe at 1024x600 / 32 px, and no stop at
  1280x720 / 16 px.

### Migration

- Every game with the result frame takes the fix with its next task: update `@seasonal/kit`, nothing
  else to change. A game that set its own `tabIndex` on the reveal can drop it; one that passes its
  own `revealLabel` (for example the heading of its reveal) gets a better name than the default.

### Housekeeping

- BACKLOG: SC-N17 was not listed, so no item moved. The two scratch folders of the v0.48.0 run
  (`/tmp/skp`, `/tmp/tmp.FVwHBn7qcK`) hold only that run's consumer installs and its fetched
  bundle; the sandbox refused their removal again, so they are left for the owner.

## [0.48.0] - 2026-12-02

What Seasonal Mini Games needs on its way to production, from its findings of 2026-12-02 on
v0.44.0: a dry run of the release image, the ops bundle for a server that builds nothing, the
order of the scan's switch, the back link in any bar, the kit out of a game's Renovate groups, and
phased specs with shortened settings.

### Added

- **A dry run of the release image** (Mini Games, 2026-12-02; BACKLOG 130): `release-image.yml`
  takes `dry_run` (boolean, default false). With it the workflow runs on any ref, no tag needed,
  builds the same image from the caller's Dockerfile and build arguments (every platform, the
  amd64 one loaded), writes and checks the CycloneDX SBOM, and neither logs in, pushes, signs nor
  tags; `reference` is empty. A game calls it from a `workflow_dispatch` workflow
  (docs/OPERATIONS.md "Signed release images" has it). The kit proves it on its own pull requests
  with the test image (`release-image-dry-test.yml`: no reference, no package left in the registry).
- **The ops bundle** (Mini Games, 2026-12-02; BACKLOG 131): each release (from v0.48.0) carries
  `seasonal-kit-ops-vX.Y.Z.tar.gz`, which holds `ops/lib/image.sh` (and what it sources: nothing
  today), and its SHA-256, so an installer on a server that builds nothing has `sk_cosign_install`
  and `sk_image_verify` before it has an image. `scripts/ops-bundle.sh` builds it reproducibly.
  The installer's lines (fetch by tag over https, pin the checksum, refuse a mismatch) are in
  docs/OPERATIONS.md "The ops bundle" and run by `ops/test/ops-bundle.test.sh` against a local
  file server, with a wrong checksum, a changed archive, a missing tag and a plain-http address.
  Keyless: nothing is signed, the installer pins the checksum.

- **The back link in any bar** (Mini Games' result band in website mode, O173; BACKLOG 133): the
  link's place (`position: relative`, `flex: none`) and its phone shape (the arrow alone in a 44 px
  target, the words read out and not shown, under 900 px or upright) are now rules of
  `css/shell.css` for `.sk-back-link-bar`, and `<BackLink inBar />` gives the class; a game's own
  anchor takes the class itself. The game bar's link and the header's look as before: the game
  bar's two rules moved from `bar.css` to `shell.css` under the same selector, and the header's
  phone rules are unchanged. Test: the link in a plain flex bar is as wide and high, in the same
  place and with the same words shown or read out as the one in `.sk-game-bar`, at 390x844 and
  1280x720 (`showcase/backLink.spec.ts`).

### Changed

- **The scan's order of switch** is written down (docs/OPERATIONS.md "Security scans"; BACKLOG
  132): a game that takes `scan.yml` report-only keeps its own blocking image check, its Trivy
  step for example, until it turns the kit's scan to blocking, in four steps in four pull
  requests. ADOPTION's "Blocking scans" no longer says that the scan fails on ZAP's warnings (it
  stopped to in v0.47.0).
- **The kit stays out of a game's Renovate groups** (Mini Games' PR #59 proposed v0.18.0 to
  v0.41.0 beside unrelated updates; BACKLOG 134): docs/ADOPTION.md "Renovate and the kit" has the
  rule for a game's `renovate.json` (`@seasonal/kit` in no group, `automerge: false`, after the
  group rule). The kit ships no Renovate template, so it is a document; `tests/renovate.test.ts`
  reads the rule from it, and it passes `renovate-config-validator --strict`.
- **HANDBOOK: a game with phases in real time** (Mini Games' serial browser jobs of 12.9 and 12.7
  minutes; BACKLOG 135): its browser specs run with shortened settings (countdown, round length,
  hold, pause between rounds, any other timer that changes a state), one spec plays the real
  timings end to end, and the section says how to pick the lowest value that still tests the rule.

### Migration, per game

- **Mini Games**, on its way to production:
  - its `image.sh` copy, and the test that holds it equal to the kit's, go: its installer takes the
    ops bundle of the kit's tag with the pinned checksum (docs/OPERATIONS.md "The ops bundle");
  - its release workflow gets a `workflow_dispatch` caller of `release-image.yml` with
    `dry_run: true` (docs/OPERATIONS.md "Signed release images"), to try the image without a tag;
  - its rebuilt back link in the result band (website mode, O173) goes: the band gives the kit's
    link `inBar` (or the class `sk-back-link-bar`) and the band's own rules for its place and its
    phone arrow go;
  - its own Renovate rule for the kit may stay or go: the rule in ADOPTION.md "Renovate and the
    kit" does the same (no group, no automerge); it needs the rule after its group rule;
  - its trivy step stays until the kit's scan is blocking, in the order OPERATIONS.md "Security
    scans" gives; its browser specs for phases in real time take the shortened settings of the
    HANDBOOK, with one spec at the real timings.
- **Bingo Royale, Seasonal Cases, Seasonal Party:** with their next kit move: the Renovate rule
  (ADOPTION.md), `release-image.yml`'s `dry_run` and, for a game with a server that builds
  nothing, the ops bundle, when each needs them. A game with its own bar for the back link uses
  `inBar`. Nothing else changes for them.

### Fixed

- **The CHANGELOG of v0.43.0 named the wrong file:** Mini Games' per-size sign-in, which
  `setupPerSize` replaces, is in `e2e/sweep.spec.ts`, not in `e2e/sweepMatches.ts`.

## [0.47.0] - 2026-12-02

The open items that matter before Mini Games' and Cases' production: the call view kept across a
change of layout and theme, the blocking scan on high and critical findings only, one shared "More
below" sign, and smaller fixes.

> **Migration note, added in v0.49.1:** from v0.47.0 `.sk-result` is a size container
> (`container: sk-result / inline-size`), so a game's **unnamed** `@container` rule inside a
> result now asks the result instead of the page. Name the page container in such rules
> (`@container page (…)` for the container the game declares). Mini Games' large-text rules
> stopped applying between 900 and 1050 px until it did.

### Added

- **One shared "More below" sign** (K135): `ScrollBox` (React) and `scroll-box.css`
  (`@seasonal/kit/scroll-box.css`), with `useScrollHint`. A scrolling box with the class
  `sk-scroll-box` that the hook marks `data-sk-more="true"` shows a strip at its bottom edge while
  more lies below: sticky, an opaque ground of its own, covering no text or mark, taking no room
  (the box scrolls as far with it as without it), letting clicks through, empty for a screen reader
  (the box is described instead, "More below: scroll to read on"). Bingo Royale's
  (`scrollHint.css`, `ScrollBox`, `useScrollHint`) is the reference. The probe's cover rule and the
  sweep's floors know it: a row under it still counts, so a floor does not fall and the probe
  reports nothing for it; a game's own sticky sign still is a cover (v0.40.0). Tests: a long list
  shows the sign and a short one does not (`scrollBox.test.tsx`), and the probe and the floors give
  the same counts with and without it (`showcase/scroll-box.spec.ts`, `wholeCount.test.ts`).

- **Narrowed re-checks** (the owner's request of 2026-11-27): `checks` on a sweep chooses what a
  run makes: `probe`, `floors`, `axe` (all its rules) and `contrast` (its colour-contrast rule
  alone: the kit's `axeFinder` runs only that rule, and a finder of the game's own is filtered to
  it); unset it is the full run as before. An unknown name or a choice that leaves nothing to check
  is refused. A run without `floors` does not refuse a floor no look checks.
- **One setup for several screens** (`sharedSetup`): screens that carry the same handle in
  `shared` are looked at one after another from one run of it (once per window size with
  `perSize`), at the place of the first of them: one match played, its screens looked at from it.
  Both are exported from the testing entry.

### Fixed

- **The call view is kept** (BACKLOG 74, K135): the dock keeps the call slot at one place in its
  markup in both layouts and the style moves it (a desktop: at the strip's right end; a phone:
  directly above the bar, `order: -1`), so a change between them no longer remounts the frame. A
  change of the page's theme no longer changes the frame's address: the view is sent the `theme`
  message (`useViewTheme`), for the shared view and for a linked call's. A listener who pressed
  Listen keeps the sound, and the view keeps what it knows of the call. The stand-in's call frame
  takes the message and shows it as `data-sk-theme`.

- **The blocking scan fails on high and critical findings only** (BACKLOG 72, K113): with
  `blocking: true`, `scan.yml` fails on a high or critical finding of Trivy, a high-risk alert of
  ZAP (its `riskcode` 3) and a scan that could not run; ZAP's other alerts, which its exit codes 1
  and 2 counted alike, are `warnings`: reported, never failing. Without `blocking` the run still
  never fails. `tests/workflows.test.ts` runs the two judging steps on a fixture for each case.
- **axe is not judged mid-fade** (Bingo Royale): when a `color-contrast` finding of the sweep's axe
  sits on an element on which an animation or a transition began during the run (a fade that a
  timer started while axe read the page), the sweep waits for stillness and runs axe once more for
  that look, and only what the second run finds is reported. A finding of another rule, or on an
  element that did not move, is taken as it is. `axeFinder` does it; nothing to declare.
- **The result's first part grows with its content at large text in a narrow place** (BACKLOG 73):
  `.sk-result-first` was one screen high (`100dvh` less the bar) wherever the layout is a board's,
  which cut its content at 200 % text. `.sk-result` is now a size container, and a container query
  in rem (under 16 rem wide; under 21 rem and yet over 340 px; under 50 rem and yet over 801 px; the
  px minimums keep it from ever applying at 100 %) gives the part `height: auto`. Measured at 200 %
  at the five sweep sizes (`showcase/large.spec.ts`, a board result with a reveal and eight long
  placings): nothing is cut; at 100 % the part is as high as before.
- **Renovate keeps the cosign pin** (BACKLOG 89): a regex manager in `renovate.json` reads
  `SK_COSIGN_VERSION` of `ops/lib/image.sh` from cosign's GitHub releases, in a PR of its own
  ("cosign pin") whose text says that `SK_COSIGN_SHA256_AMD64` and `SK_COSIGN_SHA256_ARM64` are
  updated by hand from the release's `cosign_checksums.txt` (as the website's PR says for LiveKit).
  `tests/renovate.test.ts` checks the manager against the real line and the note against the
  script's own variables; the config passes Renovate's `renovate-config-validator --strict`.

### Migration, per game

- **Bingo Royale** may replace its own `scrollHint.css`, `ScrollBox` and `useScrollHint` with the
  kit's in its next task: the class `sk-scroll-box`, the attribute `data-sk-more`, and
  `--sk-scroll-gap` where its rows have a gap. Its allowance for a sign over the last row, if it
  has one, can go.
- **Mini Games, Bingo Royale and Cases** may use `checks` for their re-checks and `sharedSetup`
  where several screens are looked at from one match; ADOPTION shows both. The full run is
  unchanged.
- **Mini Games**: its rule `.match-result-page .sk-result .sk-result-first.sk-result-first {
height: auto }` in `round/largeText.css` and `largeTextResult.css` (the container queries around
  it) can go; check the result at 320x568 and 1280x720 with a 32 px root font. A game that lays out
  `.sk-result` as an item whose width came from its content gives it a width: the frame is a
  container of its inline size now.
- **Bingo Royale**: its look with animations switched off, which it ran to get a still page for
  axe, can go; the sweep's axe now looks again where a fade was running.
- **A game that calls the scan with `blocking: true`** (none yet: before the first production) is
  no longer failed by ZAP's low and medium alerts; its triage of them stays its own.
- **Every game with the call slot** (`ChatDock`, `DockedScreen`): nothing to change. A game that
  styles `.sk-chat-dock-row` or places `.sk-call-slot` by selectors of its own looks at both
  layouts: the slot is now the dock's last child, not a child of the row, and its right edge is the
  dock's.

## [0.46.0] - 2026-12-01

The local website-mode preview for games with several roles and players, and the findings Cases,
Mini Games and Bingo Royale made of it (2026-11-27 to 2026-12-01).

### Added

- **`sk-preview` signs in several test members** (K134): by default two, "Preview Host" (may host)
  and "Preview Player"; named with `--member "<name>:<role>[:host]"`, repeated. With more than one,
  the address is `/preview/`: a bar of the preview's own above the game, with a link for each
  member (reachable by keyboard, 44 px high), changes the member the game sees without a restart.
  Each browser window keeps its own member; the command prints a second address for each member
  (`/login?...&as=<id>`) for a second window. `--role` and `--can-host` alone still give the one
  plain member of before. `/login?as=<id>` is in the stand-in too.
- **A wait page:** a browser's request for a page, made before the game answers, gets a short page
  that asks again every 3 seconds and shows the game once it answers (the plain 502 stays for any
  other request).
- **An empty account feed:** the stand-in answers `/api/games/<slug>/account-changes` with the
  website's shape, `{ changes: [], next }`, so a game that follows it logs no failure.
- **`startPreview`** and its types (`Preview`, `PreviewMember`, `PreviewSettings`) in the testing
  entry, for a game's own script.
- Docs: ADOPTION "The local preview" names each game's variables and how it reaches a finished
  match; OPERATIONS "The local website-mode preview" the members, the wait page, the feed and
  `startPreview`; HANDBOOK "A held clock" two things it stops (`watchFit`, axe); OPERATIONS "Backups
  on the owner's PC": who sets the tasks up (K133), and Bingo's own script as merged on 2026-12-01.

### Changed

- **`PreviewSettings` has `members`** where it had `role` and `canHost`; the command-line options
  are as before, and the default is now two members and the address `/preview/`.
- `src/testing/websiteStandIn.ts` keeps the server; its routes are in `standInSite.ts` (a move, no
  change of what they answer).

### Migration, per game

- **Every embedded game** may pass its members (`--member`, or `members` of `startPreview`) and use
  the wait page with its next task; Mini Games drops its account-feed noise workaround, if it had
  one. **Cases** and **Bingo Royale** read their ADOPTION section ("The local preview"): the
  variables, the members and how a finished match is made. Nothing breaks: a game that passes
  `--role` or `--can-host` gets the one member as before.

## [0.45.0] - 2026-12-01

The PC backup standard for every game and the website (owner decision of 2026-12-01), the shared
Windows pull script that follows it, and the lessons of Bingo Royale's real move into the website.

### Added

- **`ops/pull-backups.ps1` follows the PC backup standard** (K133): `-LocalDir` (the old `-Target`
  still works), `-KeyFile`, `-Keep` (default 30: the newest stay, older ones go on the PC only,
  none after a run that missed a file), `-LogFile` (default `download.log` in `-LocalDir`, never
  holding a key or its path), a sweep of `.part` leftovers, one failed file does not stop the
  others, exit code 0 or 1, and `-SshCommand` and `-ScpCommand` for the tests. Its tests,
  `ops/test/pull-backups.Tests.ps1` (Pester, a fake server), run in CI job `ops`.
- docs/OPERATIONS.md: "Backups on the owner's PC" (the folders, the 30 kept, the daily staggered
  task as a PowerShell block, the SSH host alias, the website's task line) and "Moving a game into
  the website" (the website first, a clone left from a stopped try, where each step is typed).
- HANDBOOK "Every task": the standard in one line; the kit's own CLAUDE.md "Working cheaply": the
  local audit (K132), open since v0.44.1.

### Migration, per game

- **Every game** takes the standard and the shared pull script on its way to the server: its pull
  into `C:\Users\<owner>\SeasonalBackups\<game>`, a daily task at its time, its go-live guide
  pointing to OPERATIONS.md "Moving a game into the website".
- **Bingo Royale** may replace its own `ops/pull-backups.ps1` with the kit's in its next task (the
  kit's takes `-RemoteDir` and `-Prefix` where Bingo's takes `-Environment`).
- **The website** is handled by its own task (its `Get-SeasonalBackups.ps1` stays; only its
  `-LocalDir` moves to `SeasonalBackups\website`).

## [0.44.1] - 2026-12-01

One rule in the handbook for every game; no code changes.

### Changed

- **A local audit before the first push** (K132): the handbook's "Every task" (in "How we check")
  asks for the package manager's audit for high and critical advisories over all dependencies,
  before a task's first push and after every red security job, fixed in the same push; the kit's
  own steps say so too (RELEASING.md).

### Migration, per game

- **Bingo Royale, Seasonal Cases and Seasonal Party** take the rule with their next task: the
  handbook's "How we check" into their `CLAUDE.md`, `pnpm audit --audit-level high`
  (`npm audit --audit-level=high` in an npm project). No hook.
- **Mini Games** has it already.

## [0.44.0] - 2026-12-01

A compact header brand on very narrow windows (owner decision of 2026-12-01) and three fixes from
Bingo Royale.

### Changed

- **A compact header brand on very narrow windows** (K131): below 360 px the game's name is one
  size step smaller (14 px at a 16 px root font, never under the text floor), so it stands in at
  most two lines beside the emblem; the brand stays a 44 px target and nothing is cut (Bingo
  Royale: "Seasonal Bingo Royale" took three lines at 320x568, the header 92 px high).
- **`.sk-btn--big` is 64 px at least** at every root font, not `4rem` (128 px at 32 px): it grows
  only as far as its own words and padding need, like every target since v0.42.1 (K14).

### Fixed

- The probe judges a control's size only where the control is whole: one partly scrolled out of its
  box, or partly past the window's edge, is no longer reported in that look (Bingo Royale: a dense
  list's link half scrolled out was judged against the control just past the edge). One of which
  nothing is seen is judged as before.

### Security

- Development only: `cross-spawn` (through ESLint) 7.0.6 to 7.1.2 in the lockfile, for
  GHSA-ghv9-86vm-4v8m (command injection on Windows, published 2026-12-01). It never reaches a
  game; a game whose own lockfile holds an older one updates it there.

### Migration, per game

- **Every game** takes these three with its next task: look at the header's brand on a 320x568
  window and at the big buttons at a 32 px root font; an allowance for a small link at a scroll
  edge can go.

## [0.43.0] - 2026-11-30

The open chat sheet on small phones, a false target finding, leaner sweeps for every game (owner
decisions of 2026-11-30) and three fixes of the test tools.

### Added

- A sweep screen's `setupPerSize`: its `setup` runs once before each window size's looks, which the
  fonts and themes of that size share, instead of once for the screen. Off by default (Mini Games:
  many looks pass a server's request limit after one sign-in).
- The sweep's `note`: where it says what it left out (default: a line on the error stream).
- [docs/templates/sweep.yml](docs/templates/sweep.yml): the sweep's own workflow, started by hand
  on a branch and nightly on `master`, never for a push or a pull request (K130).

### Changed

- **One edge per layout switch** (K129, amends K128): `edges` name one size just below each switch,
  not the two either side. The option itself is unchanged.
- Each game has its own `sk-preview` port: Mini Games 4410, Cases 4420, Seasonal Party 4430, Bingo
  4490 (ADOPTION, OPERATIONS).
- A walk with `sizes` of its own no longer stops at a floor whose `sizes` are all missing from it:
  the floor is left out and said (`note`). Every other floor that no look checks still stops the
  sweep, in the full walk too (Mini Games).
- `axeFinder` leaves out a `target-size` finding on a control that the open phone chat sheet is
  painted over in part; the same control is judged with the sheet shut, and the probe's size rule
  is unchanged (Mini Games).

### Fixed

- On a phone of 640 px and less the open chat sheet gives up height before the chat bar does: the
  bar and its field stay whole on the screen, and the sheet shrinks, its messages scrolling inside,
  down to its head and one message (Mini Games: a field in the bar at 200 % on 320x568 reached past
  the screen).

### Migration, per game

- **Every game:** copy `docs/templates/sweep.yml` to `.github/workflows/sweep.yml` with the game's
  sweep command, take the sweep out of the push and pull-request runs, and keep one edge per layout
  switch, just below it. Use the game's preview port, in the public address too.
- **Mini Games:** `setupPerSize: true` replaces its per-size sign-in (`e2e/sweep.spec.ts`); its
  allowances for `target-size` under the open sheet can go, as can its own handling of a floor in a
  narrowed walk; check its field in the bar at 200 % on 320x568.
- **Bingo Royale, Seasonal Cases, Seasonal Party:** with their next task: the open sheet on a small
  phone, and no allowance for a target under the open sheet.

## [0.42.1] - 2026-11-30

The target floor is 44 px again at every root font (owner decision of 2026-11-30).

### Changed

- **`--sk-floor-target` is a fixed 44 px**, not `max(44px, 2.75rem)` (K14): at a 32 px root font it
  was 88 px. A target is at least 44 px (24 px in a dense list) at every root font and grows only as
  far as its own text needs. The text, display, row and badge floors follow the root font as in
  v0.42.0.
- `.sk-theme-toggle` takes the 44 px as its least width and height, not as a fixed box, and centres
  itself where a row would stretch it.
- Development only: the weekly minor and patch updates (pnpm 12.23.0, Vite 8.4.0, Vitest 5.1.2,
  typescript-eslint 8.74.0 and others; PR #100). Renovate keeps `@types/node` on major 22 (K38).

### Migration, per game

- **Every game:** targets sized by `--sk-floor-target` return to 44 px at a large root font; check
  that each button's own text still fits at 32 px: give the floor as `min-height`, never `height`.

## [0.42.0] - 2026-11-30

One set of fit floors for every game (owner decision of 2026-11-30), two fit fixes and four
additions to the test tools, so a game can drop its own workarounds.

### Added

- After setting a look's root font the sweep dispatches `sk-root-font` on `document`
  (`detail.fontSize` in px), once for each setting, so a game's own size logic can react
  (HANDBOOK "What to know").
- `intendedTextSizes` (the sweep's options, and the probe's fourth argument): components, by
  selector, whose text size follows the component by design, each with its owner decision's
  number; each and what it holds is not judged against the four sizes. Without a number it is
  refused.
- `intendedTargets`, the same way: controls smaller than 44 px (`targetPx`) by design are no
  longer reported as small; under 24 px they still are (K33).

### Changed

- **One set of fit floors for every game** (K14, 2026-11-30): text 14 px, display 24 px, row 22 px,
  touch target 44 px, badge 14 px, scale 0.6. Only Seasonal Mini Games changes: text 13 to 14,
  target 40 to 44, badge 12 to 14. `FIT_FLOORS` still answers by game, every entry equal;
  `fit.css` has one rule for the page and `[data-sk-game]`.
- **The floors follow the root font:** each is `max(14px, 0.875rem)` and so on, so at a 16 px root
  font nothing changes and at 32 px every floor is twice as high: a reader's larger text is never
  scaled below what they chose. A smaller root font keeps the px. A script that reads a
  `--sk-floor-*` property gets the expression, not a number. `--sk-min-target` stays 24 px.

### Fixed

- The fit no longer counts text for screen readers as content that does not fit (a clipping box a
  pixel high and wide, by its overflow or `clip-path`, `.sk-visually-hidden` among them): a
  screen that fitted could shrink to its floor for a hidden label.
- The probe's "clipped fitted root" no longer reports the tallest letters of a first line standing
  above its line box, where the line height is smaller than the font (an inline element's box
  likewise); what stands out further, or past any other side, is reported as before.

### Migration, per game

The numbers: 1 one set of floors, 2 floors that follow the root font, 3 text for screen readers,
4 the first line's ascent, 5 declared text sizes, 6 declared targets, 7 the root font's event.

- **Seasonal Bingo Royale** takes all seven in one move, and drops its own where the kit's now
  covers it: its `rem` floors (1, 2), its workaround for visually hidden text (3), its fitted
  roots' padding for tall letters (4), its per-screen `allow`s for text sizes (5, as
  `intendedTextSizes` with the decision's number) and for small targets (6, `intendedTargets`, the
  42 px card cells under K18, 2026-11-27), and its own hook for a changed root font where listening
  to `sk-root-font` or a `ResizeObserver` does it (7). A game that already watches the root font
  with a `ResizeObserver` needs no change for 7 and must not add a second listener (added in
  v0.44.0).
- **Seasonal Mini Games** takes 1: its 13 px texts, 40 px targets and 12 px badges rise to 14, 44
  and 14 px; look at its screens at 1024x600, 390x844 and 320x568. 2 to 7 with its next task.
- **Seasonal Cases** and **Seasonal Party** take 1 to 7 with their next task. Their floors do not
  change at a 16 px root font.
- **Every game, from 2:** at a larger root font every floor is higher (at 32 px: 28 px text, 88 px
  targets where a game sizes by `--sk-floor-target`): look at its screens at 32 px. A script that
  parsed a `--sk-floor-*` property measures an element sized by it instead.

## [0.41.0] - 2026-11-28

Owner decisions of 2026-11-28 for every game (a 100 px docked strip, one scale floor, the sweep's
window sizes, screens that fit) and two additions to the probe.

### Decided

- Screens meant to fit do not scroll at any desktop size (K127). The handbook's "How we check" has
  the rules, each with its reason: which screens fit, where a list scrolls, the kit's fit instead
  of fixed sizes, the sweep at the edges, and what a re-check after a fix runs.

### Added

- The probe and the sweep report visible text in none of `--sk-font-size-small`, `-body`, `-lead`
  and `-title` at that window width and root font (`textSizes`, "text size outside the tokens"): a
  heading at the browser's default 24 px, say. Under a fit's scale the scaled and floored sizes
  pass. The kit's start title, result headline and bar count have sizes of their own and are left
  out; a page that does not set the four tokens is not judged. A size a game's owner decided is
  exempted with the screen's `allow`.
- A floor may ask for a list's first items (`first: true`): the first `least` shown items are
  whole, not any `least`.

### Changed

- The sweep's default walk (K128): `SWEEP_SIZES` is five windows, 1920x950, 1280x720, 1024x600,
  390x844 and 320x568 (seven before), walked at both fonts in light, and in dark at 1280x720 and
  390x844 with 16 px: 12 looks a screen, 28 before. A sweep with `sizes` or `themes` of its own
  walks every combination as before; `themes: ['light', 'dark']` alone walks both themes at every
  default size. New option `edges`: sizes walked besides the list, for the two sizes either side of
  each width or height where a game's own layout switches.
- `FIT_FLOORS.scale` is 0.6 for every game (K14, 2026-11-28): Seasonal Bingo Royale's was 1, so
  `useFitScale('bingo')` now shrinks a screen whose fixed parts do not fit. No other floor changed.
- The docked chat strip of a desktop window under 760 px high is 100 px, 150 px before (K126);
  its body keeps 4 px above and below. The game's main area gains the 50 px. `useDockReserve`
  answers 100 there.
- The call slot of that window is 267 × 100, `CALL_SLOT.lowHeight` 100: its frame is 94 px high,
  so the website's view shows its one-row form (its picture needs 150 px, and its column would
  not fit). The slot has this one form there, also where the view had been collapsed, in a window
  made lower since too.

### Fixed, test tools

- The floors count a part with `pointer-events: none` as covering: a hit test passes through it,
  so a layer that lets clicks through could hide rows unseen. Such a layer that paints nothing
  counts too, as any empty box over a list does; a faded-out or hidden one does not.

### Migration, per game

The numbers: 1 the 100 px strip, 2 the scale floor, 3 the window sizes, 4 the fit rule, 5 the text
sizes, 6 the floors.

- **Seasonal Bingo Royale** takes all six in one move. 1: look at its chat in a window under 760 px
  high: a chat of its own puts the messages beside the field (HANDBOOK "The low strip");
  `useDockReserve` answers 100. 2: its screens under `useFitScale('bingo')` may now shrink to 0.6,
  with every text, row and target floor as before. 3: its own size lists give way to the default
  walk, with `edges` for the widths and heights where its layout switches. 4: "How we check" into its
  `CLAUDE.md`; each screen meant to fit is looked at, at 1024x600 first. 5: each "text size outside
  the tokens" finding gets a token size, or an `allow` with the owner's decision. 6: `first: true`
  where a decision means the first items; a floor under a layer that takes no click may now fail.
- **Seasonal Mini Games** and **Seasonal Cases** take 1 and 3 to 6 with their next task, as above;
  2 changes nothing for them.
- **Seasonal Party** takes 1 and 2: its chat in the low strip; its scale floor was 0.6 already.
- **Website mode, every game:** the website's chat frame lays itself out. By its stylesheets
  (read at `f8f2cdf`, not rendered) a signed-in member's tabs, padding and field need about 136 px,
  so they do not fit the 90 px the low strip gives, as they did not fit 124 px before. That is the
  website's to change.

## [0.40.0] - 2026-11-27

Findings of Mini Games, Cases and Bingo on v0.39.1, a local website-mode preview and four
handbook rules.

### Decided

- **Four rules** (K125, HANDBOOK "Where a check may look and write"): server-only changes with the
  way to the server; no test writes the owner's development database; fixed seeds, every outcome;
  website-mode parts in the local preview before a merge.

### Added

- **`sk-preview`** (K124): a game in website mode on this computer, behind the stand-in, with one
  test member signed in and a stand-in shared call (OPERATIONS.md; ADOPTION.md per game). The
  stand-in takes `port` and `sharedCall`, and a taken port is now an error.
- **Declared motion:** a screen's `intendedMotion` (`selector`, `decision` with a number; the
  type `IntendedMotion`), and the same as the last argument of `settle` and `setTheme`, excuses
  the motion of that part and of what it holds. Other motion is still reported; a declaration
  without a number is refused.
- **`useScrollTabStop()`** answers a ref callback: a box rendered after its component gets its
  Tab stop, and is let go when it leaves. With a ref passed in, as before.

### Fixed, test tools

- **Floors:** a row counts as whole only where nothing is painted over it: its corners and middle
  are hit-tested, and a scrolling box's sticky `::before` or `::after` (a "More below" sign) is
  taken off that box's visible area. A floor that counted covered rows may now fail.
- **Sweep:** it waits for stillness again directly before axe, so a fade that starts after the
  probe is no longer judged as poor contrast.
- **The wait for motion on a held clock:** `setTheme`, `settle` and the sweep return with
  `page.clock.pauseAt` in force: the limit, the quiet moment and the steps are the test's own
  time, and the page is only read. CSS animations and transitions keep running on the browser's
  timeline while a clock is held; motion a script drives stands still. The sweep's wait for two
  frames, which a held clock never gave, is gone: the quiet moment covers it.

### Migration, per game

Every game: the handbook's four rules (K125) go into its own `CLAUDE.md` with this move, and
`sk-preview` is how its owner looks at website-mode parts before a merge (ADOPTION.md "The local
preview").

- **Mini Games:** a box rendered later takes `const box = useScrollTabStop()` and `ref={box}`, so
  its remaining reason for a copy goes; the countdown bar that steps every second is declared as
  `intendedMotion` with its decision, and any exemption for it goes.
- **Seasonal Cases:** the `setThemeHeld` workaround in `e2e/screens.spec.ts` can go: `setTheme`
  returns on a held clock.
- **Bingo Royale:** the contrast exemption for the recap card's fade can go; its own fix of the
  7 places' floor stays valid (the kit's floor now counts no covered row either).
- **Seasonal Party:** nothing beyond the pin.

## [0.39.1] - 2026-11-27

Follow-ups to v0.39.0, before the games adopt it.

### Fixed

- **`useScrollTabStop`** gives a Tab stop only to a box that scrolls: taller content and a computed
  `overflow-y` of `auto` or `scroll` (before: any taller content, also a clipped one). It also looks
  again when the box's class changes.

### Changed

- **One wait for motion:** `settle` and `setTheme` use the sweep's wait: they also wait for a late
  start (250 ms of rest) and give up after 5 s with an error (before: until the test's own time
  limit). The sweep now waits once a look, not twice.

### Documented

- **The commit check, proven on a real signature** (run
  [46013416967](https://github.com/weudlll-cyber/seasonal-kit/actions/runs/46013416967)): the
  release's commit passed `sk_image_verify`, another was refused, with the cosign
  `sk_cosign_install` installs; the proof workflow now verifies with that one.
- **Restoring onto a new server** (OPERATIONS.md): the new server's keys differ, so `restore`
  stops; `--force-env` is the expected step, after checking the backup (its name and a drill). The
  usage texts of the admin command and `ops/backup.sh` say so.

### Migration, per game

- **Mini Games:** the kit's hook now does all its `components/scrollTabStop.ts` does, and more
  (the style is watched): the copy can go.
- **Bingo Royale:** reads OPERATIONS.md "Restoring onto a new server" before its server move.
- **Seasonal Cases:** nothing.
- **Seasonal Party:** nothing beyond the pin.

## [0.39.0] - 2026-11-27

Findings of the games' moves to v0.38.0 (Bingo Royale, Seasonal Cases, Mini Games).

### Added

- **`useScrollTabStop`** is exported from `@seasonal/kit/react`: a ref's element is a Tab stop
  while its content is taller than it. A game's own copy can go.

### Added, test tools

- **Intended overlaps:** a screen's `intendedOverlaps` (`control`, `over`, `decision`; the type
  `IntendedOverlap`, also `probe`'s third argument) leaves out an overlap the game's owner decided
  on. One whose decision names no number is refused.
- **Exemptions for what is not visible:** a screen's `allow` takes
  `{ finding, onlyNotVisible: true }`, which leaves the finding out only where nothing of its
  element can be seen; a probe finding about such an element ends with " (not visible)".

### Added, operations

- **`sk_cosign_install`** (`ops/lib/image.sh`): installs cosign 3.1.6, only where the download
  carries the pinned published checksum.
- **`SK_IMAGE_COMMIT`:** `sk_image_verify` refuses an image whose signature names another source
  commit. Unset, as before.

### Changed

- **Docked screen:** its group "Game screen" is named by a hidden element in place of an
  `aria-label`, so axe `region` passes and looks inside it. The Tab stop and the name stay.
- **`axeFinder`** also runs axe `region` and `landmark-main-is-top-level`, so a game's content
  outside every landmark is now a finding.
- **Dense list** (K117): the probe passes a button of 24 px in `.sk-dense-list`, like a link.
  The stylesheet sizes no button: that stays the game's.

### Fixed, test tools

- **Probe:** the words inside the chat bar's ellipsis are no longer reported outside the window
  (v0.36.0 told only the cut-text rule of the kit's ellipses, not the rules about boxes).
- **Sweep:** it also waits for animations that start late (nothing moving for 250 ms), and what
  still moves after 5 s is a finding.
- **Dense list:** a control hidden or scrolled out of view no longer counts as a link's neighbour.
- **Dense list without its stylesheet:** the probe's finding names `components.css`; the list's
  least size no longer vanishes without `fit.css` (ADOPTION.md).

### Fixed, operations

- **Restore drill:** it waits for its database over TCP (60 s at most) in place of a socket check
  and a fixed pause, so it never starts into the set-up server's shutdown. A game's own health
  check should do the same (OPERATIONS.md "Waiting for the database").
- **Restore** has the game write its secret files (`game_backup_secrets`) before it compares them,
  so the comparison never meets a stale or missing set. On a server whose keys differ from the
  backup's, a fresh one included, `restore` now stops and asks for `--force-env`.

### Documented

- A game's required checks, never the nightly suite; `scan.yml`'s `blocking: true`; a policy that
  lists frame paths must name `/embed/call/shared` (this corrects v0.37.0's "the game's
  `frame-src 'self'` allows it", true only of such a policy) (ADOPTION.md).

### Migration, per game

Every game: `axeFinder` now runs axe `region`, so content outside every landmark is a finding
(put it in the game's `main` or another landmark); a test that reads the docked screen's name
reads it through `aria-labelledby`.

- **Bingo Royale:** `restore` now writes the key files first, so a restore onto a server with other
  keys, a fresh one included, needs `--force-env`; the key check it runs before the kit's restore
  for that reason can go. The installer calls `sk_cosign_install` and passes `SK_IMAGE_COMMIT`;
  its own revision-label check can go. Dense rows with buttons use `.sk-dense-list`; its allowance
  for the own name link under the strip goes; the stylesheet is `components.css`.
- **Seasonal Cases:** its allowance for `region` goes; its drill and health check already wait over
  TCP, so nothing more.
- **Mini Games:** the allowance for the chat bar's newest message goes; the guess rows' exemptions
  that mean "not shown there" become `{ finding, onlyNotVisible: true }`; the overlaps laid on
  purpose become `intendedOverlaps` with their decisions (O48, O97); `useScrollTabStop` may replace
  its `scrollTabStop` (the kit's looks at heights only, not at the box's `overflow`); its website
  policy already names `/embed/call/shared`.
- **Seasonal Party:** nothing beyond the pin.

## [0.38.0] - 2026-11-27

Two additions to the sweep, from Mini Games' move to v0.34.0.

### Added

- **A screen's `setup`** (K115): runs once before the screen's looks, for a fresh sign-in where
  the looks would pass a server's request limit. A failing one is a finding, and the walk goes on.
- **A screen's `floors`** (K116, the type `VisibleFloor`): at least so many elements of a
  selector wholly in sight, at the named sizes (all without them) and fonts (16 px without them),
  with the owner's decision in the finding. A floor that no look checks stops the sweep.

### Migration, per game

- **Mini Games:** in `e2e/sweep.spec.ts` the sign-in before each screen becomes the screen's
  `setup` (`screens.map((s) => ({ ...s, setup: () => freshSession(p) }))`), and its own loop over
  the screens goes (the sweep goes on since v0.36.0); declares its guess list's floor (26 rows at
  1280 x 720, its owner decisions 50 and O109, and 20 and 16 where its games ask for them) as
  `floors`.
- **Bingo Royale:** declares the 7 places whole above the chat strip of the docked result at
  1280 x 720 (its owner decision of 2026-11-24) as a floor.
- **Seasonal Cases:** declares any floor its owner decided; with none, nothing.
- **Seasonal Party:** nothing beyond the pin.

## [0.37.0] - 2026-11-27

The kit's part of the one shared call (K77), released now that the website provides it
(seasonal-entertainment `f8f2cdf`).

### Added

- **`SharedCallSlot`, `BackToCall`, `connectSharedCall` and `sharedCallEmbedUrl`** (K77): the view
  `/embed/call/shared` of whichever call is shared, shown only while it is live (`ended` may say
  `unshared`), and the link back to `/calls/<id>`.
- **`onSharedCall`** on `DockedScreen` and `ChatDock` (K114): the dock's slot holds the shared
  call's view, in the places a linked call has. Unset or undefined, as before.
- **Website stand-in:** `/embed/call/shared`, which says nothing until the test makes it.

### Migration, per game

Website mode only: the view is the website's own page on the game's origin
(`/embed/call/shared`, under `/games/<slug>/`), so there is no address to set, and the game's
`frame-src 'self'` allows it; the game sets no `Permissions-Policy` that turns off `autoplay` or
`fullscreen`. **Standalone there is no website: pass nothing, and nothing is framed** (never render
the slot there: a game that answers every path with its own page would frame itself). A screen
`withoutChat` has no slot. The way: keep the id in state, pass the setter to the dock only in
website mode (`onSharedCall={website ? setCall : undefined}`), and put
`<BackToCall callId={call} />` where a round's result shows. Import `@seasonal/kit/call.css`.

**The one browser check:** behind `startWebsiteStandIn`, open a docked screen; in the frame
`shared-call-frame` call `window.say('ready', { call: 7, status: 'live', signedIn: true })`:
`shared-call-slot` shows and `back-to-call` links to `/calls/7`. Then
`window.say('ended', { reason: 'unshared' })`: both go. Standalone, `shared-call-slot` is not on
the page.

- **Bingo Royale:** `onSharedCall` in `apps/web/src/shell/DockedChat.tsx`, `BackToCall` on the
  result; add `call.css`.
- **Mini Games:** `onSharedCall` on the `DockedScreen` with chat in
  `apps/web/src/match/DockedMatch.tsx`, `BackToCall` on the result; add `call.css`.
- **Seasonal Cases:** `onSharedCall` on the `DockedScreen` with chat in `apps/web/src/App.tsx`
  (`mode.mode === 'website'`), `BackToCall` on the result; it has `call.css`.
- **Seasonal Party:** nothing beyond the pin until it embeds in the website with a docked chat;
  then as above.

## [0.36.0] - 2026-11-27

Findings of the games' moves to v0.34.0 (Seasonal Cases, Mini Games, Bingo Royale).

### Added

- **`.sk-dense-list`** (`components.css`, K112): a list of linked names whose links are 24 px high
  with room between them; the probe passes them there and only there.
- **Probe:** `overlaps` (a control over or under a part beside it), boxes past the top and bottom
  of the window, the kit's own ellipses in one list.
- **`axeFinder(builder, { exclude })`**, and the sweep waits for animations that end.
- **Website stand-in:** `emailVerified: false` for a member, `keepAliveMs`, and a chat frame that
  shows its room and theme. A login page of its own is declined: a game tests its own sign-in.
- The type `Attempt` (`FailureBrake.reserve`) is exported from `@seasonal/kit/server`.

### Fixed, operations

- **Rollback** skips, with a sentence, a stack file the update did not keep, and puts files back
  by renaming, so the running command is never written into.
- **A failed restore** starts the stopped app again and says what state the data is in.
- **`status` writes no secret file:** a game writes them in the new optional hook
  `game_backup_secrets`, called before a backup alone.

### Changed

- **Docked screen:** its scrolling box is `role="group"`, no landmark (still a Tab stop named
  "Game screen"); a test that looks for the region looks for the group.
- **Probe:** its answer has the new list `overlaps`; a fitted root that scrolls clips nothing.
- **Sweep:** a screen that does not open is a finding, and the walk goes on.
- **Header:** "Signed in as" shows from 1600 px up (before 1441 px); below it is read out and the
  name stays, so Cases' organiser header stays one row at 1536 x 768 (K111).

### Fixed

- **Large text** (at 200 %, no part cuts, hides or pushes content away):
  - the game bar grows when its content needs more than one row, on every screen; its facts wrap
    (before: buttons above the window on a desktop, facts ending in "…");
  - the start card scrolls what its smallest scale cannot fit, from its top, as a Tab stop only
    then (before: clipped);
  - a result headline in a narrow place shows whole (before: cut after two lines);
  - on a phone of 640 px and less the open chat sheet takes its own room above the bar, so no
    control lies partly under it;
  - a panel's padding and a button's sides give way before the words on a narrow screen.

### Decided

- **Handbook "How we check"** (K110): the working rule for checks in one place; a big move builds
  first and checks once. Release images, blocking scans and the kit's own browser specs (K113).

### Migration, per game

Every game: takes the handbook's "How we check" into its own `CLAUDE.md` with this move. A test
that finds the docked screen's content as a region finds a group (`role="group"`, "Game screen").
The probe may report more (`overlaps`, boxes past the top or bottom): fix it, or exempt it with
its reason (K110).

- **Mini Games:** pin. Drops its own padding, bar, start card, headline and chat sheet rules
  where the kit's fixes replace them; `Attempt` is imported, not derived; its sweep may take all
  screens in one call; its allowance for the chat bar's newest message goes. The start hook that
  writes the keys into the env file stays (OPERATIONS.md).
- **Seasonal Cases:** pin. Drops the allowance for the bar's cut facts at 200 % (`e2e/
screens.spec.ts`, BACKLOG 77) and for `landmark-main-is-top-level` (78); nothing for the header
  at 1536 px (79); `Attempt` from the kit.
- **Bingo Royale:** pin. Moves `secret_files` out of `game_backup_settings` into the new hook
  `game_backup_secrets`; drops the empty `kit` folder it makes for older kept stacks (`ops/sbr`);
  `.sk-dense-list` on its result and ranked lists in place of its 24 px allowance; `axeFinder`'s
  `exclude` for the chat frame; `emailVerified: false`, `keepAliveMs` and the frame's room and
  theme replace its stand-in workarounds; its own wait for animations goes; `Attempt` from the
  kit. `ops/lib/db-roles.sql` stays as a stand-in, and the docked chat bar needs no change (the
  last row is fully visible at the bottom).
- **Seasonal Party:** nothing beyond the pin.

## [0.35.0] - 2026-11-26

Shared parts for the way to production, and three Seasonal Cases findings.

### Added

- **Signed release images** (K109): `.github/workflows/release-image.yml` builds on a tag, pushes
  to the container registry with an SBOM and signs both keyless; `ops/lib/image.sh`'s
  `sk_image_verify` refuses an unsigned or foreign image.
- **Security scans** (K108): `.github/workflows/scan.yml`, a reusable workflow: Trivy over the
  image and the lockfile, a ZAP baseline against the started app; report-only unless `blocking`.
- **Privacy data list** (K107): the template `docs/templates/PRIVACY-DATA.md` and
  `findPrivacyGaps` in `@seasonal/kit/testing`, which names every unanswered column.

### Fixed

- **Website stand-in:** its step icon is a visible shape of its own (64 x 64), not one pixel.

### Changed

- **Route file** (`ops/lib/website-route.sh`): it says why `/metrics` is refused and, with
  `SK_ROUTE_TRUSTED` set, from which addresses the app takes the proxy secret.
- ADOPTION.md and the handbook: after moving the kit pin, delete `node_modules/.vite` and restart
  the dev server.
- **Handbook** (K106): a game's full browser suite runs nightly and on demand, not on every pull
  request.

### Migration, per project

Nothing in a project's code changes by taking the pin; these are the steps to production.

- **Bingo Royale:** checks `docs/PRIVACY-DATA.md` against the template (its columns are Table,
  Field, Purpose, How long, Deleted when: it renames them and adds "Seen by" and "Leaves the
  server") and adds the test; its Trivy step of the `image` job gives way to a call of
  `scan.yml`; `release.yml` becomes a call of `release-image.yml` (its tag check stays as a job
  before it) and the installer pulls with `sk_image_verify` before production; adds a nightly
  `browsers.yml` and drops the full browser jobs from pull requests. Sets `SK_ROUTE_TRUSTED`.
- **Mini Games:** writes `docs/PRIVACY-DATA.md` before production and adds the test; replaces the
  Trivy step with the scan call; adds the release call, and its installer verifies and pulls
  before production; keeps `browsers.yml` and runs no full browser suite on pull requests. Sets
  `SK_ROUTE_TRUSTED`.
- **Seasonal Cases:** writes `docs/PRIVACY-DATA.md` before production and adds the test; replaces
  its Trivy step with the scan call (its check for development tools in the image stays); the
  release call and `sk_image_verify` before production (one image per mode: two calls, each with
  its own `image` and `build-args`, `SC_MODE=…`); keeps `browsers.yml`, no full suite on pull
  requests. Sets `SK_ROUTE_TRUSTED`.
- **The website:** adds the scan call (`dockerfile: deploy/site/Dockerfile`, its `build-args`,
  `lockfile: package-lock.json`, its own `start`).

## [0.34.0] - 2026-11-26

The base components, as the owner took them after his look (K95), one header look for every
game (K96), and seven fixes from Seasonal Mini Games' v0.32.0 adoption (K97 to K103).

### Added

- **`components.css`** (K95): opt-in classes `sk-btn` (`--primary`, `--danger`, `--big`),
  `sk-panel` (`--inset`), `sk-field`, `sk-input`, `sk-select`, `sk-field-help--error`, `sk-chip`
  and `sk-badge-live`. From the base styles of Mini Games and Bingo Royale.
- **Admin restore** (K98): `SK_ADMIN_SECRETS_DIR` makes `restore` put the backup's secret files
  there (`--secrets-to`); without it, as before.
- **`SeasonIcon`** (K99): `size` takes any CSS length as text; `mono` draws the icon in
  `currentColor` (`seasons.css`).
- **`createApiClient`** (K100): `retry(error)` may send a refused request once more, e.g. after a
  two-factor step-up.
- **`securityHeaderSet`** (K101): a plain-http frame source with a path on a development host
  (`localhost`, `127.0.0.1`, `[::1]`, `*.localhost`, `*.test`). Browsers' policies know no IPv6
  literal and may ignore a `[::1]` source.
- **`findLowContrast`** (K102): follows `var()`, works out `color-mix(in srgb, …)`, takes such
  values in pairs, and reports what it cannot work out.

### Changed

- **The header's account chip** is filled (second surface colour) with small bold text.
- **"Sign in"** in the header, signed out, is the solid button, the only primary one there
  (class `sk-header-primary`).
- **The back link in the header on a phone** takes a lower row (30 px instead of 44 px at the
  default text, the words' own lines from about 150 %); its tap area stays 44 px.
- `header.css` brings `header-account.css` along (the account's rules moved there).
- **`startWebsiteStandIn`** (K103): its `authorize` route answers 500 to a request carrying the
  game's proxy secret header.

### Fixed

- **Database roles** (K97): the owner may create temporary tables, so a migration that uses one
  runs on a fresh install. The app role still creates nothing.

### Migration, per game

- **Bingo Royale:**
  - buttons, panels, fields, chips: `.sbr-btn` (`--primary`, `--danger`, `--big`), `.sbr-panel`
    (`--inset`), `.sbr-field`, `.sbr-input`, `.sbr-select`, `.sbr-chip` and `.sbr-badge-live` of
    `packages/ui/src/base.css` give way to the `sk-` classes. Looks different: a disabled button is
    muted on the second surface instead of faded, a disabled field looks locked;
  - back link and sign-in: `shell/header.css` drops its `.sk-header-chip` rules, its solid "Sign
    in" rule and its phone `.sk-back-link { min-height: 0 }` (which would cut the tap area).
    Looks different: the chip's padding is the kit's (it stays on one line on a phone, and wraps in
    the folded menu), and the phone's back-link row is about 11 px higher than Bingo's own at the
    default text. Its wider button padding stays its own rule, if it keeps it.
  - the fixes: nothing required. Its `db-roles.sql` copy gives way to the kit's as before; a
    `findLowContrast` pair that now meets a `var()` is checked instead of throwing.
- **Mini Games:**
  - buttons, panels, fields, chips: `.smg-btn` (`--primary`, `--danger`, `--big`), `.smg-panel`
    (`--inset`), `.smg-field`, `.smg-input`, `.smg-select`, `.smg-field-help--error`, `.smg-chip`
    and `.smg-badge-live` give way to the `sk-` classes; the field lock and the signed field stay
    its own. No look change intended;
  - back link and sign-in: nothing to remove. Looks different with the pin: the chip filled with
    small bold text, "Sign in" solid when signed out, a lower back-link row on phones.
  - the fixes: drops its own `GRANT TEMPORARY` for the owner role; sets `SK_ADMIN_SECRETS_DIR`
    in its admin command's settings and drops its own tool for the secrets; its season icon is the
    kit's (`size="1rem"`, `mono`); the admin app's `api` becomes `createApiClient` with
    `retry: async (e) => e.code === 'AUTH_STEP_UP_REQUIRED' && (await askStepUp())`; its own-row tint
    test becomes `findLowContrast` pairs with `color-mix()`; its stub's secret check goes.
- **Seasonal Cases:**
  - buttons, panels, fields: `.button` (and `.button-solid`), `.card` and the bare `input` and
    `select` rules of `shell/shell.css` give way to `sk-btn` (`--primary`), `sk-panel`,
    `sk-input` and `sk-select`. Looks different: bolder, larger button text, a danger button, the
    locked look of disabled controls. It has no chip or live badge of its own;
  - back link and sign-in: its `ShellBar` wraps the kit's `AppHeader`, so the three header looks
    apply with the pin: the chip filled with small bold text, "Sign in" solid when signed out, a
    lower back-link row on phones (corrected in v0.36.0).
- **Seasonal Party:** nothing; its back link sits in its own bar and is unchanged.

## [0.33.0] - 2026-11-26

Fixes from Seasonal Bingo Royale's v0.22.0 adoption report.

### Fixed

- **Restore order** (K91): `ops/backup.sh restore` decides every refusal (a differing secret file,
  a `--secrets-to` that is no folder, a missing setting, the manifest) before the app is stopped or
  anything replaced. Until now a differing secret stopped it after the database was overwritten.
- **`FailureBrake` and parallel guesses** (K92): `reserve(key)` returns an attempt holding one of
  the key's `limit` places, ended with `failed()` or `passed()`, or null while braked. Guesses sent
  together passed `braked` before the first failure was counted.
- **Result headline:** the frame sets its line height (1.3), so a game's tighter heading no longer
  has its descenders clipped by the two-line clamp.
- **Folded header:** the Menu button and the theme toggle wrap together, as one group.
- **Phone chat bar:** its text and unread count grow with the player's font size.

### Added

- `FailureBrake` takes its rule as a function too, read at each check, as `RateLimiter` does.
- **`ResultFrame` `dense`** (K93): one card, small padding, the headline on one row with its
  lines.
- **Step badges give way** (K94): where the header's items would take a second row, the chip shows
  only the first badge, then none, before the header folds. Hidden badges are still read out; the
  folded menu shows all.

ADOPTION.md's Bingo section describes its master as it is.

### Migration, per game

- **Bingo Royale:** passes its admin-set limits to `FailureBrake` as the function (`liveRule`),
  and `behindBrakes` uses `reserve`; the `LoginBrake` class goes, so `auth/loginBrake.ts` goes too
  once `behindBrakes` is moved or nothing else is left in it.
- **The header's markup:** the Menu button, the panel and the theme toggle sit in
  `.sk-header-controls`. A game's stylesheet that addresses them as direct children of
  `.sk-header` writes a descendant selector; `header.css` also brings `header-dev.css` along.
- **Bingo Royale:** `dense` on its final placement; it re-measures the places and the fold at
  1280 x 720.
- **The others:** nothing breaks. A sign-in that calls `braked` then `failed` still lets parallel
  guesses through until it calls `reserve` instead.

## [0.32.0] - 2026-11-26

Two database roles for every game (K90), from Bingo Royale.

### Added

- **`ops/lib/db-roles.sh`** and **`db-roles.sql`**: `sk_db_roles_apply` sets up the owner and app
  roles and gives the schema to the owner; passwords on standard input only.
- **`grantAppRole`** in `@seasonal/kit/server`: the app role's rights after every migration, with
  append-only and read-only tables.

### Migration, per game

- **Bingo Royale:** `ops/lib/db-roles.sql` and `db/roles.ts` give way to the kit's (prefix `sbr`,
  its four append-only tables, `schema_migrations` read-only).
- **Mini Games and Seasonal Cases:** a migration step that connects as the owner (a command or a
  service that runs before the app), the two passwords in the settings, `sk_db_roles_apply` in the
  installer and after a restore, `grantAppRole` after migrating; the app's `DATABASE_URL` becomes
  the app role's. Convert an existing install once, with a backup first.

## [0.31.0] - 2026-11-26

The hardening of a game's containers (K89).

### Added

- **`findWeakContainers`** in `@seasonal/kit/testing`: names each hardening setting a game's
  Compose file lacks. The settings are in OPERATIONS.md "Container hardening".

### Migration, per game

- **Bingo Royale and Mini Games:** add `read_only` with its `tmpfs`, `cap_drop: [ALL]` and the four
  capabilities to the database service (their app services have the settings already), and a test
  that calls the check. A proxy service names the capabilities it needs, or says why it is
  unchecked. Rehearse an upgrade with existing data first.
- **Seasonal Cases:** the same in its Docker install; its app service has the settings already.

## [0.30.0] - 2026-11-26

The basic security of a standalone game's server (K88).

### Added

- **`ops/lib/host-baseline.sh`**: `sk_host_baseline` allows SSH's real ports, 80 and 443 and
  turns the firewall on, turns on automatic security updates and adds a fail2ban SSH jail. It only
  adds, never changes the SSH configuration, and does nothing in website mode.

### Migration, per game

- **Bingo Royale and Mini Games:** the installer calls `sk_host_baseline` with its install mode;
  the operator guide's manual firewall, update and fail2ban steps go (the SSH advice stays).
- **Seasonal Cases:** its Docker installer calls it.

## [0.29.0] - 2026-11-26

The admin command every game shares (K87), from Bingo Royale's `sbr`.

### Added

- **`ops/lib/admin.sh`** (with `admin-update.sh`, `admin-uninstall.sh`): `status`, `update`,
  `confirm`, `rollback`, `backup`, `restore`, `logs` and `uninstall` for a game's own command, which
  sets its names and hooks (OPERATIONS.md). Uninstall removes one environment and keeps the backups.
- **`sk_route_remove`** in `ops/lib/website-route.sh`: the uninstall's removal of the game's route
  file.
- **Docs:** [concepts/shared-ops-parts.md](docs/concepts/shared-ops-parts.md), how the four projects
  install, operate and secure their games.

### Migration, per game

- **Bingo Royale:** `ops/sbr` becomes a short command on the library (its database roles, recovery
  key and website refresh in `game_before_start`; `admin`, `maintenance` and `loadcheck` stay its
  own verbs). The kit's restore asks `[y/N]` and says its own lines.
- **Mini Games:** `ops/smg` becomes a command on the library and gains `uninstall`; its wait for
  running rounds is `game_before_update`; an unconfirmed update now blocks the next.
- **Seasonal Cases:** gains one command with `update`, `rollback` and `uninstall`; `admin` stays
  its own verb. Copy the kit's whole `ops/` folder.

## [0.28.0] - 2026-11-26

The season icons, the header's brand link at 44 px, one operator contact address for every
installer, and the working rule for checks.

### Added

- **The season icons** (K83): the website's four drawings in `seasons/`, `seasons.css` and
  `SeasonIcon`. Not under the AGPL ([seasons/README.md](seasons/README.md)).
- **`ops/lib/operator.sh`** (K85): `sk_operator_email`, the operator's contact address from one
  file on the server.

### Changed

- **The header's brand link is a 44 px target** (K84): its box grows (19–38 px before); the logo
  and the header's height stay.
- **Every game has a one-command install and an operator guide** (K86; HANDBOOK).
- **The working rule for checks** (K82; HANDBOOK, CLAUDE.md): one browser spec file locally where a
  change touches what it checks; no waiting for CI between pieces.

### Fixed

- **The account chip read "Signed in asOlga"** above 1440 px: the space was lost between two parts
  of the chip. The chip is that space wider there.
- **Docs:** an installer copies the kit's whole `ops/` folder, never `ops/backup.sh` alone.

### Migration, per project

- **Website** (seasonal-entertainment): add the `cancel-in-progress` concurrency to its `ci.yml`
  (it has none today). It may read `/etc/seasonal/operator.env` in its installer (its own
  decision).
- **Bingo Royale:** its installer calls `sk_operator_email` in place of its own `--email` handling
  (the flag keeps working). Its eight season files equal the website's: delete its copies of the
  four optimized ones and use the kit's (`seasons.css`, `SeasonIcon` or the package paths); the
  `source/` files are not in the kit.
- **Mini Games:** its installer calls `sk_operator_email`, as Bingo's. Use the kit's season icons;
  its four optimized files differ, so it then shows the website's current drawings. Its copy at
  `$SMG_ROOT/kit/backup.sh` becomes a copy of the kit's whole `ops/` folder, keeping the layout.
- **Seasonal Cases:** its Docker installer copies the kit's whole `ops/` folder, not
  `ops/backup.sh` alone (the script fails without `ops/lib/`), and uses `sk_operator_email` when it
  moves. If it shows season icons, the kit's; else nothing.
- **K86, install and guide:** **Mini Games and Bingo Royale:** nothing, they follow it (Bingo checks
  that its guide has the update and uninstall sections). **Seasonal Cases:** moves
  `deploy/install.sh` to `ops/install.sh` and joins `docs/INSTALL.md` and
  `docs/OPERATIONS-CASES.md` into `docs/operator-guide.md` at its next adoption, keeping their
  content.

## [0.27.0] - 2026-11-26

Fixes for what Seasonal Cases and Mini Games reported on v0.22.0.

### Added

- **`guardedFetch({ localOrigins })`**: exact origins from a game's server configuration that may
  be reached over plain http and at a private or container address; every other rule stays.
- **`writeCheck({ crossOrigin })`**: named writes another site's page may make, by method, exact
  path and exact origins; the request passes its `url`.
- **`securityHeaderSet`**: `frames` also takes an https origin followed by a path; `secure: true`
  adds `upgrade-insecure-requests`.
- **`--sk-bar-gutter`**: the game bar's inline padding at every width, for a game to set; unset, the
  bar looks as before.

### Changed

- **The security headers** add `script-src-attr 'none'`.
- **`guardedFetch` opens a connection of its own for every call**, so no pooled socket is used that
  its address check never saw (security pass).

### Fixed

- **The header's fold no longer depends on how the page got there** (K79). A header folded once
  stayed folded until the window grew past that width. Now it is measured again on a new window
  width, a change of its own size and loaded web fonts, always from the unfolded layout.
- **The backup units no longer point into the pnpm store.** `print-units` writes the path the
  script was called by, and refuses one inside `.pnpm`.
- **The Menu button no longer depends on the order of the kit's CSS files.** With `bar.css` after
  `header.css` it showed in an unfolded header.
- **A docked screen's content is reachable by keyboard.** `DockedScreen`'s scrolling box is a Tab
  stop, the region "Game screen" (axe `scrollable-region-focusable`).
- **The plain-http session cookie takes the base path** (development): it had `Path=/` whatever
  `basePath` said.
- **Docs:** `backup` needs Linux, a Windows drill runs in a Linux container (OPERATIONS.md); how
  Cases reads the season feed and what Mini Games' old backups need (ADOPTION.md); one CI run per
  push (HANDBOOK.md, K80); a website-mode game is framed by the website only (K81).

### Migration, per game

- **Bingo Royale:** if it uses `securityHeaderSet`, pass `secure: true` where served over https and
  check no page has an inline event handler (`onclick="…"`). Nothing else.
- **Mini Games:** with `securityHeaderSet`: `secure: true` over https, `mode: 'website'` in website
  mode (K81), `https://<website public host>/embed/chat` in `frames` in place of its own
  `frame-src` override, no inline event handler. `writeCheck`: list `POST /api/v1/auth/handoff`
  with the embed origins, pass `url: request.url`, drop the path exemption. Read
  `SMG_WEBSITE_LOCAL_URL` through `guardedFetch({ localOrigins })` and drop the account feed's
  plain fetch and `readLimited`. Set `--sk-bar-gutter: 0` where the page already has a gutter. Set
  `push.branches` to `[master]` in `.github/workflows/ci.yml`.
- **Seasonal Cases:** remove its own workarounds for the header fold, the Menu button and the
  docked content if it has any; call `node_modules/@seasonal/kit/ops/backup.sh print-units` when it
  takes the backup; move its account feed's plain fetch onto `guardedFetch({ localOrigins })`; with
  `securityHeaderSet`, `secure: true` over https; set `push.branches` to `[master]` in
  `.github/workflows/ci.yml`.

## [0.26.0] - 2026-11-26

The website's stand-in for the games' browser tests (DECISIONS K74). Opt-in, test code only.

### Changed

- **`ops/backup.sh` takes a database URL with its password** (K75): `SK_BACKUP_DB_URL` is split into
  the address and the percent-decoded password, passed as `PGPASSWORD`, never on a command line; a
  `password=` in the query is refused. A URL without a password works as before.

### Added

- **`startWebsiteStandIn`** in `@seasonal/kit/testing`: one local server that answers as the website
  and its proxy for a game: sign-in through the proxy with the identity headers and the game's secret,
  `/login`, the season feed, the game's open rounds as the website reads them, step icons, and the
  chat and call frames that speak the website's messages. From the website stand-ins of Mini Games,
  Seasonal Cases and Bingo Royale.

### Migration, per game

- **All three games:** nothing is required; see [docs/ADOPTION.md](docs/ADOPTION.md) "Since v0.26.0".
- **Seasonal Cases:** moves to Docker before production, then takes the kit's backup unchanged (K76).

## [0.25.0] - 2026-11-26

Operations parts (DECISIONS K71 onwards). Opt-in; nothing runs unless a game runs it.

### Added

- **`latencies`, `inBatches` and `watchServer`** in `@seasonal/kit/testing` (K73): the load check's
  measuring helpers from Bingo Royale's and Mini Games' `load/`; scenarios stay in the games.
- **`ops/lib/website-route.sh`** (K72): the installer's route-file step of a website install, for nginx
  and Caddy, from Mini Games' `website-route.sh` (itself from Bingo Royale's): writes the game's own
  route file, checks, restores on refusal and reloads. Tested against the real nginx and Caddy,
  imported as the website's configuration imports it.

### Changed

- **`ops/backup.sh` is split** (K71): the entry sources `ops/lib/backup-core.sh` and
  `ops/lib/backup-restore.sh`, which ship in the package. Same commands, variables and behaviour.

### Migration, per game

- **All three games:** nothing is required; each part is listed in
  [docs/ADOPTION.md](docs/ADOPTION.md) under "Since v0.25.0".

## [0.24.0] - 2026-11-26

Client parts (DECISIONS K68 to K70). Every one is opt-in; a game that changes nothing sees today's
behaviour.

### Added

- **`createApiClient`, `ApiError`, `basePathOf`** (main entry) and **`useApiGet`** (React) (K70): one
  client for a game's own server calls with one error shape, and a hook for one GET answer. From
  Bingo Royale's and Mini Games' `shell/http.ts` and their loading hooks.
- **`clockOffset`, `useCountdown` and `StartCard`'s `opensAt`** (K69): a countdown on the server's clock,
  the visitor's offset measured from answers that carry the server's time; nothing shows until it is
  measured. From Mini Games' clock sync and Bingo Royale's countdown.
- **`StepBadges`** and `steps.css` (K68): the header's step badges beside any name, for boards, player
  lists and lower thirds. The header uses it; `header.css` brings `steps.css` along, and the header
  looks as before. From the three games' own badge components.

### Migration, per game

- **All three games:** nothing is required; each part is listed in
  [docs/ADOPTION.md](docs/ADOPTION.md) under "Since v0.24.0".

## [0.23.0] - 2026-11-26

Test tools for the games' own suites, in a new entry `@seasonal/kit/testing` (DECISIONS K66). Opt-in:
no other entry imports it and no game changes until it uses it.

### Added

- **`setTheme`, `settle`, `captureLook`, `DESKTOP`, `PHONE` and `SWEEP_SIZES`**: the theme switch and
  the screenshots of a look in a browser test, from Bingo Royale's and Mini Games' `e2e/screens.ts`.
- **`findFixedColours`, `findSmallText` and `findLowContrast`**: static guards a game calls from its own
  Vitest test, from Bingo Royale's `noFixedColours`, `minTextSize` and `designTokens` tests.
- **`probe`, `sweep` and `axeFinder`** (K67): one call that walks a game's screens at seven sizes, 100 %
  and 200 % root font, light and dark, with axe, and fails on sideways scroll, a box past the window,
  cut text, a control under 44 px or a fitted root that cuts a part. From Bingo Royale's fit probe and
  the size loop pasted into its specs. Proved on the kit's own screens in `showcase/testing.spec.ts`.
- **`@playwright/test`** is an optional peer, for the entry's types.

## [0.22.0] - 2026-11-26

The fixes from Seasonal Cases' measurements of its kit adoption (DECISIONS K65): Cases' own CSS
patches move into the kit, each proved by a measurement in `showcase/cases.spec.ts`.

### Changed

- **The folded header's brand keeps its longest word** (`css/header.css`): `min-width:
min-content` instead of 0, the basis still 0. At 360 px and 200 % font its two-line name no longer
  runs under the Menu button; the Menu and the toggle take a row of their own below it when they do
  not share one. Where they fit one row nothing moves.
- **The back link's words may wrap on a phone** (`css/shell.css`): at 200 % font they were 288 px
  wide on one line and pushed the header, the folded menu and the account chip past a 360 px window.
- **The game bar's facts wrap instead of ending in "…" on a phone** (`css/bar.css`), never narrower
  than their widest word, and the bar wraps its items, so its buttons keep one row. **The bar has
  inline padding of its own now** from the gutter tokens: the page's gutter on a desktop, 0.5rem on a
  phone, 0.25rem at 400 px and under. **Every game's bar changes look when it adopts this**: a fact
  that was cut off now shows whole, on a second line, and a game that added its own bar padding
  deletes it.
- **`StartCard`'s `opensIn` is optional** (`src/react/StartCard.tsx`): without it the card has no
  countdown; with it, as before.

### Checked, unchanged

- The header unfolds where Cases' items fit: its bar folds at 1280 and 1536 px because opened it
  needs two rows, and stays unfolded from about 1700 px. Nothing was fixed; the measurement is in the
  showcase. Cases' brand rule changes no box at 1280, 1536 or 1920 px.
- The folded account chip with a 24-character name, a rank and three steps fits the menu panel and
  the window from 320 to 390 px at 100 % and 200 % font.

### Migration, per game

- **Seasonal Cases:** delete the four patches (`shell.css` 195 and 204, `moments.css` 27-56,
  `screens.css` 41) and leave `opensIn` out of its start card.
- **Mini Games, Bingo Royale:** nothing is required; the bar's wrapped facts and its own padding show
  on adoption (see [docs/ADOPTION.md](docs/ADOPTION.md)).

## [0.21.0] - 2026-11-26

The shared server parts of the three games, as opt-in parts of the kit (DECISIONS K60 to K64, from
[docs/concepts/shared-server-parts.md](docs/concepts/shared-server-parts.md)). Nothing existing
changes: a game that changes nothing sees today's behaviour, and it adopts each part on the owner's
word, as [ADOPTION.md](docs/ADOPTION.md) says. A new entry in the package: `ops/`.

### Added

- **`HEALTH_PATHS` and `readiness`** in `@seasonal/kit/server` (DECISIONS K64): the route names
  `/healthz` and `/readyz` and the readiness answer (200 ready, or 503 unavailable when the probe
  fails or is later than 1.5 s, the error beside the body and never in it), from Bingo's and Mini
  Games' `routes/health.ts`. No game changes until it adopts.
- **`sessionCookie`, `sessionCookieOptions`, `writeCheck`, `securityHeaderSet`, `renderPolicy` and
  `securityHeadersHook`** in `@seasonal/kit/server` (DECISIONS K63, K60): the session cookie's name
  and attributes with a `Max-Age` equal to the session's absolute length (Bingo's); the CSRF check for
  state-changing requests (`Sec-Fetch-Site`, `Origin` against the request's host, the forwarded host
  believed only from the trusted proxy's TCP peer, a write naming neither refused; from Cases'
  `sameSiteWrites`); and the security headers as data (Bingo's strict policy with Mini Games'
  ancestors and admin rules, no HSTS) with a Fastify hook. No game changes until it adopts.
- **`guardedFetch` and `isPublicAddress`** in `@seasonal/kit/server` (DECISIONS K62): a fetch with
  the shape `seasonFeedReader` takes, that connects only to public addresses (checked inside the
  socket's lookup, so DNS rebinding cannot pass), https only, no redirects, a timeout over the whole
  exchange and a body limit, `allowedHosts` and `allowLocal` (development) as options. Taken from
  Mini Games' `safeFetch.ts` and `safePost.ts`; adds the hex form of an IPv4-mapped IPv6 address and
  the reserved, benchmarking, documentation, 6to4 and NAT64 ranges. Property tests over addresses.
- **`ops/backup.sh`, `ops/pull-backups.sh`, `ops/pull-backups.ps1`** (DECISIONS K61, shipped in the
  package, [docs/OPERATIONS.md](docs/OPERATIONS.md)): encrypted backups of a game's PostgreSQL, its
  uploads volumes and its secret files (age, to the operator's public key; 14 newest and 8 weekly
  kept), a restore that refuses another environment's backup (by name and by manifest) and runs in one
  transaction, a restore drill in a throw-away PostgreSQL container that compares each table with the
  dump, and the systemd units for the nightly timer. Taken from Bingo Royale's `ops/lib/backup.sh`
  (the rehearsed one) and Mini Games' drill; settings are `SK_BACKUP_*` variables. No secret, key or
  dump is printed. Tested on a real PostgreSQL container in CI (job `ops`, not a required check).

### Migration, per game

- **All three games:** nothing is required. Each part is listed per game in
  [docs/ADOPTION.md](docs/ADOPTION.md) under "Since v0.21.0": what it replaces and how.
- **Seasonal Cases:** has no backup today; it takes `ops/backup.sh` first.
- **Mini Games:** its cookie outlives a website session by 23 days; `sessionCookieOptions` fixes it on
  adoption (recorded in K63).

## [0.20.0] - 2026-11-26

The owner's answers on four proposals of the night audit of 2026-11-25 (DECISIONS K58, K59). Every
change is opt-in or invisible: a game that changes nothing sees today's behaviour.

### Added

- **`BarAction.controls`**: the id of the panel a game bar button opens, written as the button's
  `aria-controls` (audit A-02). Left out, the button has none, as before.
- **`"sideEffects": ["**/*.css"]`** in `package.json` (A-29): a bundler may drop unused kit
  JavaScript and always keeps a stylesheet a game imports. The delivery proof bundles a consumer
  and shows its CSS is in the output.

### Changed

- **The call frame's `referrerPolicy` is `strict-origin`** (A-17), as the chat frame's: the site
  learns the origin, not the path of the game's page.
- **`fonts/README.md` records the copyright holder** read from the font files' own name table (A-01):
  Fontastica, 2021.

### Migration, per game

- **Mini Games, Seasonal Cases:** optional: pass `controls` on a bar action for `aria-controls`.
- **Bingo Royale, Seasonal Party:** nothing.

## [0.19.1] - 2026-11-25

The night's clean-up (DECISIONS K57): nothing in the public API changed (the shipped `dist/` is
byte for byte the one of v0.19.0), and no game has to do anything.

### Changed

- **Night audit** (2026-11-25; docs/AUDIT-2026-11-25.md; nothing a game
  sees changes in its API): `css/frames.css` writes the three result cards' chrome once;
  `css/motion.css`'s glow takes `--sk-color-autumn` instead of the same colour as a literal; in the
  folded header menu a long account chip now wraps inside the panel instead of running up to 130 px
  past a 320 to 375 px phone (it did so before the steps too); README names ten exported values it
  left out; the CI jobs have time limits. New tests: property tests of every parser of outside
  input (fast-check 4.11.0, a new exact devDependency), tests for the edges that mutation testing
  found unguarded (the mutation score of 16 security-critical modules rose from 88.5 % to 94.7 %),
  a leak test for every React part, a literal-colour test for the kit's CSS, a test of the workflow
  rules, and browser specs for the keyboard, focus, reduced motion and the longest account chip.
  `docs/concepts/shared-server-parts.md` compares what the three games each built.
- **Working rules** (CLAUDE.md, docs only): a "Working cheaply" section (owner decision of
  2026-11-23: the saving rules apply to every Seasonal project), the test-file limit of 400
  lines, and the `data-sk-` prefix next to the class rule. BACKLOG 2 and 9 close the parts a
  game's `master` uses (Bingo's `WebsiteChatFrame`). `logs/` is git-ignored.
- **The handbook is current** (docs only, DECISIONS K51, K52): `docs/HANDBOOK.md` follows
  v0.12.0 to v0.17.0, has the sections "How a Seasonal game looks" and "Before production", the
  working-cheaply rules, HSTS and `FailureBrake` in Security, privacy from the first commit,
  "The first day", the load target, a glossary, and each rule names its check. Decisions K53
  (English to players) and K54 (AGPL-3.0-or-later) are recorded.
  RELEASING step 1 now updates it with every release.
- **The website keeps its own sign-in brake** (docs only, DECISIONS K49): it does not move to
  `FailureBrake`. BACKLOG 19 is closed as decided.

## [0.19.0] - 2026-11-24

One addition (DECISIONS K56), opt-in: a header whose account has no `steps` is as before.

### Added

- **A member's step badges in `AppHeader`** (Seasonal Cases, decided 2026-11-24): `HeaderAccount`
  has an optional `steps`, in the kit's `Step` shape (`ladder`, `name`, `icon`) that the server's
  `identityFrom` already gives. The account chip draws each as a small icon (1.25rem, 20 px at the
  default size, growing with the font) after the name, named by the step, at most three, and the
  folded menu shows them beside the name too. An icon is drawn only if its address is exactly the
  website's file, "/media/step-icons/<32 hex>.webp"; any other address, and a step with no icon,
  is dropped. `css/header.css` has `.sk-header-steps`, `.sk-header-step` and `--sk-step-icon`. The
  showcase has a header with three steps, measured at 1280, 1536, 1920 and 390 px in light and
  dark (`showcase/steps.spec.ts`).

### Changed

- **The `Step` type, `MAX_STEPS` and the icon check moved** from `src/server/steps.ts` to
  `src/stepShape.ts`, which holds no server code, so the header imports them without pulling
  server code into a browser bundle. `@seasonal/kit/server` still exports `Ladder`, `Step` and
  `StepsMode` unchanged; `stepsFrom` applies the same check as before (`isStepIcon`).

### Migration, per game

- **Seasonal Cases:** pass the member's steps as `account.steps` to `AppHeader`, and drop any
  stand-in for the badges.
- **Bingo Royale, Mini Games, Seasonal Party:** nothing to do; the field is available and
  optional.

## [0.18.0] - 2026-11-24

One addition (DECISIONS K55), opt-in: a game that changes nothing sees today's behaviour.

### Added

- **`ResultFrame` `fit`** (Mini Games T423): an optional prop of the existing `FitOptions` type,
  passed to `useFitScale` as it is, as `StartCard`'s since v0.16.0. `fit={{ afterFonts: true }}`
  fits the frame again once web fonts have loaded; it matters where the frame is `fitted`, since
  an unfitted frame is not watched. Without the prop the frame behaves exactly as before.

### Migration

- **Mini Games:** pass `fit={{ afterFonts: true }}` to `ResultFrame` and delete `useFontLoads`
  from the result frame's signature at the next kit adoption.
- **Bingo Royale, Seasonal Cases:** nothing.

## [0.17.0] - 2026-11-24

A bug fix (DECISIONS K50). No game has to change anything.

### Fixed

- **The open phone chat sheet is never taller than the space visibly left above the bar.** Found on
  a real phone (Chrome on Android, large system font, Mini Games on v0.15.0): with the sheet open,
  the keyboard pushed the sheet's head (title, Close) and its messages off the top of the screen,
  and only the input stayed visible. `css/dock.css` gave the sheet `min(60dvh, 30rem)`; `dvh` does
  not shrink for the on-screen keyboard there and `30rem` grows with the font, while
  `DockedScreen` publishes `--sk-visible-height` from `visualViewport` and the bar moves up with
  the keyboard. The sheet now also has a `max-height`: `--sk-visible-height` minus the dock's own
  height (a call strip above the bar counts), its margin, the gap above it and the sheet's own
  padding and border. The head with Close does not shrink; the messages shrink and scroll inside.
  Where the space is enough the sheet is as before (60 % of the window, at most 30rem). Without
  `DockedScreen` there is no `--sk-visible-height`, the fallback is `100dvh`, and the old height
  decides. Three custom properties name the dock's margin (`--sk-dock-margin`), the sheet's gap
  (`--sk-sheet-gap`) and its border (`--sk-sheet-border`), so the cap reuses the values the layout
  uses. `showcase/sheet.spec.ts` measures it at 375 × 667 and 390 × 844 with a 200 % root font; a
  real keyboard is not emulated.

### Migration, per game that docks the chat

- **Mini Games, Bingo Royale, Seasonal Cases (and Seasonal Party when it adopts the dock):**
  nothing to change; take the version. The game's root must follow the visible height
  (`height: var(--sk-visible-height, 100dvh)`, as ADOPTION.md says), because the cap counts from
  its bottom. Whether to add `interactive-widget=resizes-content` to the viewport meta is answered
  in [docs/concepts/dock-bar.md](docs/concepts/dock-bar.md): not needed.

## [0.16.0] - 2026-11-24

One addition (DECISIONS K48), opt-in: a game that changes nothing sees today's behaviour.

### Added

- **`StartCard` `fit`** (Mini Games T404 and T423): an optional prop of the existing `FitOptions`
  type, passed to `useFitScale` as it is. `fit={{ afterFonts: true }}` fits the card again once
  web fonts have loaded. Without the prop the card behaves exactly as before.

### Migration

- **Mini Games:** pass `fit={{ afterFonts: true }}` to `StartCard` and delete the start card's own
  font-load counting at the next kit adoption.
- **Bingo Royale, Seasonal Cases:** nothing.

## [0.15.0] - 2026-11-24

Three additions from the games' requests (DECISIONS K46, K47). Every one is opt-in: a game that
changes nothing sees today's behaviour.

### Added

- **`FailureBrake`** in `@seasonal/kit/server` (K46, Seasonal Cases BACKLOG 49): `braked(key)`
  looks without counting, so a route refuses before the password check; `failed(key)` counts one
  wrong password; a success is not counted. A key holds at most `limit` failure times inside a
  sliding `windowMs`, and the brake lifts as the oldest ages out. It takes the rate limiter's rule
  (a whole limit ≥ 1 over a whole window, read once into a copy) and conventions: short,
  normalised keys the game passes (an account id, an IPv6 /64; never a raw login), a map of at
  most 100 000 keys with idle keys forgotten every 1000 failures and a throttled scan when full,
  a new key refused (`braked` is true) while every held key is active, a clock passed in. The
  rules and the keys stay in each game.

- **`ResultFrame` without a reveal** (BACKLOG 17, K42): a null or missing `reveal` renders no
  reveal box, and the frame sets `data-sk-reveal="none"`, on which `css/frames.css` lays the
  first part out in one column at every width (the proof still beside the headline on a desktop).
  The `reveal` prop is now optional. A game that passes a reveal sees exactly today's layout.
- **`ResultFrame` `middle`** (BACKLOG 12, Mini Games T417): an optional card of its own between the
  first part and `more` (`sk-result-middle`, styled as the "more" card), fixed in the fitting like
  the first part. Without it the frame is as before.
- **The showcase** has two more result states (no reveal, with a middle card), and
  `layout.spec.ts` measures them at 1280, 1920 and 390 px.

### Changed

- **Decisions, no code:** no merged single-card result option (K47, BACKLOG 20): Bingo drops its
  own `results.css` overrides at its next adoption. The dock bar's padding and field are measured
  and left as they are (BACKLOG 13, concepts/dock-bar.md); Mini Games measures again in the real
  game and reports back.
- **BACKLOG:** item 9 is back in part one (the v0.13.0 edit had removed it by mistake).

### Migration, per game

- **Seasonal Mini Games:** pass its `Guesses` card (the "Closest to winning" card or its history
  panel) as `middle`, and keep marking it as it does today; nothing else changes.
- **Seasonal Bingo Royale:** at its next kit adoption load `frames.css` for the result, leave
  `reveal` out, and drop the `display: contents` and `display: none` overrides of `results.css`
  (K47).
- **Seasonal Cases:** nothing for the result (it has a reveal and no middle part).
- **Seasonal Cases (sign-in):** replace the `FailureBrake` class of `apps/server/src/auth/failureBrake.ts`
  with `import { FailureBrake } from '@seasonal/kit/server'`; keep `SignInBrake` (its three keys and
  limits). Difference: with a full map the kit refuses a new key and keeps every held key's count;
  Cases' copy evicted the oldest key.
- **Bingo Royale:** at its next kit adoption, move its login limits onto `FailureBrake`: ask
  `braked(key)` before the password check, call `failed(key)` on a wrong one.
- **Mini Games, Seasonal Party:** use it for the failed sign-ins of their own login when they adopt
  the server entry; nothing changes until they do.

## [0.14.0] - 2026-11-24

**A breaking change for every game** (DECISIONS K45, BACKLOG 11): the 49 shared custom properties
take the `--sk-` prefix. Released after the owner's review.

### Changed

- **Every custom property of `css/tokens.css` is `--sk-` prefixed**, and every use in the kit's
  CSS (`bar`, `dock`, `fonts`, `frames`, `header`, `shell`) follows. `--sk-floor-text` and the
  other `--sk-` properties are as they were. `--fit` (the screen's scale, set on a game's own
  element by `src/fit.ts`) keeps its name.
- **tests/prefix.test.ts checks custom properties too**: every one a stylesheet declares or reads
  is `--sk-…`, except `--fit`.
- **The season check** reads the kit's `--sk-color-spring` … `--sk-color-on-season` against the
  website's `--color-spring` … `--color-on-season` (the website's names do not change).

### Migration, per game

The names are the same for every game; this table is each game's list. A game's own tokens
(arena colours, marks, its own `--gutter` where it differs) are not the kit's and keep their
names unless the game wants the kit's value: `--gutter: var(--sk-gutter)`.

| Old name                  | New name                     |
| ------------------------- | ---------------------------- |
| `--color-warning-surface` | `--sk-color-warning-surface` |
| `--color-border-strong`   | `--sk-color-border-strong`   |
| `--font-weight-heading`   | `--sk-font-weight-heading`   |
| `--sidebar-background`    | `--sk-sidebar-background`    |
| `--font-weight-strong`    | `--sk-font-weight-strong`    |
| `--color-background`      | `--sk-color-background`      |
| `--color-text-muted`      | `--sk-color-text-muted`      |
| `--font-weight-body`      | `--sk-font-weight-body`      |
| `--color-on-season`       | `--sk-color-on-season`       |
| `--page-background`       | `--sk-page-background`       |
| `--color-surface-2`       | `--sk-color-surface-2`       |
| `--color-active-bg`       | `--sk-color-active-bg`       |
| `--font-size-small`       | `--sk-font-size-small`       |
| `--font-size-title`       | `--sk-font-size-title`       |
| `--color-on-solid`        | `--sk-color-on-solid`        |
| `--font-size-body`        | `--sk-font-size-body`        |
| `--font-size-lead`        | `--sk-font-size-lead`        |
| `--color-on-live`         | `--sk-color-on-live`         |
| `--color-surface`         | `--sk-color-surface`         |
| `--color-success`         | `--sk-color-success`         |
| `--shadow-raised`         | `--sk-shadow-raised`         |
| `--content-width`         | `--sk-content-width`         |
| `--duration-fast`         | `--sk-duration-fast`         |
| `--duration-base`         | `--sk-duration-base`         |
| `--duration-slow`         | `--sk-duration-slow`         |
| `--color-spring`          | `--sk-color-spring`          |
| `--color-summer`          | `--sk-color-summer`          |
| `--color-autumn`          | `--sk-color-autumn`          |
| `--color-winter`          | `--sk-color-winter`          |
| `--color-border`          | `--sk-color-border`          |
| `--color-danger`          | `--sk-color-danger`          |
| `--color-accent`          | `--sk-color-accent`          |
| `--color-glass`           | `--sk-color-glass`           |
| `--color-solid`           | `--sk-color-solid`           |
| `--color-scrim`           | `--sk-color-scrim`           |
| `--font-family`           | `--sk-font-family`           |
| `--radius-card`           | `--sk-radius-card`           |
| `--radius-pill`           | `--sk-radius-pill`           |
| `--color-live`            | `--sk-color-live`            |
| `--color-card`            | `--sk-color-card`            |
| `--color-text`            | `--sk-color-text`            |
| `--hit-target`            | `--sk-hit-target`            |
| `--ease-out`              | `--sk-ease-out`              |
| `--space-1`               | `--sk-space-1`               |
| `--space-2`               | `--sk-space-2`               |
| `--space-3`               | `--sk-space-3`               |
| `--space-4`               | `--sk-space-4`               |
| `--radius`                | `--sk-radius`                |
| `--gutter`                | `--sk-gutter`                |

- **Seasonal Mini Games:** replace each old name in its CSS and TSX (`var(--color-text)` becomes
  `var(--sk-color-text)`); its own tokens (`--font-size-ball`, arena, marks) stay.
- **Seasonal Bingo Royale:** the same replacement in `header.css`, `results.css` and its other
  files that read the kit's names; its own `--gutter` and `--panel-padding` stay as its own, and
  may read `var(--sk-gutter)`.
- **Seasonal Party (Seasonal Spirits):** the same replacement in the frame's CSS that reads the
  kit's tokens.
- **Seasonal Cases:** the same replacement in `packages/ui` and `apps/web`; its `pending/` CSS
  too.
- **Every game:** search the game for each old name as `var(--old` and as `--old:`; a game that
  defines a token of the same name for itself no longer collides with the kit's.

## [0.13.0] - 2026-11-24

Additions for Bingo Royale's and Seasonal Cases' requests (DECISIONS K40, K41 and the Cases
items 41, 43 and the call view, BACKLOG 8). Every one is opt-in, or a default no game sees where
it loads `fit.css`.

### Added

- **`AppHeader` `foldBelow`** (K40): `foldBelow={960}` folds the header into its Menu button
  under that window width in px, whatever the items measure; from it up the measured fold
  decides as before. Without it nothing changes.
- **A default for `--sk-floor-text`** (K41): `css/tokens.css` has `:where(:root) {
--sk-floor-text: 14px }`, the strictest text floor of all games, so the header, the bar and
  the dock have a floor for a game that loads no `fit.css`. It has zero specificity, so where
  `fit.css` is loaded its values win in any import order. It is not one of the 49 shared tokens.

- **A press action in `GameBar`** (`presses`, Cases 41): `presses={[{ id, icon: 'applaud', label,
onPress, tip? }]}` adds a button that only sends a press, after the toggles and before the
  panel buttons. It has the bar's button and icon parts, no `aria-expanded` and no
  `aria-pressed`. `applaud` (two clapping hands) is its first icon (`BarPressIconName`).
- **Opening the docked chat from the game** (`useOpenDockChat()`, Cases 43): inside a
  `DockedScreen`, it returns a stable function that opens the dock's chat: the sheet on a phone
  (which takes the focus), the focus into the strip on a desktop. It does nothing outside a
  docked screen or in one `withoutChat`. `useDisclosure` gains `show` (open and stay open).

- **The call view in the slot** (BACKLOG 8, K44): with a call id, `ChatDock` (so `DockedScreen`)
  frames the website's call view in its slot: `callEmbedUrl(callId, theme, path?)` builds
  `/embed/call/<id>?theme=`, and `CallFrame` frames it with `allow="autoplay; fullscreen"` and
  nothing more, sandboxed as the chat's frame (plus popups that leave the sandbox, for "Open
  the call page"). The slot follows the view: a `resize` to its other form moves the slot to
  that form (a phone starts in the 48 px strip), `ended` hides it and the game goes on.
  `ChatDock` takes `callPath` for a game's own embed path. No call id, nothing framed, as before.
  The kit's `connectCall` was checked against the website's own sender (`EmbedCallPage.jsx`,
  `callView.js`, `joinRoutes.js` at seasonal-entertainment `e11b3eb`): sources, six messages,
  their fields and the error codes all agree, so the message layer is unchanged.

### Migration, per game

- **Every game that passes a call id to `ChatDock` or `DockedScreen`:** the slot now holds the
  view, where it was empty. A game that passes `callId={null}` sees no change. Add the stylesheet
  `call.css` (the frame's `sk-call-frame` fills the slot).
- **Seasonal Cases:** delete `packages/ui/src/pending/BarPress.tsx` and `useChatHandOver.ts`; use
  `GameBar`'s `presses` for "Applaud" and `useOpenDockChat()` for the Chat button.
- **Bingo Royale:** pass `foldBelow={960}` to `AppHeader` and drop the `max-width: 959px` fold
  rules of `header.css`; the text floor now comes from `tokens.css`, so its own small-type
  overrides may stay or go.
- **Mini Games, Seasonal Party, Seasonal Cases:** nothing to do (they load `fit.css`, whose
  floors win).

## [0.12.0] - 2026-11-23

Five additive answers to Seasonal Mini Games' adoption requests (its O143, T414, O144/T415,
T416). Every change is opt-in: a game that changes nothing sees exactly today's behaviour.

### Added

- **A `prefs` icon for `GameBar`** (`BarIconName`): three vertical sliders on the same 24 × 24
  grid and stroke as chat, players and host, for Mini Games' Pre-picks button (O117).
- **A back link in `GameBar`** (`back`, K39): `back={{ websiteMode }}` puts the shell's
  `BackLink` (reused, not a second link) at the start of the row. A desktop shows arrow and
  words; a phone shows the arrow alone in a 44 px target, the words as its accessible name
  (`sk-back-words`, visually hidden), so it fits beside the season pill. Without the prop, and in
  standalone mode, the bar is unchanged. `BackLink`'s words are now their own `<span>`; its look
  and text are the same.

- **A refit after web fonts** (`afterFonts`): `watchFit(root, game, self, { afterFonts: true })`
  and `useFitScale(game, signature, self, { afterFonts: true })` fit again on `document.fonts`
  `loadingdone` and once `fonts.ready` settles, in the next frame, as for a new size. Text set
  in a late font changes height without the box changing size (Mini Games T404, a WebKit wrap
  32 px over the card). Off by default; where there is no font set nothing is listened to.
  `FitOptions` is exported from `@seasonal/kit`.

- **`DockedScreen` without a chat** (`withoutChat`): the screen renders its content and no dock
  at all (no strip, no sheet, no call slot), and on a phone still publishes
  `--sk-visible-height` so the game's root follows the on-screen keyboard as it does today
  (Mini Games T416). `withoutChat` unset or `false` is the docked layout as before; the props
  are now a union, so `chat`, `bar` and `callId` stay required unless `withoutChat` is `true`.
- **The dock's visibility signal** (`useDockSight`, with the type `DockSightValue`, from
  `@seasonal/kit/react`): a game's own frame inside the dock reads `visible` (always on a
  desktop, while the sheet is open on a phone) and passes its unread count to `arrivals`, as the
  website's chat frame does. It is `null` outside a dock. `useDockArrivals` and
  `WebsiteChatFrame` now read it too (reused, nothing changes for them).

### Changed

- **Stale lines about the call view** (`callView.ts`, `ChatDock.tsx`, the README): the site
  serves `/embed/call/<id>` now (website e11b3eb); the kit still frames nothing until its link
  is checked against the site's real messages (BACKLOG 8).
- **The showcase** (`showcase/`) has Mini Games' bar as one more state (the back link first, a
  `prefs` button), and `layout.spec.ts` measures it at 1280, 390 and 320 px; its back-link gap
  test reads the words' own `<span>`. Nothing a game uses.
- **The showcase's build** (`showcase/vite.config.ts`): its two pages are the input map of
  `build.rolldownOptions` instead of the deprecated `rollupOptions`, which Vite 8.3.8's types
  flag for lint (Renovate #25). Only the showcase changes; nothing a game uses.

- **Docs only:** Bingo's four kit wishes of 2026-11-23 are recorded (DECISIONS K40–K43,
  BACKLOG 15–18), and docs/ADOPTION.md names each v0.12.0 answer by Mini Games' own record.

### Migration, per game

- **Every game:** nothing to do. Each addition is a prop or an option a game must name.

## [0.11.1] - 2026-11-23

The peers become ranges and Renovate leaves Node and the peers alone (DECISIONS K37, K38).
Nothing changes for players; the owner approved merging and releasing it once green.

### Changed

- **The peer dependencies are caret ranges** (K37): `react` `^19.3.1` and `vite` `^8.3.4`, still
  optional, instead of the exact `19.3.1` and `8.3.4`. Up to v0.11.0 npm refused to install the
  kit next to any other version (`ERESOLVE` with Vite 8.3.5, 2026-11-23). The kit still builds
  and tests with its own exact devDependencies, which tests/renovate.test.ts holds inside the
  ranges. The rule is in docs/DELIVERY.md, "The peer ranges".
- **Renovate** (`renovate.json`, K38): `node` is off for the npm and nvm managers, so
  `engines.node` stays `>=22` and `.nvmrc` stays `22`. A peer is never bumped on a minor, patch
  or pin, and a new major widens its range. The rules are in docs/RELEASING.md, "What Renovate
  leaves alone"; tests/renovate.test.ts fails if one is removed or `engines` and `.nvmrc`
  disagree.
- **The delivery proof** runs twice from this version on, once with pnpm and once with npm, the
  npm one on a later peer patch than the kit's own (docs/RELEASING.md step 7).

### Migration, per game

- **Mini Games, Bingo Royale, Seasonal Party, Seasonal Cases:** nothing to do. A game that pins
  React 19.3.1 and Vite 8.3.4 or later on the same major installs as before; the pin moves to
  `#v0.11.1` with the owner's word.

## [0.11.0] - 2026-11-23

The games' requests (DECISIONS K32), the season feed (K34), 24 px pointer targets (K33) and the
handbook (K35). Nothing changes for players until a game moves to it with the owner's word;
released unattended with the owner's approval (K36).

### Added

- **docs/HANDBOOK.md** (DECISIONS K35): how we build a Seasonal game, one place for every new
  game. It covers how we work, the repository and the kit pin, security, hygiene, tests, docs,
  the kit parts every game uses, and embedding in the website. That last part links the
  website's ADDING-A-GAME.md, GAME-INTEGRATION.md and OPEN-ROUNDS.md instead of copying them.
  Every rule names where it is enforced. The README links it.
- **The open-rounds publisher** (`/server`): `openRoundsPage(rounds, { origin, now?, onDrop? })`
  builds version 1 of the website's open-rounds page from a game's own rounds, with the
  website's checks applied here (docs/OPEN-ROUNDS.md, `openRoundsContract.js` at d4230af):
  - id 1–64, never cut;
  - title 1–80 and kind 0–40, cut to fit, never through an emoji;
  - UTC times (a `Date` written as one) or null;
  - whole counts;
  - an https `joinUrl` on the game's origin;
  - no closed sign-up;
  - at most 20, counted after the check;
  - no unknown field.

  `onDrop` hears each round left out and why, with its id only. `OPEN_ROUNDS_CACHE_CONTROL` is
  the answer's header. It replaces the three games' own builders: Bingo, Mini Games and Cases.

- **Seasonal Cases' requests** (BACKLOG 20, 23, 24, 36 there):
  - `useDockReserve()` (20): the height a screen without a chat keeps free at the bottom for
    the dock. It is the strip's 190 px on a desktop and 150 px in a window under 760 px high
    (`CALL_SLOT`), nothing on a phone (`useDockView`), and it follows the window;
  - `ChatDock`/`DockedScreen` `onUnread` (24): hears each new unread count, so the game's bar
    can show it on its chat button (`badge`);
  - `GameBar` `toggles` (36, `BarToggle`): a setting switched in place, e.g. the sound, before
    the panel buttons. Its words stay the same; `aria-pressed` and the icon (a speaker, crossed
    out when off) show whether it is on;
  - `OriginChatFrame({ origin, room })` (23): the website's chat from the website's dev server
    on this PC, for local development. It shares the checked link and sandbox of
    `WebsiteChatFrame`. Any origin that is not a loopback host (localhost, 127.0.0.1, [::1])
    renders nothing, so no production origin is ever framed this way.
- **`ResultFrame` as a panel inside a screen** (`panel={{ level }}`, Bingo R4): the headline is a
  heading of the game's level (2–6) instead of the page's `h1`, and `data-sk-variant="panel"` gives
  it no one-screen first part. Names break only at their own break points (`overflow-wrap:
normal`) instead of anywhere. A frame without `panel` is the page it was
  (`data-sk-variant="page"`).
- **The season feed reader** (`/server`, DECISIONS K34). `seasonFeedReader({ origin, fetch,
timeoutMs?, staleAfterMs? })` reads the website's `GET /api/public/season` server to server.
  Its `refresh()` never throws and keeps the last good answer when a read fails. `state()` gives
  that answer, when it came, `stale` (none yet, or older than 10 min by default) and `lastError`.
  `parseSeasonFeed` checks version 1 strictly (`v: 1`, `inSeason` with season, token and since,
  `halvingDays`) and keeps only the fields it knows. The kit has no guarded fetch, so the game
  passes its own. The reader adds https only, no redirect followed, a 5 s timeout, 64 KiB at
  most, and JSON.
- **Fit floors for Seasonal Party and Seasonal Cases** (K14): `FitGame` gains `seasonal-party`
  and `cases`, with `[data-sk-game=…]` rules in `fit.css`, each with exactly what the game has
  today: 14 px text, 24 px display values, 22 px rows, 44 px targets, a 14 px badge and the
  scale floor 0.6. tests/fit-floors.test.ts holds them.
- **`MIN_POINTER_TARGET` (24) and `--sk-min-target: 24px`:** WCAG 2.5.8's least pointer target,
  for every target in every game (DECISIONS K33). The 40/44 px phone floors stay. The
  showcase's axe run keeps `target-size` on, and a probe test proves it reports two 10 px
  buttons side by side. Nothing in the kit was below it.

### Changed

- **docs/ADOPTION.md, checked against the games of 2026-11-23:**
  - Mini Games master `21434d8`: the Pre-picks button, per-account settings, open rounds, the
    refit after fonts, comment-free production files, its audit;
  - Bingo's adoption branch `5c613c0`, on v0.10.1 with R1–R4 kept until now;
  - Seasonal Cases `cc75504`, on v0.8.0, its six stand-ins and what replaces them;
  - Seasonal Party `e907de9`, with its new floors.

  Two Mini Games needs the kit does not cover yet are listed for the owner.

- **`RateLimiter` takes a rule or a function that gives it** (`RateRuleSource`, Bingo R3). A
  function is read on every `take`, so a limit a game's admin changes at runtime applies at once.
  A lowered limit caps the buckets now, a raised one refills them toward it, and a new window
  counts for the refill and for forgetting idle keys. A broken rule given later, or a read that
  throws, keeps the last valid rule: the limit never lifts and `take` never throws. A broken
  first rule still fails at construction. A fixed rule works as before.
- **The app header folds whenever its items do not fit on one row** (Bingo R1: "the top bar
  never takes two rows"). Before the paint, `useHeaderFold` (new, inside `MenuFold`) checks
  whether an item starts below another's bottom; if so the header folds into its Menu and says
  so in `data-sk-folded`. It tries one row again on a new close key and in a window grown past
  the width it folded at, and it checks again when the header changes size. There is no fixed
  width any more: before, it folded below 960 px only. Now a website admin's long bar in website
  mode folds at 1280 px, and a short bar stays in one row on a wide tablet. Folding again closes
  nothing. Unfolding closes an open menu, since its items are back in the bar. A render never
  reads the window: the first render is unfolded, and the layout effect decides before the
  paint.

### Fixed

- **The back link's space.** "←" and "Seasonal Entertainment" no longer touch: in the link's
  flex box the space after the arrow collapsed, so `.sk-back-link` keeps a `gap` of 0.35em
  (Bingo R2, Seasonal Party). showcase/layout.spec.ts measures it in the browser.
- **The game bar on narrow phones** (Cases 32). Its facts shrink and end in "…", and its
  buttons wrap to a second row only when they alone do not fit, so a crowded bar no longer runs
  past a 320–375 px screen. The time keeps its width, and every button keeps its 44 px target.
  A phone bar is as high as its buttons; it was capped at 52 px, and is now taller only when the
  buttons wrap. The time has the class `sk-bar-time`. Measured at 320, 360 and 375 px in
  showcase/layout.spec.ts.

### Security

The pass before this version (docs/security-pass.md, 2026-11-23): gitleaks and osv-scanner found
nothing, and a fresh reviewer read the season feed reader and the rate limiter. Each finding is
fixed with a test:

- **The season feed's 64 KiB cap** is counted in bytes as the body streams in. The stream is
  cancelled past the cap; before, a body without a length was read whole first.
- **The reader's own checks:**
  - a refused answer's body is cancelled;
  - a redirected answer is refused;
  - a timer of its own covers the whole read, even when the game's fetch drops the signal;
  - reads that overlap share one request;
  - the options must be whole milliseconds;
  - impossible dates, out-of-order days and more than 64 halving days are no feed.
- **`RateLimiter` keeps a frozen copy of each rule it checked,** never the game's object. A rule
  changed in place can no longer lift the limit. A window must be whole and at least 1 ms;
  before, any finite window over 0 was taken.

### Migration, per game

Players see no change until a game takes these. In a game's code:

- **Every game with `AppHeader`:** the fold is measured, so a short bar may stay in one row on
  a tablet, and a long one folds on a desktop. A game's own CSS for the folded header keys on
  `.sk-header[data-sk-folded='true']` instead of `@media (max-width: 959px)`.
- **Every game with `GameBar`:** on a narrow phone its facts end in "…" and its buttons may
  wrap. A phone bar with wrapped buttons grows past the 52 px it was capped at.
- **Every game with `RateLimiter`:** a rule's window must be whole milliseconds, 1 or more.
  Every game's rules are already whole.
- **Seasonal Bingo Royale:** its kept parts can go:
  - its header (`useBarFold`, `MenuFold`, `menu.css`) for `AppHeader` (R1);
  - its `.shell-back` for `BackLink` (R2);
  - its limiter, passing `liveRule`'s function to the kit's (R3);
  - `FinalPlacement`'s section for `ResultFrame`'s `panel={{ level: 3 }}` (R4);
  - its open-rounds answer for `openRoundsPage`.
- **Seasonal Mini Games:** its open-rounds answer becomes `openRoundsPage`; a season read of its
  own becomes `seasonFeedReader` with its guarded fetch.
- **Seasonal Cases:** its stand-ins go:
  - `fit-cases.css` → `data-sk-game="cases"` and `useFitScale('cases')`;
  - `useDockReserve` → the kit's;
  - `OriginChatFrame` → the kit's;
  - `BarToggle` → `GameBar`'s `toggles`;
  - the lead it hides up to 480 px (`moments.css`) can show again;
  - `onUnread` feeds its chat button's `badge`;
  - its open-rounds answer → `openRoundsPage`.

  It also takes v0.10.x's notes: `data-sk-fit-fixed`, and no `sandboxed` prop.

- **Seasonal Party:** `data-sk-game="seasonal-party"` in place of no game (the same floors).
  The back link keeps its space.

## [0.10.1] - 2026-11-22

The audit's noted items (docs/AUDIT-2026-11-22.md "Noted, not changed"). Nothing a player sees
changes; the data attributes' rename is the one thing a game's code would see, listed below.
Released unattended with the owner's approval (DECISIONS K30).

### Added

- `ChatDock` tells a screen reader when the unread count changes: a visually hidden polite
  live region (role `status`) says "2 unread chat messages", and nothing on the first render or
  once the chat is read.
- `useDisclosure` returns `dismiss`: it closes and leaves the focus where it is, for a press
  outside or a focus already gone elsewhere. Stable across renders like `close` and `toggle`.

### Changed

- The header's menu (`MenuFold`) is built on `useDisclosure` instead of its own state. Its
  behaviour is unchanged: the header's tests run as before, plus one that a press outside leaves
  the focus alone.

- Renovate updates the scanner images' tags and digests in `ci.yml`'s `env:` (a regex
  manager), and `packageManager` carries pnpm's sha512 hash (docs/RELEASING.md). Nothing a game
  installs changes.
- **Every data attribute the kit sets or reads is `data-sk-` prefixed**, like its classes and
  keyframes (DECISIONS K7, K31). tests/prefix.test.ts now checks attributes too, in the CSS, the
  source and the early script. Two attributes stay as they are: `data-testid`, the testing
  library's convention, and `data-theme`, the website's. Every rename is listed below.
- `fit.ts`'s tolerances are named constants with the reason for each: 0.5 px still fits, 1 px
  of scroll in a clipping box is rounding, and the guess margin, rounding step and 1 % stop.
  The values are unchanged.
- The server entry decodes its name and steps headers with one shared strict UTF-8 decoder
  (`src/server/utf8.ts`) instead of making one per steps header.

### Migration, per game

Players see no change. In a game's code, before → after:

| Before                                    | After                                              | Where                                         |
| ----------------------------------------- | -------------------------------------------------- | --------------------------------------------- |
| `data-fit-fixed` (the game marks a part)  | `data-sk-fit-fixed`                                | a screen fitted with `watchFit`/`useFitScale` |
| `data-fit-scale` (set by the kit)         | `data-sk-fit-scale`, `dataset['skFitScale']`       | a test that reads the scale                   |
| `data-view`                               | `data-sk-view`                                     | `ChatDock`, `DockedScreen`                    |
| `data-bar`, `data-open`                   | `data-sk-bar`, `data-sk-open`                      | `ChatDock` (`data-sk-open` on `MenuFold` too) |
| `data-form`                               | `data-sk-form`                                     | the call slot                                 |
| `data-phase`, `data-current`, `data-done` | `data-sk-phase`, `data-sk-current`, `data-sk-done` | `PhaseStrip`                                  |
| `data-layout`                             | `data-sk-layout`                                   | `ResultFrame`                                 |
| `data-season`                             | `data-sk-season`                                   | `StartCard`                                   |
| `data-theme-now`                          | `data-sk-theme-now`                                | `ThemeToggle`                                 |

A game's own CSS or test that names one of the old attributes changes it the same way. No game
uses the kit yet (docs/ADOPTION.md), so nothing in a game's code breaks today.

- **The dev sign-in menu** (`DevSignIn`, development only) closes on a press outside, like the
  header's fold: both use one hook, `src/react/usePressOutside.ts`, moved out of `MenuFold`.
  Its failure alert names the label the menu showed ("Dev sign-in failed: Sign in as host.")
  instead of the route's id ("Dev sign-in as player-1 failed.").

### Fixed

- `ThemeToggle` (and so `AppHeader`) renders on a server: `useTheme` no longer reads `window`
  or storage while rendering. A render before the theme is known shows the light toggle; in
  the browser a layout effect resolves the theme before the first paint, and `<html
data-theme>` is written only once it is known.

## [0.10.0] - 2026-11-22

Keyboard, focus and touch fixes from the audit of 2026-11-22, B7, and its API cleanup, B4, both
before any game adopts the kit (DECISIONS K29). The API changes break; each is below with its
before and after.

### Added

- One kit focus ring: `--sk-focus-ring` (the text colour) on every control the kit draws, for
  keyboard focus, 2 px outside the control (css/shell.css). Its contrast is checked at 3:1 or
  more on the page, the surfaces, the card and across the header's whole background, in light
  and dark.
- The contrast check covers the header's background (`--sidebar-background`): the text and the
  muted text on every stop and 15 points between each two, since a blend can be darker
  than its ends. A stop the check cannot read fails it instead of being skipped.
- The showcase: four screens of the focus ring (`focus-ring-<viewport>-<theme>.png`, desktop and
  phone, light and dark) and a check that nothing scrolls sideways at 320 px.

### Changed

- **The header's menu** (`AppHeader`, below 960 px) closes when the focus leaves it, and on
  Escape on the Menu button too. When a new page (`closeKey`) closes it while the focus was
  inside, the focus goes to the Menu button instead of the page's start.
- **The header's order:** the theme toggle is now last, after the account, on wide screens as in
  the DOM, so the tab order is the order shown. Below 960 px the row is brand, Menu, toggle.
  `header.css` sets no `order` any more.
- **The phone chat sheet** takes the focus (its Close button) when it opens; Escape and Close
  give it back to the chat bar, as before.
- **Targets:** the game bar's buttons are 44 px on a desktop too (36 px before); the back link is
  a 44 px target.
- **The phase strip** wraps its parts instead of scrolling sideways when they do not fit; its
  text keeps the game's floor.
- **Breaking (`@seasonal/kit/server`):** the request-headers type `Headers` is `RequestHeaders`,
  so it no longer hides the Fetch API's global `Headers` in a game's file.
- **Breaking (`@seasonal/kit/react`):** `BarIconName` names the panel icons only (`chat`,
  `players`, `host`); the full-screen button's `expand` and `shrink` are the bar's own.
- **Breaking:** `GameBar`'s `time` is always given (`null` before the round opens), as every kit
  prop says "none" with `null`; `AppHeader`'s `signIn.signInHref` is `signIn.href`.
- **Breaking (`@seasonal/kit/devtools`):** `devStubPlugin` takes one options object
  (`{ devModule, stub }`, the new type `DevStubOptions`), like `devSignInAccount`'s rules;
  `devMarkersIn` returns a readonly list.
- `BackLinkProps` is exported, like every other component's props. `useDisclosure`'s `toggle`
  and `close` keep their identity across renders, like `usePanels`'.
- Kept as they are: `connectCall` and `CALL_SLOT` (BACKLOG 8 needs them, K29).
- The repository's GitHub settings (DECISIONS K24): merge commits only, the branch deleted
  after a merge, a ruleset that keeps `v*` tags from being moved or deleted, vulnerability alerts
  on, no wiki or Projects, actions pinned to commit SHAs. Read back in docs/RELEASING.md.
- CLAUDE.md: `seasonal-spirits` and `seasonal-cases` are read-only sources too; planning happens
  in the Seasonal Entertainment planning chat (K25); a night's sheet branch may stay on origin
  until its PR merges.
- Decided (K26–K28): the fonts stay as they are; legacy recovery codes keep working with no end
  date; Seasonal Cases takes v0.10.0 (docs/ADOPTION.md, docs/security-pass.md).

### Migration, per game

What a player sees change, before → after, for a game that takes v0.10.0:

- **Every game with `AppHeader`:** the theme toggle moves from between the brand and the
  navigation to the end of the bar (wide screens); on a phone the row is brand, Menu, toggle
  instead of brand, toggle, Menu. A keyboard focus shows the kit's ring. Nothing to change in
  the game's code.
- **Every game with `BackLink`:** the link is a 44 px target (its words the same size), so the
  phone's first row is 44 px high instead of one line of small text.
- **Mini Games (`GameBar`, `buttonClassName="smg-btn"`):** the bar's buttons are 44 px instead of
  36 px on a desktop; the bar itself stays at most 44 px high.
- **Mind Games' `PhaseStrip`:** parts that do not fit side by side wrap to a second row
  instead of running off a narrow screen.
- **A game with its own focus styles** on the kit's classes keeps them: the kit's ring is in
  `:where()`, so a game's own `:focus-visible` rule on those controls wins.

The API breaks, before → after (no game pins the kit yet; each adoption step takes them):

| Where                    | Before (v0.9.x)                                                  | After (v0.10.0)                                                  |
| ------------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------- |
| Server, both games       | `import type { Headers } from '@seasonal/kit/server'`            | `import type { RequestHeaders } from '@seasonal/kit/server'`     |
| `AppHeader`, both games  | `signIn={{ signInHref: '/sign-in', registerHref: '/register' }}` | `signIn={{ href: '/sign-in', registerHref: '/register' }}`       |
| `GameBar`, Mini Games    | `time` left out before the round opens                           | `time={null}` before the round opens                             |
| `GameBar` actions        | `icon: 'expand'` or `'shrink'` was allowed                       | `icon` is `'chat'`, `'players'` or `'host'`                      |
| Server build, both games | `devStubPlugin(/devSignIn\.js$/, stubPath)`                      | `devStubPlugin({ devModule: /devSignIn\.js$/, stub: stubPath })` |
| Bundle test, both games  | `devMarkersIn(dir, markers).sort()`                              | `[...devMarkersIn(dir, markers)].sort()` (the list is readonly)  |

## [0.9.1] - 2026-11-22

The fixes of the audit of 2026-11-22 (docs/AUDIT-2026-11-22.md) that
change nothing a game relies on. Nothing for a game to migrate.

### Security

- **A route, a session-ended header, a chat path or a website login path** with a space, tab or
  newline is no longer a path on this site. The URL parser drops a tab or newline, so
  `/\t/evil.example` led off the site. One check now serves all of them (`src/localPath.ts`).
- **A website name with a control, line-separator or bidi character** gives no identity, so it
  cannot split a log line or show another name. Emoji joined by U+200D still pass.
- **`devMarkersIn`** scans a symlinked file through its target.
- **CI:** no checkout keeps the job's token on disk; CodeQL's write permission is on its job
  only; `dist/` is emptied before the rebuild check.

### Fixed

- **The recovery key** is checked realm-safely: a `Buffer` from a jsdom test or a vm context
  is a byte array too (found by the v0.9.0 delivery proof).
- **`DevSignIn`** is a plain disclosure (the button's `aria-expanded`), not an ARIA menu
  without arrow keys. Its panel's test id is `dev-menu-panel`.
- **The back link's arrow** is hidden from screen readers: the link is named "Seasonal
  Entertainment". It looks the same.

### Added

- The `FitGame` type, which `StartCard`, `ResultFrame` and `useFitScale` take.

### Changed

- Inside the kit, with no change for a game:
  - one `barButtonClass` helper;
  - the recovery-code tests in their own file;
  - new tests for the steps header's size cap, every ladder and a detached frame;
  - review references that name their pass;
  - missing `Source:` lines;
  - a dead regex branch removed.
- Docs:
  - SHOWCASE.md (the headers, 24 screens);
  - DELIVERY.md (the v0.9.0 proof);
  - RELEASING.md (step 7, the delivery proof);
  - SECURITY.md;
  - security-pass.md;
  - ADOPTION.md (pass `req.socket.remoteAddress` as the peer);
  - corrections in NIGHT-2026-11-21.md.
- `.gitignore` takes `.env`, agent worktrees and OS files; lefthook lints staged `.tsx`.

## [0.9.0] - 2026-11-21

The shared app header and the development tools, and the owner's decisions D1–D6 of
2026-11-21 (DECISIONS K17–K22).

### Added

- `AppHeader` (`@seasonal/kit/react`) and `@seasonal/kit/header.css`: Bingo's bar as the shared
  header (K21). It shows the back link first in website mode; the brand with the emblem, the
  game's name and the "Seasonal Entertainment" wordmark; the game's links with the current one
  solid; the theme toggle; and the account: the chip "name (role)" leading to the account page,
  plus Sign out. Signed out it shows "Sign in" and "Register", or one "Sign in" in website
  mode. Below 960 px the links and the account fold into one "Menu": the focus moves in,
  Escape closes it and gives the focus back, and so do a press outside and a new `closeKey`. A
  `navExtra` slot and a `devTools` slot. `header.css` needs `bar.css`.
- `DevSignIn` (`@seasonal/kit/react/dev`): the development sign-in menu with the game's
  identities, for a game to load lazily and only in development.
- `@seasonal/kit/devtools`, the server side of the dev tools as a shared recipe:
  `devSignInAccount` (the request checked against the game's dev accounts and its load-player
  pattern; own keys only), `devStubPlugin` (an esbuild plugin that swaps the dev module for a
  stub in the production bundle) and `devMarkersIn` with `KIT_DEV_MARKERS` (the bundle test's
  scan).
- `recoveryLookups` and `recoveryMatches` (`@seasonal/kit/server`).
- The showcase shows the three headers. On every phone viewport and theme it opens the menu and
  the dev menu, with axe.
- `docs/ADOPTION.md`: per game, which of its files each kit export replaces (paths and lines),
  what stays, the order of steps, the risks and the tests to run, and what needs the owner's
  word. Now also the header and dev tools for every game, Bingo's docked layout with the sweep
  condition (K18), and Seasonal Party's header once it has accounts.

### Changed

- **Breaking:** `WebsiteChatFrame` is always sandboxed (K17); the `sandboxed` prop is gone.
- **Breaking:** `recoveryHash(code, style, key)` is HMAC-SHA-256 with the game's key, at least
  32 bytes (K20). A shorter key throws.
- `identityFrom` decodes the name header as the website encodes it (K22): the header's bytes
  as UTF-8. An ASCII name is unchanged; a name sent as UTF-8 bytes ("Jürgen", an emoji) is
  decoded; bytes that are not UTF-8 give no identity instead of a garbled name.
- `showcase` is a required check of master (K19). CONTRIBUTING lists the six.
- `docs/DELIVERY.md` records the v0.8.0 proof.

### Security

An independent review of the dev tools and the recovery codes ran before the release. It found
no high-severity defect, 5 medium and 7 low findings. Fixed (docs/security-pass.md):

- **The recovery key** must be a byte array of 32 bytes or more that are not one byte repeated;
  `recoveryMatches` checks it before it looks at the stored hash.
- **`devSignInAccount`:** a load name must match the game's pattern as a whole and have at most
  64 characters. A pattern with the g or y flag throws. That error's message is a server
  marker in `KIT_DEV_MARKERS`, so a leaked dev sign-in is found in a server bundle too.
- **`devStubPlugin`** also sees absolute imports and refuses a g or y pattern. An import through
  a package name, a `paths` alias or `#imports` is still not seen (the bundle scan is the
  backstop).
- **`DevSignIn`** shows a failed sign-in as an alert instead of leaving an unhandled rejection.

A second fresh review of the fixed diff found 1 medium and 5 low. Fixed: a test ties the
markers to what `DevSignIn` renders; `devSignInAccount` reads only the body's own `as`; the
stored hash is measured in bytes; the plugin's header says it tests the import as written.

Not changed, and recorded: legacy SHA-256 codes keep verifying (D4) until each is used or
replaced, so those rows stay as weak as before against a leaked or writable table. The
departure from the website's AUTH.md (plain SHA-256 there) is the owner's D4.

### Migration, per game

- **Both games:**
  - drop `sandboxed` from `WebsiteChatFrame`. Bingo's frame gets the sandbox: run its chat
    e2e;
  - create a recovery key (32 random bytes or more) and keep it with the server's secrets.
    Never use the key that encrypts TOTP secrets, so losing that one leaves the codes working;
  - store new codes with `recoveryHash(code, style, key)`, and look up with
    `code_hash = ANY($2)` and `recoveryLookups(code, style, key)`, so old SHA-256 codes still
    work; or compare one stored hash with `recoveryMatches`;
  - the header and dev tools as [docs/ADOPTION.md](docs/ADOPTION.md) lists them.
- **Bingo Royale:** its bar becomes `AppHeader` with `buttonClassName="sbr-btn"`. Its look stays.
- **Mini Games:** its bar becomes `AppHeader`. The "Signed in as" prefix now shows only above
  1440 px, as in Bingo.

## [0.8.0] - 2026-11-21

Server sign-in through the website and two-factor sign-in, for a game's server
(`@seasonal/kit/server`, Node only): the checks and the codes. Accounts, sessions and every
database statement stay in the games.

### Added

- The website sign-in's checks:
  - `trustedPeers`, the TCP peer against the trusted addresses and ranges;
  - `secretMatches`, the proxy secret in constant time. An empty secret refuses everyone;
  - `websiteSignInCheck`, the route's whole decision: `untrusted`, `guest`, `invalid` or
    `member` with the checked identity. The game answers each kind its own way;
  - `identityFrom`, `isWebsiteGuest`, `IDENTITY_HEADERS`;
  - the steps checked by the stricter rule of both games, with `steps: 'each' | 'all'` as the
    game's choice;
  - `mappedRoles` (admin → `game_admin`, may host → `organizer`, nothing else).
- `safeNext` and `websiteLoginLocation`: the return path under the base path, and the login hop
  with each nested parameter encoded on its own.
- Two-factor sign-in:
  - `newSecret`, `base32Encode`, `base32Decode`, `otpauthUri` with the game as issuer, `hotp`,
    `stepAt`;
  - `matchingStep`: one step of drift, a used step refused, all three candidates compared in
    constant time;
  - `newRecoveryCodes`, `recoveryHash`, `looksLikeRecoveryCode`, in each game's style
    (`grouped` for Mini Games, `hex` for Bingo), so stored codes keep working.
- `RateLimiter` (the rules stay each game's; at most `maxKeys` keys) and `SessionEnds` (one
  failing listener, thrown or rejected, stops no other).

### Security

Before release, three independent reviews ran, each fresh, on the whole diff:

- the first found 3 medium and 7 low findings;
- the second found 1 medium and 6 low;
- the third was clean, with 5 low findings and 2 noted.

Every confirmed finding is fixed (docs/security-pass.md). What the fixes change for a game:

- **The role header** must be exactly one of `member`, `organiser`, `admin`, as the contract
  sends it. A list or an unknown role is no identity (`invalid`). Both games split a comma list
  today; the website never sends one, and a joined repeat of the header could have added
  `admin`.
- **A guest header** that is present and not exactly `false` makes a guest.
- **The user id** is a positive safe integer without leading zeros.
- **A missing steps header** is marked `badSteps`, since the contract requires it.
- **A trusted proxy entry** with a bad CIDR prefix throws at startup instead of trusting every
  peer.
- **A TOTP secret** under 16 bytes is refused.
- **Dot segments** in `next` lead to the base path.
- **`SessionEnds`** takes the game's `onError` (its log). `end` returns a promise that never
  rejects; every listener's failure, thrown or rejected, goes to `onError`.
- **A step's icon** must be exactly `/media/step-icons/<32 hex>.webp`, the contract's form.
- **The rate limiter** scans a full map at most once a tenth of its window, and refuses a new key
  without a scan in between. Games key it by account and by IPv6 /64.
- **The otpauth link** encodes spaces as `%20`.
- **`next`** with an encoded `/`, `\` or NUL in its path leads to the base path.
- **TOTP** matches nothing at a time that is not finite or before the first step.
- **A guest header** that is present and empty makes a guest.
- **`SessionEnds.end`** is called without `await` in a route: one listener that never settles
  would keep it pending. An async `onError` that rejects is caught.

### Migration, per game

- **Mini Games:** once it pins v0.8.0, it may:
  - replace `trustedPeers`, `identityFrom`, `isWebsiteGuest`, `stepsFrom` and `mappedRoles` in
    `apps/server/src/auth/websiteIdentity.ts`, and `safeNext`, `proxySecret` and `toLogin` in
    `apps/server/src/http/routes/websiteSignIn.ts`, with `websiteSignInCheck` (`steps:
'each'`) and `websiteLoginLocation`. It keeps answering `invalid` with 403
    `NO_WEBSITE_USER` and `guest` with the login hop;
  - replace `apps/server/src/auth/totp.ts`, and `recoveryCode` and `hashOf` in `twoFactor.ts`
    (`'grouped'`). Its SQL stays;
  - replace `RateLimiter` (its `RATE_RULES` stay) and `SessionEnds`.
- **Bingo Royale:** the same with `steps: 'all'`, which logs `badSteps` once as today, and
  `'hex'` recovery codes. It keeps answering both `guest` and `invalid` with its login hop.
  `otpauthUri(secret, name, 'Seasonal Bingo Royale')` and `newSecret` keep their meaning; the
  link now also names `algorithm=SHA1`, which authenticator apps already assume.

## [0.7.0] - 2026-11-21

The showcase and its accessibility check, and two fixes it found.

### Added

- The showcase (`showcase/`, never shipped): every component of `@seasonal/kit/react` with sample
  content, in light and dark (docs/SHOWCASE.md). `pnpm showcase` serves it; `pnpm showcase:test`
  screenshots it at 1280 × 720, 1536 × 768, 1920 × 1080, 375 × 667 and 390 × 844, in both themes,
  with the start card and the result in the dock (20 screens), and runs axe on each: no serious
  or critical violation. The screens land in `showcase/screens/`, git-ignored and emptied before
  every run (DECISIONS K16).
- CI job `showcase`: the same run on every PR and on master (Chromium).
- Dev dependencies, pinned as Mini Games pins them: `@playwright/test` 1.64.1 and
  `@axe-core/playwright` 4.13.0.

### Fixed

- `DockedScreen` on a phone no longer sets its own height to the visual viewport's. It
  publishes `--sk-visible-height` on `<html>` instead, which the game's root takes, so the dock
  can sit under other parts of a page without spilling over them.
- A list game's result first part keeps its rows together at the top when the docked screen
  gives it more height (`frames.css`).

### Migration, per game

- **Mini Games:** where it adopts `DockedScreen`, its root's height on a phone comes from
  `height: var(--sk-visible-height, 100dvh)` on `#root`; it was set inline by `DockedMatch`
  before. Nothing else changes.
- **Bingo Royale:** nothing to do.

## [0.6.0] - 2026-11-21

The round's focus mode: the slim game bar in place of the app header, its panels, full screen
and the phase strip.

### Added

- `GameBar` (`@seasonal/kit/react`, `@seasonal/kit/bar.css`):
  - one row, at most 44 px on a desktop and 52 px on a phone;
  - the game's lead part, facts (`desktopOnly` ones are read out on a phone) and the time with
    " left";
  - a button per panel with its icon (chat, players, host), words and an unread badge, plus
    the full-screen toggle where the browser offers it;
  - `buttonClassName` keeps a game's own button look.
- `usePanels` (one panel at a time; the focus goes back to its button), `useFullscreen`, and
  `useFocusMode`, which marks `<html data-sk-focus>` so the game's CSS hides its own header.
- `PhaseStrip`: the parts in proportion to their lengths, the current one framed and filled,
  with "· now" in words and `aria-current`; ended parts done; the game's line and status.
- `clockText` (`@seasonal/kit`): "9:05", rounding down, never below 0:00.
- `--sk-floor-badge` (`fit.css`, `FIT_FLOORS.badge`): Mini Games' 12 px unread badge, Bingo
  14 px. The floor guard covers it.

### Changed

- `.sk-visually-hidden` moved from `dock.css` to `shell.css`, the shared basics, since the dock
  and the bar both use it. A game that imports `dock.css` also imports `shell.css`.
- `docs/DELIVERY.md` records the v0.5.0 proof.

### Migration, per game

- **Mini Games:** once it pins v0.6.0, it may:
  - build `round/FocusBar.tsx` on `GameBar` with `buttonClassName="smg-btn"`. Its season pill,
    mode fact and `barTime` stay its own, and `FocusIcons.tsx` goes away;
  - replace `round/usePanels.ts` and `round/useFullscreen.ts` with the kit's
    (`usePanels<PanelId>()`);
  - set the focus mode with `useFocusMode()`. Its rule `#root:has(.focus-mode) .shell-bar` becomes
    `html[data-sk-focus] .shell-bar`;
  - build Mind Games' `PhaseStrip` on the kit's: its parts, line and announcement stay in the
    game. `strip.css` goes away;
  - take `clockText` from the kit in place of `@smg/game-sdk`'s.
- **Bingo Royale:** keeps its header during a round, as today. The game bar is there if the owner
  wants a focus mode for Bingo.

## [0.5.0] - 2026-11-21

The frames a game fills: "before the round" and "the result". The words, icons, placings and
standings stay in the games.

### Added

- `StartCard` (`@seasonal/kit/react`):
  - the card in the round's season colour (`season` null: a seasonless game);
  - slots for the game's icon, badge, special and facts;
  - "Opens in N s" as a quiet timer;
  - fitted to the screen with the game's floors.
- `ResultFrame` (`@seasonal/kit/react`):
  - the first part one screen high: headline (two lines at most), lines, proof, the reveal
    taking the free height, and the game's placings, beside the reveal on a desktop;
  - `more` below it;
  - `layout` board keeps the part's full height; `fitted` shrinks it where it has not the room
    (off by default).
- `@seasonal/kit/frames.css`: both frames, the season tints from the website's colours, and
  both filling the height above the chat inside `DockedScreen`. `--sk-result-top` is the game's
  bar height above the result.

### Changed

- `tests/fit-floors.test.ts` checks the scaled `font-size`s of every kit stylesheet (it read
  every `max()` floor before, a box's size too).
- `docs/DELIVERY.md` records the v0.4.1 proof.

### Migration, per game

- **Mini Games:** once it pins v0.5.0, it may:
  - build `round/RoundIntro.tsx` on `StartCard`: its season icon, special, facts and halving
    badge go in as slots, and its `roundIntro.css` goes away. Its `--font-size-ball` is the
    card's `--sk-start-title`, the same value;
  - build `round/ResultScreen.tsx`'s first part on `ResultFrame` (`fitted` where it has
    "Closest to winning", as today), and drop those rules from `round/result.css`. Its placings
    table, proof, team line and standings stay its own. It sets `--sk-result-top` from its
    `--result-top`. Its own result (`ownResult`) stays its own.
- **Bingo Royale:** once it pins v0.5.0, it may put its final placement in `ResultFrame`, with
  its podium as `placings` and its rows as `more`. Its round has no season card, so `StartCard`
  is for a later start screen, which needs the owner's word.

## [0.4.1] - 2026-11-21

### Fixed

- `DockedScreen` on a phone no longer throws where the browser has no `window.visualViewport`
  (undefined, as in jsdom, a game's tests): it then leaves the height to the layout. Found by
  the v0.4.0 delivery proof (docs/DELIVERY.md). Nothing changes for a game that pinned v0.4.0
  except that its phone tests no longer crash.

## [0.4.0] - 2026-11-21

The screen building blocks: React over the kit's core, as `@seasonal/kit/react` (React 19.3.1
is an optional, exactly pinned peer dependency; SECURITY.md).

### Added

- Fitting to the screen (DECISIONS K14):
  - `useFitScale(game, signature, self?)` (`@seasonal/kit/react`): Mini Games' O111 scale `--fit`
    with the game's floor. Bingo's floor is 1, so its screens never shrink, as today.
  - `@seasonal/kit/fit.css`: each game's floors (`data-sk-game`): Mini Games 13 px text, 24 px
    display values, 22 px rows, 40 px phone targets; Bingo 14 px text, 44 px targets. With no
    game named, the strictest of all. `tests/fit-floors.test.ts` is the floor guard.
- The docked chat (`@seasonal/kit/react`, `@seasonal/kit/dock.css`):
  - `DockedScreen`: the game's content on top, the dock under it, mounted once, so the chat
    survives the round → result switch; on a phone the box follows the visible viewport.
  - `ChatDock`: the 190 px strip (150 px under 760 px high) with the call slot at its right end;
    on a phone the bar with the newest message and the unread count, its sheet, and the 48 px
    call strip above it. The slot is hidden while no call id is set.
  - `WebsiteChatFrame`: the website's chat frame on the checked link (`connectChat`).
    `sandboxed` is the game's choice. `useDockArrivals` for a game's own chat room;
    `useDockView`, the 900 px landscape rule.
- The shell (`@seasonal/kit/react`, `@seasonal/kit/shell.css`): `BackLink` ("← Seasonal
  Entertainment" to `/games`, website mode only), `ThemeToggle`, `useTheme`, `useShownTheme`,
  `useDisclosure`.
- `.claude/settings.json` allows `docker run --rm …` for the security pass (CONTRIBUTING.md).

### Changed

- `docs/DELIVERY.md` records the install and build of the tag v0.3.0, and its pin example names
  v0.3.0; `docs/security-pass.md` completes the v0.3.0 pass's install and package rows.
- `docs/DECISIONS.md`: K14 (the floors per game) and K15 (the unattended chain of 2026-11-21).

### Migration, per game

- **Mini Games:** once it pins v0.4.0, it may:
  - delete `packages/ui/src/useDisclosure.ts`, `apps/web/src/shell/ThemeToggle.tsx` and the
    hooks of `apps/web/src/shell/theme.ts`, for the kit's. Its bar's `order` rule moves from
    `.theme-toggle` to `.sk-theme-toggle`;
  - replace `useFitScale`, `nextScale`, `settle` and `FIT_FLOOR` in `apps/web/src/round/useFit.ts`
    with `useFitScale('mini-games', signature, self)`. Its `useFit` (the "+N more" count) stays;
  - put `data-sk-game="mini-games"` around its screens and write its floors as
    `var(--sk-floor-…)`; the values stay the same;
  - replace `match/DockedMatch.tsx`, `match/ChatDock.tsx`, `match/chatDock.css` and the dock's
    rules in `match/docked.css` with `DockedScreen`. Its room reports through `useDockArrivals`
    in place of `ChatArrivals`; its phone field is the `field` prop;
  - replace `HostChat` (`chat/ChatPanel.tsx`) and `chat/useHostChatFrame.ts` with
    `WebsiteChatFrame room="mini-games" sandboxed`;
  - add `BackLink` at the top left (GAME-INTEGRATION §8).
- **Bingo Royale:** once it pins v0.4.0, it may:
  - delete `apps/web/src/shell/ThemeToggle.tsx` and its `.theme-toggle` rules, and the
    `.shell-back` link and rules, for `ThemeToggle` and `BackLink`. Its bar's `order` rules move
    to `.sk-theme-toggle` and `.sk-back-link`;
  - use `WebsiteChatFrame room="bingo" sandboxed={false}` in its side panel
    (`shell/ChatDock.tsx`). The frame now also sends `strict-origin`, as GAME-INTEGRATION §5
    requires;
  - keep its own `--gutter` and `--panel-padding` after the kit's tokens: they differ from Mini
    Games' below 356 px of width (docs/ADOPTION.md);
  - put `data-sk-game="bingo"` around its screens. Its docked layout would replace the side
    panel, which needs the owner's word.

## [0.3.0] - 2026-11-20

The game side of the website integration, framework-free (React wrappers: docs/BACKLOG.md 9).

### Added

- Website sign-in (`@seasonal/kit`):
  - `websiteSignInHref` (the game's sign-in route) and `websiteLoginHref` (its login hop), each
    with the page shown as `next`;
  - `signInAgain` and `signInAgainAfter(response, header)`: at most once a minute per tab and
    route, never without storage, and never to a route that is not a path on this site.
- The chat embed (`@seasonal/kit`):
  - `chatEmbedUrl(room, theme, path?)`: the embed page on this site, relative;
  - `connectChat`: the typed `seasonal-chat` / `seasonal-chat-host` link. It checks origin,
    window and `source` on every message, parses `ready`, `unread` and `resize` with all their
    fields, and ignores anything else. It sends `visible` (again on every `ready`) and `theme`,
    only at the chat's origin.
- The arrivals (`@seasonal/kit`): `createChatArrivals` (unread count and newest message) and
  `chatBarText`, for the docked strip and the phone chat bar.
- The call-view slot:
  - `@seasonal/kit/call.css`: `sk-call-slot` with `--collapsed`, `--strip` and `--phone`, at
    338 × 190, 267 × 150 under 760 px high, a 48 px column, and a 48 px phone strip;
  - `callSlot` and `CALL_SLOT` (`@seasonal/kit`): the same sizes, null while no call is linked;
  - `connectCall` (`@seasonal/kit`): the typed `seasonal-call` / `seasonal-call-host` link,
    with the same checks, for the linked call only. Nothing is framed yet: the site's page does
    not exist (docs/BACKLOG.md 8).
- The security pass's section on the message layers (`docs/security-pass.md`).

### Changed

- `docs/DELIVERY.md` records the install and build of the tag v0.2.0 itself, after the branch.
- `docs/DECISIONS.md`: K9–K13, the owner's confirmations (the five font weights, the first
  security pass, the licence, PR #4) and master's branch protection; K7 now comes before K8.
- `.claude/settings.json`: the kit's Claude Code permissions, explained in `CONTRIBUTING.md`.

### Migration, per game

- **Mini Games:** once it pins v0.3.0, it:
  - deletes `packages/ui/src/websiteSignIn.ts` and its test, and imports `websiteSignInHref`,
    `signInAgain` and `signInAgainAfter` from the kit. `signInAgainAfter` now takes the header:
    `signInAgainAfter(response, 'x-smg-session-ended')`. The loop guard's sessionStorage key
    becomes `sk.signInAgainAt:<route>`, so a guard set just before the update is forgotten once.
  - drops `fromChat` and the post from `apps/web/src/chat/useHostChatFrame.ts`. The hook becomes
    a thin wrapper over `connectChat`, which also re-sends `visible` on `ready`. For the
    website's room, `withTheme` gives way to `chatEmbedUrl('mini-games', theme)`. A host chat on
    another origin keeps its own address and passes its `origin`.
  - replaces `useArrivals` and `barText` (`apps/web/src/match/ChatDock.tsx`) and the unread
    count in `apps/web/src/round/FocusShell.tsx` with `createChatArrivals` and `chatBarText`.
  - may reserve the call slot (`call.css`, `callSlot`), hidden while no call is linked.
- **Bingo Royale:** once it pins v0.3.0, it:
  - drops `websiteSignInHref(signInPath, hash)` from `apps/web/src/account/WebsiteSignIn.tsx`
    for the kit's `websiteLoginHref(signInPath)`. `next` is now the page's path, query and hash.
    It no longer adds `#/` to an empty hash; the base path is the same page, the lobby.
  - builds `useWebsiteResign` on `signInAgain(signInPath)`, which adds the once-a-minute guard.
    Its `leavePage` seam gives way to `signInAgain`'s `go` argument.
  - builds the frame's `src` in `apps/web/src/shell/ChatDock.tsx` with
    `chatEmbedUrl(room, theme, path)`: relative now, the same page as its `origin + path`. It may
    take `connectChat` to follow the theme by `theme` without reloading the frame, and to show
    `unread`.
- **Seasonal Party:** takes the frame's chat link and the call slot from the kit when it adopts
  it (DECISIONS K4).

## [0.2.0] - 2026-11-20

### Added

- `@seasonal/kit/fonts.css` and the five Luxora Grotesk woff2 files in `fonts/` (DECISIONS K8):
  - Book 400 and Bold 700, the two faces the games use;
  - Regular 500, Italic 400 and Light Italic 300, as the website declares them.

  The files are byte-identical to the Mini Games, Bingo Royale and website copies; sha256 values
  are in `fonts/README.md` and checked in the tests. They are not under the AGPL (licence note in
  `fonts/README.md`).

- The first security pass (`docs/security-pass.md`).

### Migration, per game

- **Mini Games and Bingo Royale:** once a game pins v0.2.0, it:
  - imports `@seasonal/kit/fonts.css` in place of its own `packages/ui/src/fonts.css`;
  - drops its own copy of the font files (`assets/fonts/luxora-grotesk-*.woff2`);
  - keeps `assets/README.md`'s licence note for the files it still holds, if any.
- **Seasonal Party:** takes the font for its frame from the kit (DECISIONS K4). Its round font
  stays inside the play field.

## [0.1.0] - 2026-11-20

### Added

- `@seasonal/kit/tokens.css`: the 49 design tokens Bingo Royale and Mini Games share with equal
  values, light and dark. The season colours and the text on them are copied from the website.
  CI fails when they differ from the website's master, and checks every text token for WCAG AA
  in both themes.
- `@seasonal/kit/motion.css`: the win glow `sk-anim-win` and the reduced-motion rule.
- `@seasonal/kit`: the framework-free theme logic: `resolveTheme`, `storedTheme`, `storeTheme`,
  `systemTheme`, `applyTheme`, `onSystemThemeChange`, `shownTheme`, `onShownThemeChange`.
- `@seasonal/kit/vite`: `themeInit()`, which serves the early theme script
  (`browser/theme-init.js`) at the base path, so a game drops its own copy in `public/`. `vite` is
  an optional peer dependency.
- The project standards: SECURITY, CONTRIBUTING, CLAUDE.md, the review checklist and the
  security pass; the living docs; Renovate, osv-scanner and gitleaks; the CI and CodeQL
  workflows; the pre-commit hook (format, lint, gitleaks).

### Migration, per game

- **Mini Games:**
  - import `@seasonal/kit/tokens.css` and `motion.css` before its own;
  - drop the 49 shared tokens from `packages/ui/src/tokens.css`;
  - rename `smg-anim-win` to `sk-anim-win`;
  - build `useTheme` and `useShownTheme` on the kit's theme functions;
  - add `themeInit()` to its Vite plugins and delete `apps/web/public/theme-init.js`.
- **Bingo Royale:** the same, except:
  - it keeps its own `sbr-anim-draw` and the ball keyframes;
  - its `motion.css` keeps only those;
  - it has no `useShownTheme`.
- **Fonts:** each game keeps its own `fonts.css` and font files (docs/BACKLOG.md item 7).

### Security

- minimatch 10.2.6 (GHSA-g3hv-75wg-m249, moderate, only in ESLint's tooling) is forced to 11.0.9
  in `pnpm-workspace.yaml`. osv-scanner finds nothing.

## [0.0.1] - 2026-11-20

### Added

- The delivery probe: the four season colours (`css/tokens.css`) and the theme resolution
  (`resolveTheme`), with `dist/` committed ([docs/DELIVERY.md](docs/DELIVERY.md)).

[Unreleased]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.70.2...HEAD
[0.70.2]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.70.1...v0.70.2
[0.70.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.70.0...v0.70.1
[0.70.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.69.1...v0.70.0
[0.69.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.69.0...v0.69.1
[0.69.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.68.0...v0.69.0
[0.68.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.67.6...v0.68.0
[0.67.6]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.67.5...v0.67.6
[0.67.5]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.67.4...v0.67.5
[0.67.4]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.67.3...v0.67.4
[0.67.3]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.67.2...v0.67.3
[0.67.2]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.67.1...v0.67.2
[0.67.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.67.0...v0.67.1
[0.67.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.11...v0.67.0
[0.66.11]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.10...v0.66.11
[0.66.10]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.9...v0.66.10
[0.66.9]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.8...v0.66.9
[0.66.8]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.7...v0.66.8
[0.66.7]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.6...v0.66.7
[0.66.6]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.5...v0.66.6
[0.66.5]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.4...v0.66.5
[0.66.4]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.3...v0.66.4
[0.66.3]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.2...v0.66.3
[0.66.2]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.1...v0.66.2
[0.66.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.66.0...v0.66.1
[0.66.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.65.2...v0.66.0
[0.65.2]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.65.1...v0.65.2
[0.65.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.65.0...v0.65.1
[0.65.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.64.6...v0.65.0
[0.64.6]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.64.5...v0.64.6
[0.64.5]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.64.4...v0.64.5
[0.64.4]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.64.3...v0.64.4
[0.64.3]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.64.2...v0.64.3
[0.64.2]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.64.1...v0.64.2
[0.64.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.64.0...v0.64.1
[0.64.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.63.2...v0.64.0
[0.63.2]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.63.1...v0.63.2
[0.63.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.63.0...v0.63.1
[0.63.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.62.1...v0.63.0
[0.62.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.62.0...v0.62.1
[0.62.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.61.0...v0.62.0
[0.61.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.60.6...v0.61.0
[0.60.6]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.60.5...v0.60.6
[0.60.5]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.60.4...v0.60.5
[0.60.4]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.60.3...v0.60.4
[0.60.3]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.60.2...v0.60.3
[0.60.2]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.60.1...v0.60.2
[0.60.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.60.0...v0.60.1
[0.60.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.59.0...v0.60.0
[0.59.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.58.0...v0.59.0
[0.58.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.57.1...v0.58.0
[0.57.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.57.0...v0.57.1
[0.57.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.56.0...v0.57.0
[0.56.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.55.0...v0.56.0
[0.55.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.54.0...v0.55.0
[0.54.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.53.0...v0.54.0
[0.53.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.52.1...v0.53.0
[0.52.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.52.0...v0.52.1
[0.52.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.51.0...v0.52.0
[0.51.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.50.1...v0.51.0
[0.50.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.50.0...v0.50.1
[0.50.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.49.3...v0.50.0
[0.49.3]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.49.2...v0.49.3
[0.49.2]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.49.1...v0.49.2
[0.49.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.49.0...v0.49.1
[0.49.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.48.1...v0.49.0
[0.48.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.48.0...v0.48.1
[0.48.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.47.0...v0.48.0
[0.47.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.46.0...v0.47.0
[0.46.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.45.0...v0.46.0
[0.45.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.44.1...v0.45.0
[0.44.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.44.0...v0.44.1
[0.44.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.43.0...v0.44.0
[0.43.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.42.1...v0.43.0
[0.42.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.42.0...v0.42.1
[0.42.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.41.0...v0.42.0
[0.41.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.40.0...v0.41.0
[0.40.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.39.1...v0.40.0
[0.39.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.39.0...v0.39.1
[0.39.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.38.0...v0.39.0
[0.38.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.37.0...v0.38.0
[0.37.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.36.0...v0.37.0
[0.36.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.35.0...v0.36.0
[0.35.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.34.0...v0.35.0
[0.34.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.33.0...v0.34.0
[0.33.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.32.0...v0.33.0
[0.32.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.31.0...v0.32.0
[0.31.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.30.0...v0.31.0
[0.30.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.29.0...v0.30.0
[0.29.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.28.0...v0.29.0
[0.28.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.27.0...v0.28.0
[0.27.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.26.0...v0.27.0
[0.26.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.25.0...v0.26.0
[0.25.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.24.0...v0.25.0
[0.24.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.23.0...v0.24.0
[0.23.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.22.0...v0.23.0
[0.22.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.21.0...v0.22.0
[0.21.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.20.0...v0.21.0
[0.20.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.19.1...v0.20.0
[0.19.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.19.0...v0.19.1
[0.19.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.10.1...v0.11.0
[0.10.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.9.1...v0.10.0
[0.9.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/weudlll-cyber/seasonal-kit/compare/v0.0.1...v0.1.0
[0.0.1]: https://github.com/weudlll-cyber/seasonal-kit/releases/tag/v0.0.1
