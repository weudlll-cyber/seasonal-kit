# Adoption list for kit v0.69.0

Status: draft, started 2026-12-29 on `next/v0.69.0`. Each line is a change a game makes when it takes the version; it is not a decision. The decisions are in docs/DECISIONS.md.

## Crash screen (K299)

The kit has the screen a page shows when it broke: `CrashScreen` (the window, the heading "Something went wrong", one sentence, one "Reload" button, an optional `foot`) and `CrashBoundary` (the error boundary that shows it and gives the error to `onError`). A game that has its own crash screen deletes it, and its stylesheet, in the same change; nothing old stays beside it.

| Game       | Where                                                                                                                                                           | What it moves                                                                                                                                                                                                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mini Games | `apps/web/src/shell/RootErrorBoundary.tsx` and `crashScreen.css` (O219: `.crash-screen`, `data-testid="crash-screen"`, its own `min-height: 100vh` and colours) | The class component becomes `<CrashBoundary onError={(error) => reportPageError('render', error)} foot={<BuildBadge />}>` around the root, and the file and its stylesheet are deleted. The kit's alert carries the same `data-testid="crash-screen"`, the same heading, sentence and button, so a test that reads them stays. |

A game that shows the screen for something a boundary cannot catch (an event handler, a promise) renders `CrashScreen` itself. The boundary stands above everything that can throw, the theme and shell included; the screen needs only the kit's stylesheets and the body's ground.

## The gate tools in the package (K300)

The package ships the runner of the five code-quality gates as the command `sk-gate` (`tools/gate.mjs` with `gateKeys.mjs`, `gateSettings.mjs`, `newFindings.mjs`) and the files a game starts from (`docs/templates/`: `knip.json`, `jscpd.json`, `dependency-cruiser.cjs`, `eslint-sonarjs.config.js`, `stylelint.config.js`, `sk-gate.json`). A game deletes its copies of the runner and calls the kit's; the manual is `docs/tools/quality-gates.md`, "What a game takes".

| Game                                    | What it does                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bingo (copying them under `tools/kit/`) | Deletes `tools/kit/gate.mjs`, `gateKeys.mjs` and `newFindings.mjs` and calls `pnpm exec sk-gate <gate> --base .base-checkout` and `pnpm exec sk-gate stock --out gate-stock` in its workflows; keeps its five rule files, which differ from the templates only by its own folders, and writes its `sk-gate.json` (`depcruise`, `stylelint`, `configs`). |
| Cases, Mini Games, the website          | Add the tools as devDependencies, pinned exactly; copy the templates and change what is their own; add `sk-gate.json`; add the five pull-request jobs and the nightly stock as the kit's `ci.yml` and `quality-stock.yml` have them; delete their own `knip.yml` and `static.yml` templates' runs in the same change.                                   |

`sk-gate` starts every tool from the game's own `node_modules`, so the game pins them (the kit's `package.json` has the versions the rules were written for). Without an `sk-gate.json` the defaults are the five file names at the root, `src` for depcruise and `**/*.css` for stylelint. A game that calls the runner from another folder passes `--root <dir>`.

## A list's foot shadow stays inside its box (K304, KF-28)

The foot shadow of a list is cut to its own rectangle (`clip-path: inset(0)` on `.sk-scroll-box::after`). It no longer shows one or two device pixels below the box at a box edge on a fraction of a device pixel, under a held own row's plate. A game changes nothing.

| Game  | What it does                                                                                                                                                                         |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bingo | Re-takes the final result as player at 1280 x 630 at 1.5, own row held at the foot, and sees no dark line under the held row's plate (it was device row 671, the box's edge 670.22). |
