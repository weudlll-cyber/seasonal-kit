# Adoption list for kit v0.70.2 (draft, PR 245; not released)

What each game and the website does to take this version, per finding of the games' step A. Read it with the CHANGELOG
`[Unreleased]`. A finding that the kit could not close says so here, with what was tried and what the game measures next.
Nothing is removed from the kit and no export changes its behaviour for a game that does nothing.

## Per game, in short

| Game       | Changes                                                                                                                                                                      | Deletes |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Bingo      | Nothing for 2, 3 and 4 (the four Panel findings, the compact recap's row pitch and the Podium's seasons are gone on this version). For 1: the six measurements of section 1. | nothing |
| Mini Games | `"sonarjs": ["apps", "packages", "scripts", "tools"]` in `sk-gate.json` and the sonarjs job back in its CI (5); `standIn` for its seed and commitment (6).                   | nothing |
| Cases      | `standIn: [{ key: 'secret', … }]` for `result.secret` (6); its own sonarjs folders if its gate is slow (5).                                                                  | nothing |
| Website    | Nothing.                                                                                                                                                                     | nothing |

## 1. The emblem's raster differs by take order (Bingo; BACKLOG 373)

**Not reproduced in the kit, for the third time; no code changed for it.** Bingo's arena and spectator screens at 1279 x 663
at 1.5 differ between the bench and the live take by the same 1555 px inside the emblem's box (32,15)-(78,55), largest channel
difference 33, with equal box, image size and fit scale, after K361 (two frames after the decode).

**What was tried here** (a scratch spec on the kit's own fitted header, `?screen=fitted`, at 1279 x 663, device scale 1.5,
the emblem an image of 420 x 374 drawn at `calc(var(--sk-bar-scale) * 42px)`, which is 61.734 x 54.969 px there; the spec was
deleted, the numbers are the proof):

- the picture taken by the kit's own path (`waitStill`, then `page.screenshot` with `animations: 'disabled'`), cropped to the
  emblem's box: a fresh browser context twice (control): **0 px** apart;
- take order, as Bingo's: another screen first in the same page (its emblem drawn), then the screen: **0 px** apart from the
  fresh take; a second take on the same page: **0 px**;
- the scale changing under the image: a round trip through another window size (1024 x 500) and back, before the take:
  **0 px**; the emblem inserted by the page before its first paint, so that `--sk-bar-scale` is applied after the image is
  already there: **0 px**;
- the image's format and decode mode: webp, jpeg and png, `decoding` auto, async and sync, the image put in late or before the
  first paint, four fresh contexts each (72 takes): **one picture per format**, no variance at all;
- time after the box was resized (Chromium has drawn a resized image at low quality for a moment before): the picture at
  0, 250, 350, 600 and 1500 ms after a window resize: **one picture**, at every delay.

So with a raster emblem under the kit's own header, the bench path draws it the same in every order and at every moment tried.
What is left is something the kit's showcase does not have and Bingo's screen does.

**What Bingo measures next** (on the failing pair of pictures, nothing to build first; the answer is a Kit finding with the
numbers, or the fault is Bingo's):

1. The two pictures' emblem crop at 1:1 (no scaling in the viewer): is the difference a shift by part of a pixel (an edge
   moved) or a different smoothing (the same edges, softer)? A shift means the box's position is not equal to three decimals:
   print `getBoundingClientRect()` of the `img` (left, top, width, height, without rounding) in both takes.
2. `currentSrc`, `naturalWidth`, `naturalHeight`, `devicePixelRatio`, and `getComputedStyle(img)`: `imageRendering`, `filter`,
   `opacity`, `transform`, `willChange`, `objectFit`, and the same `opacity`, `transform`, `filter` and `willChange` of every
   ancestor up to `body`.
3. `document.getAnimations()` at the moment of the take, with each target: an ancestor in an entry animation (a fade or a
   scale) is painted on its own layer, and `animations: 'disabled'` ends it only for the take.
4. Whether the bench serves the image through a route with another `content-type`, `content-encoding` or a `srcset` than the
   live server: the same bytes at the same size are needed.
5. Whether both runs raster the same way (`--disable-gpu`, the headless mode and the browser build are equal in both runs).
6. The control: the same take twice in fresh contexts (must be 0 px), then bench after live and live after bench.

The kit adds no code for this until a number from 1 to 6 names something the kit does.

## 2. A Panel without a heading (Bingo; BACKLOG 374, K373)

**Decided by the design: the panel is right, the check was wrong.** A panel with no title and no aside draws no head, so it has no head line; its least is the three lines of its body. The kit's own check (`shortBlocks`, `src/testing/probeBlocks.ts`) asked 77 px (head line and three lines) of every panel and now asks 58 px of a panel with no `.sk-panel-head`, 77 px of one with a head. Bingo's four findings (`panel 300x66, least 0x77`) are gone on this version with no change in Bingo's code. A panel squeezed under its three lines is still a finding. Proof: `src/testing/probeBlocks.test.ts`, which fails on v0.70.1.

## 3. A Ranking row at the fit's pitch (Bingo; BACKLOG 375, K374)

**Decided by the design: the game may set a lower pitch on a fitted screen; the block holds the 24 px floor.** The normal row is 36 px; the plain list has a dense pitch of 24 px (K117, K148), which is the least any pointer row keeps. So Bingo's `.interlude--compact { --sk-list-row-height: max(calc(var(--sk-min-target) + var(--w-gap)), calc(1.5 * var(--u))); }` (`widePanels.css:171-173`) is allowed: the row is 31 px and stays so. The kit changed in two places: `css/ranking.css` and `css/podium.css` now take `max(var(--sk-min-target, 24px), var(--sk-list-row-height, 2.25rem))` (a value under 24 px is cut up to 24), and `shortBlocks` asks a ranking or a podium for 24 px. Bingo's new Sweep finding (`ranking 300x31, least 0x36`) is gone on this version. **What Bingo changes: nothing**, and the fit has no other part to shrink for this. Proof: `src/testing/probeBlocks.test.ts` (31 px passes, 20 px is a finding) and `tests/game-options-css.test.ts`, failing on v0.70.1.

## 4. A Podium's season in the rows form (Bingo; BACKLOG 376, K375)

**Cause (`css/podium.css`, v0.70.0):** the rule that gives a step its season (`--sk-podium-tone`, with the kit's on-season text) stood inside `@container sk-podium (min-width: 24rem)`, the steps form; at a phone the block is narrower than 24 rem and the steps form is the rows form, so the season was gone; the handbook even said "the rows form is unchanged". **Built:** the rule stands outside the query; in the rows form the place (`.sk-podium-base`) is a chip in the season's colour with the on-season text; the steps form is as before. **What a game changes: nothing**; Bingo's `tone` per place now shows at 390 and 360 px. Showcase form `podium-options-rows` (and `podium-options` at the phone width); proof: `showcase/podium.spec.ts` "a season shows in the rows form", failing on v0.70.1 (the chip's ground was transparent).

## 5. The sonarjs gate's heap (Mini Games; BACKLOG 378, K377)

**Cause, measured:** not the files pattern (Mini Games' `eslint-sonarjs.config.js` has the kit's default `files`). `sk-gate` ran `eslint .` with the game's whole `eslint.config.js`, and `strictTypeChecked` with `projectService` builds the type information of every file, its tests and end-to-end specs included, for findings of other rules that the gate discards. Mini Games' `chore/kit-0.70.0` (head `3ef57add`, base `adc83cf8`) in the kit's gate-probe workflow, Node heap 4096 MB: the whole tree (`eslint .`, the default until now) 1 min 51 s, 4.33 GB resident, 52 findings on the head, 50 on the base, 3 new (run 53211738588); only `apps packages scripts tools`, the folders its sonarjs block judges: 52 s, 2.47 GB, the same 52, 50 and 3 (run 53213125113). One more run, with the typed rules switched off for the judged files, took 1 min 5 s and 4.0 GB and lost 12 findings that need type information (40 on the head, run 53212464046): not taken.

**What the kit changed:** `sk-gate.json` takes `sonarjs: [folders]` (`tools/gateSettings.mjs`, `tools/gate.mjs`); the runner gives ESLint those folders in place of `.`; default unchanged (`.`), so a game that changes nothing runs as before. No heap limit was raised. **What Mini Games changes:** adds `"sonarjs": ["apps", "packages", "scripts", "tools"]` to its `sk-gate.json` (the folders its block's `files` cover; the template has it), and puts the sonarjs job back in its CI; its run should then take about a minute and stay under 3 GB. Bingo and Cases do the same with their own folders if their gate is slow. Proof: `tests/gate-settings.test.ts`, the two probe runs above.

## 6. Screens that show a seed, a commitment or a secret can be recorded (Mini Games, Cases; BACKLOG 377, K376)

**Built:** `ScreenRecorder.standIn` (`src/testing/playRecorder.ts`, `src/testing/recordingStandIn.ts`). A game names the fields: `standIn: [{ key: 'seed', reason: 'the round seed on the verify card' }, { key: 'commitment', reason: '…' }]` for Mini Games, `[{ key: 'secret', reason: 'the result\'s secret' }]` for Cases. Every string and number under that key, wherever it stands in the props and the state, is replaced by a stand-in of the same shape before anything is checked or written: 64 hex characters stay 64 hex characters, so the card lays out as it does live. The stand-in is made from the order the values are met, never from the value; the same value is the same stand-in in every recording of the run. **What a game changes:** adds the `standIn` list to its registration (and takes a key out of `notSecret` if it was put there for this). Every key it does not name is checked as before: a secret under another key is still refused by path, and the run still throws once its reports are written. Proof: `src/testing/recordingStandIn.test.ts` (shape, stability, no value in the file, the refusal of an unnamed key). The bench's own check of a recording on the game's side is unchanged.
