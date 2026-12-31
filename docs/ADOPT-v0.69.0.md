Final head for the v0.69.0 adoption (3, with the gate and fit-mark fixes): the commit that changes this line.

# Adoption list for kit v0.69.0

Status: written 2026-12-30 on `release/v0.69.0` for the version the owner released that day (the games prove it in their demo matches, K171; the tag follows in a separate task). Each line is a change a game or the website makes when it takes the version; it is not a decision. The decisions are in docs/DECISIONS.md; every change of the version is in CHANGELOG.md `[0.69.0]`. A project takes the version in its own pull request with the re-pin (HANDBOOK "Moving to a new kit round or tag", K314): the integrity from the tarball, CI, and the checks of what the version touched.

**At a glance** (what each project does; the sections below say how):

| Change                                            | Bingo                              | Cases                              | Mini Games                                                 | Website         | Party |
| ------------------------------------------------- | ---------------------------------- | ---------------------------------- | ---------------------------------------------------------- | --------------- | ----- |
| `playOutFolder` (K315)                            | check                              | deletes `e2e/playFolder.ts`        | check                                                      | none            | none  |
| The play workflow fails without a report (K317)   | re-pin, check the folder           | re-pin, check the folder           | re-pin, check the folder                                   | none            | none  |
| The probe's reach (K318)                          | re-plays, drops any workaround     | none                               | none                                                       | none            | none  |
| KF-28, the foot shadow (K304)                     | re-takes the final result          | none                               | none                                                       | none            | none  |
| The crash screen (K299)                           | optional                           | optional                           | replaces `RootErrorBoundary.tsx` and `crashScreen.css`     | optional        | none  |
| The recorder and the bench (K319)                 | optional                           | optional                           | optional                                                   | none            | none  |
| The gate runner `sk-gate` (K300)                  | deletes `tools/kit/gate*.mjs`      | takes the tools                    | takes the tools                                            | takes the tools | none  |
| A fit keeps the scroll and fits for a size (K320) | none; removes a workaround         | none                               | re-checks Mind Games and Bomb Defusal, removes workarounds | none            | none  |
| The base blocks 1 to 5 of v0.68.0 (K263, K264)    | switches and deletes its own build | switches and deletes its own build | switches and deletes its own `ActionButton` and the others | switches        | none  |

## `playOutFolder` (K315)

`playOutFolder({ out, config })` is exported from `@seasonal/kit/testing`: the absolute folder a played match writes into (`out`, else `SK_PLAY_OUT`, else the game's `folder`), the one rule `playMatch` uses itself. A game no longer mirrors it.

| Project | What it does                                                                                                                                                                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cases   | Deletes `e2e/playFolder.ts` and imports `playOutFolder` from `@seasonal/kit/testing` wherever its specs read the folder (the history, the pictures); its own rule stays nowhere (HANDBOOK "Ports and folders of a game"). |
| Others  | A project with a copy of the rule (a helper that computes the play folder) does the same; one without has nothing to change.                                                                                              |

## The nightly played match fails without a result (K317)

Every game's play workflow (`uses: weudlll-cyber/seasonal-kit/.github/workflows/play.yml@<tag>`) now fails for a run that gave no result, and says which of three it was on the run page: the start command failed (its own step, `The start command`), the play command failed before the match was over (it exited non-zero and wrote no `compare.md`), or the match wrote no report (no `summary.md`). A finding inside a match that ran to its end is still only a warning, and the summary and the pictures are kept. What a game does:

- Re-pins the workflow's `@<tag>` with the rest of the kit (HANDBOOK "Moving to a new kit round or tag").
- Checks that its play command writes into `SK_PLAY_OUT` (the workflow sets it to `$RUNNER_TEMP/sk-play`): a game whose command writes the report to another folder now fails with "The match wrote no report", where it was green before. `playMatch` and `playOutFolder` already do this.
- Reads its last nightly run once on the new tag: a green run that had no result is now red, and that is the point (Cases' website-mode nightly was green though its play command failed after 23 ms with `EADDRINUSE`; `SK_PLAY_PORT` (K316) sets another port for the server and the match alike).

The workflow no longer uses an action of the kit's own (a game's checkout has none): the browser cache steps are written out in it, so a game's checkout needs only its own `.github/actions/setup`.

## The probe's reach at a held own row (K318)

A neighbour row's box loses the part that the plate of a held own row covers (`data-sk-own-held`), so the probe's `smallTargets` no longer reports the own link as touching the row that scrolls under it. A reachable row beside the plate, and two links of the own row that are too close, are still found.

| Project | What it does                                                                                                                                                                                                                                                   |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bingo   | Plays its demo match on the new version: the 44 `smallTargets` findings on the held own row of match 52636262492 are gone. A finding that stays is a real one (a link within 3 px of a reachable row). Removes any allowance it made for them, if it made one. |
| Others  | Nothing to change; a played match or a sweep with a held own row reads the same or with fewer findings.                                                                                                                                                        |

## The screen bench and the game recorder (K308, K319)

A played match can leave a recording of each of the game's screens, and the kit's screen bench draws a screen from such a recording (HANDBOOK "The screen bench"). It is off unless the game registers screens, and a game that does not need it changes nothing. A game that takes it:

1. Gives its page a way to read what each screen needs (props, and the store state it reads; JSON only, no secret and no real name): `window.__game.read(screen)` and `window.__game.names()` in the example, the names in a fixed order.
2. Registers the screens with `playMatch` (the lines below are the example of the kit's own `showcase/bench/fixtureRecorder.ts`):

```ts
import { playMatch, type ScreenReader, type ScreenRecorder } from '@seasonal/kit/testing';

const reader =
  (screen: string): ScreenReader =>
  (page) =>
    page.evaluate((name) => window.__game?.read(name), screen);

export const SCREENS: ScreenRecorder = {
  screens: { lobby: reader('lobby'), result: reader('result') },
  names: (page) => page.evaluate(() => window.__game?.names() ?? []),
};

await playMatch(browser, script, { screens: SCREENS });
```

3. Exports one `ScreenMount` per screen name, the one function the bench needs: a recording in, the screen's React element out, for example `{ result: (r) => <Result {...r.props} /> }` (the type is `ScreenMount` from `@seasonal/kit/testing`; the kit cannot import game code, so the game's own bench page calls it, as `showcase/bench/BenchScreen.tsx` does for the kit's own).

The run writes `recordings/<screen>@<window>-<hash>.json` into the play folder next to the pictures, at the lobby and at every change of phase, equal content once; `play.yml` uploads the whole folder. The names the game gives in `names` become "Player 1", "Player 2" in the order they are met; a key named like a password, a token or an e-mail, an address and a long token-like string are refused by path (never printed), nothing is written and the match throws once its reports are written. A real name in a field `names` does not list reaches the artifact, which is public: use made-up names in a demo match (HANDBOOK "A played match").

## Crash screen (K299)

The kit has the screen a page shows when it broke: `CrashScreen` (the window, the heading "Something went wrong", one sentence, one "Reload" button, an optional `foot`) and `CrashBoundary` (the error boundary that shows it and gives the error to `onError`), in `@seasonal/kit/react`, with `sk-crash` in `css/blocks.css` (taken in by `components.css`). A game that has its own crash screen deletes it, and its stylesheet, in the same change; nothing old stays beside it. A game that has none puts one boundary at its root:

```tsx
<CrashBoundary onError={(error) => reportPageError('render', error)} foot={<BuildBadge />}>
  <App />
</CrashBoundary>
```

| Game       | Where                                                                                                                                                           | What it moves                                                                                                                                                                                                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mini Games | `apps/web/src/shell/RootErrorBoundary.tsx` and `crashScreen.css` (O219: `.crash-screen`, `data-testid="crash-screen"`, its own `min-height: 100vh` and colours) | The class component becomes `<CrashBoundary onError={(error) => reportPageError('render', error)} foot={<BuildBadge />}>` around the root, and the file and its stylesheet are deleted. The kit's alert carries the same `data-testid="crash-screen"`, the same heading, sentence and button, so a test that reads them stays. |

A game that shows the screen for something a boundary cannot catch (an event handler, a promise) renders `CrashScreen` itself. The boundary stands above everything that can throw, the theme and shell included; the screen needs only the kit's stylesheets and the body's ground. Usage note and minimum space: HANDBOOK "Crash screen".

## A list's foot shadow stays inside its box (K304, KF-28)

The foot shadow of a list is cut to its own rectangle (`clip-path: inset(0)` on `.sk-scroll-box::after`). It no longer shows one or two device pixels below the box at a box edge on a fraction of a device pixel, under a held own row's plate. KF-28 needs nothing from a game.

| Game  | What it does                                                                                                                                                                         |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bingo | Re-takes the final result as player at 1280 x 630 at 1.5, own row held at the foot, and sees no dark line under the held row's plate (it was device row 671, the box's edge 670.22). |

## The gate tools in the package (K300)

The package ships the runner of the five code-quality gates as the command `sk-gate` (`tools/gate.mjs` with `gateKeys.mjs`, `gateSettings.mjs`, `newFindings.mjs`) and the files a game starts from (`docs/templates/`: `knip.json`, `jscpd.json`, `dependency-cruiser.cjs`, `eslint-sonarjs.config.js`, `stylelint.config.js`, `sk-gate.json`). A game deletes its copies of the runner and calls the kit's; the manual is `docs/tools/quality-gates.md`, "What a game takes".

| Game                                    | What it does                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bingo (copying them under `tools/kit/`) | Deletes `tools/kit/gate.mjs`, `gateKeys.mjs` and `newFindings.mjs` and calls `pnpm exec sk-gate <gate> --base .base-checkout` and `pnpm exec sk-gate stock --out gate-stock` in its workflows; keeps its five rule files, which differ from the templates only by its own folders, and writes its `sk-gate.json` (`depcruise`, `stylelint`, `configs`). |
| Cases, Mini Games, the website          | Add the tools as devDependencies, pinned exactly; copy the templates and change what is their own; add `sk-gate.json`; add the five pull-request jobs and the nightly stock as the kit's `ci.yml` and `quality-stock.yml` have them; delete their own `knip.yml` and `static.yml` templates' runs in the same change.                                   |

`sk-gate` starts every tool from the game's own `node_modules`, so the game pins them (the kit's `package.json` has the versions the rules were written for). Without an `sk-gate.json` the defaults are the five file names at the root, `src` for depcruise and `**/*.css` for stylesheets. A game that calls the runner from another folder passes `--root <dir>`.

**What was found taking it (K329 to K332, the same version).** (1) `pnpm exec sk-gate` printed nothing and exited 0 through the package's link (Cases KF-A, Mini Games): fixed, so a game that worked around it by calling `node node_modules/@seasonal/kit/tools/gate.mjs` goes back to `pnpm exec sk-gate`. (2) The base checkout lacked `eslint-sonarjs.config.js` (Cases KF-C): `sk-gate.json` has `copy` (default that file), copied over the base where it exists; a game that started from the templates changes nothing, and **a game that put the sonarjs block into its `eslint.config.js` has no such file and needs nothing** (Cases takes it out again, f8fc917, and uses the template file). (3) Head and base are linted side by side; a game sets the job's `timeout-minutes` for sonarjs at about twice its own measured time (the kit: 10 minutes for each gate job, was 20) and Mini Games re-measures its 25 minutes. (4) `data-sk-fit-pending` rests on a page whose text keeps changing (Mini Games, Guess The Number result at 1280 x 720, Journey 42): nothing to change in the game. (5) `capture` waits for loaded and decoded images before its picture (Bingo's emblem): Bingo takes its bench proof again.

## The confirmation's going-back button has the game's word (K333)

`ConfirmButton` and `useConfirm().ask` take `keepLabel`, the word of the button that goes back and sends nothing ("Keep" where none is given). A game whose own confirmation says "Cancel", "Keep playing" or "No" passes that word, takes the block and deletes its own confirmation in the same change; the visible word stays. A game that passes none sees no change.

| Game                                                   | What it does                                                                                                               |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| The three games with an own confirmation and own words | Passes `keepLabel` with its word, swaps to `ConfirmButton` or `useConfirm` and deletes its own confirmation in one change. |
| Others                                                 | Nothing.                                                                                                                   |

## A fit never moves the scroll and fits for a size, not for a text (K320)

Nothing for a game to change. A fitting keeps the scroll of the root, of every scrolling box around it and of the page, and a clock or any text that changes in place no longer starts a fitting: a size that changes does (a box, the root or a fixed part), and a `<details>` toggled, a node or a style sheet gets one reading that starts a fitting only if it differs from the last one.

| Game       | What it does                                                                                                                                                                                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mini Games | Re-checks Mind Games at 320 x 568, root font 16 and 32 px (no jump to the top while the clock runs) and the Bomb Defusal result at 1024 x 600 at 1.5 (scale 0.6 without `sk-refit`), and removes any workaround it made for either (a counter-check for a scroll reset, an `sk-refit` for a `<details>`). |
| Others     | Nothing; a workaround of the same kind is removed.                                                                                                                                                                                                                                                        |

## The base blocks of v0.68.0 that are not yet adopted (K263, K264)

The five blocks came with v0.68.0; every project switches to them and deletes its own build in the same change, nothing old beside it (HANDBOOK "Building blocks", step 4; OPEN 276). Where each lives, its usage note and what a project still supplies (content only, no layout):

| Block                                                     | Kit source                                                                                                                                         | HANDBOOK section                                              | What it replaces in a project                                         |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1. Action: `useAction`, `ActionButton`                    | `src/react/useAction.ts`, `src/react/ActionButton.tsx`; classes `sk-action`, `sk-message`                                                          | "Action: `useAction`, `ActionButton`"                         | a button that calls the server with its own busy state and error text |
| 2. Confirmation: `ConfirmButton`, `useConfirm`, `Confirm` | `src/react/Confirm.tsx`; classes `sk-confirm`, `sk-field`, `sk-input`                                                                              | "Confirmation: `ConfirmButton`, `useConfirm`"                 | `window.confirm`, an own "are you sure" window or inline question     |
| 3. Messages: `FieldMessage`, `ActionMessage`, `Banner`    | `src/react/Messages.tsx`, `src/react/Banner.tsx`; classes `sk-message`, `sk-banner`                                                                | "Messages: `FieldMessage`, `ActionMessage`, `Banner`"         | an own error line under a field or an action, an own banner           |
| 4. Load state: `LoadState`, `useLoad`                     | `src/react/LoadState.tsx`, `src/react/useLoad.ts`; classes `sk-load-state`, `sk-load-skeleton`, `sk-load-text`                                     | "Load state: `LoadState`, `useLoad`"                          | an own loading, empty and failed view of a fetched thing              |
| 5. Help: `HelpButton`, `HelpPanel`, `checkHelp`           | `src/react/HelpButton.tsx`, `src/react/HelpPanel.tsx`, `src/react/helpContent.ts`; the `help` prop of `AppHeader` and `GameBar`; classes `sk-help` | "Help: `HelpButton`, `HelpPanel`, `HelpContent`, `checkHelp`" | an own "how to play" panel and its button                             |

All five are in `@seasonal/kit/react` and `css/blocks.css` (taken in by `components.css`); `DockedScreen` renders an overlay layer (`sk-docked-layer`) beside its content box, which `HelpPanel` uses. A block's minimum space is in the HANDBOOK table "Where a part stops shrinking or growing" and the sweep reports a block with less room (`shortBlocks`). The removal list per project, file by file, is in the consumer scans of [ADOPT-v0.68.0.md](ADOPT-v0.68.0.md) (section 2: Bingo, Mini Games, Cases, the website); as read there on 2026-12-27: Bingo and Cases have no own build of the five (0 hits); Mini Games has its own `ActionButton` (`components/fields.tsx:226`, about 7 files: the same name as block 1, no conflict, it deletes its own when it switches) and an admin-local `useConfirm`; names that games already use for `sk-field` and `sk-input` now meet the kit's rule when `components.css` is imported (B2 there).

## Closed with this version, nothing for a game

KF-28 (the foot shadow, above) and the dead exports `OWNER_WINDOW`, `HOST_ORIGIN` and `rect` (kit-internal, never in a package entry). The tools of the test-tools step, the three-shard showcase, the browser cache, `data-sk-volatile` on the start card and the phase strip, the sweep's alive line and balance, and the pre-commit hook are the kit's own; where a game's counterpart is affected, CHANGELOG `[0.69.0]` names it.
