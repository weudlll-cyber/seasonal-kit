# Adoption list for kit v0.69.0

Status: draft, started 2026-12-29 on `next/v0.69.0`. Each line is a change a game makes when it takes the version; it is not a decision. The decisions are in docs/DECISIONS.md.

## Held own table row (K296, KF-23)

The kit fills the viewer's own table row (`tr[data-sk-own]`) as one box, the card's wash over the list ground, as the row's `box-shadow`. A `background` the game gives that `tr` lies under the fill and is no longer seen; the game gives the look as `--sk-own-shadow`, which the kit puts on top.

| Game       | Where                                                                                           | What it moves                                                                                                                                                                                                                                                   |
| ---------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mini Games | `apps/web/src/round/result.css:245-247` (`.round-you`, `background: var(--sk-color-active-bg)`) | The highlight is a `background` of the `tr`: it moves to `--sk-own-shadow: inset 0 0 0 100vmax var(--sk-color-active-bg);` (an inset colour; a translucent colour lies over the kit's fill). Its `font-weight` stays. Check the standings at 1279 x 663 at 1.5. |

The kit's `background-color` of the row (`--sk-list-ground`, `!important`) already hid a game's `background-color` on this row; only the shadow shows now. A game whose own row is not a `tr` changes nothing here.

## Crash screen (K299)

The kit has the screen a page shows when it broke: `CrashScreen` (the window, the heading "Something went wrong", one sentence, one "Reload" button, an optional `foot`) and `CrashBoundary` (the error boundary that shows it and gives the error to `onError`). A game that has its own crash screen deletes it, and its stylesheet, in the same change; nothing old stays beside it.

| Game       | Where                                                                                                                                                           | What it moves                                                                                                                                                                                                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mini Games | `apps/web/src/shell/RootErrorBoundary.tsx` and `crashScreen.css` (O219: `.crash-screen`, `data-testid="crash-screen"`, its own `min-height: 100vh` and colours) | The class component becomes `<CrashBoundary onError={(error) => reportPageError('render', error)} foot={<BuildBadge />}>` around the root, and the file and its stylesheet are deleted. The kit's alert carries the same `data-testid="crash-screen"`, the same heading, sentence and button, so a test that reads them stays. |

A game that shows the screen for something a boundary cannot catch (an event handler, a promise) renders `CrashScreen` itself. The boundary stands above everything that can throw, the theme and shell included; the screen needs only the kit's stylesheets and the body's ground.
