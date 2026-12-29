/**
 * @file   src/fit.ts
 * @brief  Fitting a screen to the space it has: its scale `--fit`, and the games' floors (prototype "simple fit").
 *
 * Responsibility: a screen (its root) names its fixed parts (`[data-sk-fit-fixed]`, else all its children; ./fitMeasure
 *                 measures them on both axes, the tighter deciding). The space they have is the nearest box that clips
 *                 or scrolls, or the root's own box (`self`). `settle` (./fitSettle) finds the largest scale at which
 *                 the screen fits: below 1 never under the floor, above 1 up to the ceiling (`grow`, on by default).
 *                 It sets it on the root as the CSS custom property `--fit`, which the screen's sizes multiply, each
 *                 with its own readable floor and, above 1, its cap (../css/fit.css), and as `data-sk-fit-scale`.
 *                 A fit changes only what the screen's sizes multiply by `--fit`: never the root font, a pointer
 *                 target (44 px at every scale) or a size a game wrote in px.
 *                 `watchFit` fits once before the first paint and again, in the next frame, when the box's size, the
 *                 page's content, the visual viewport, the style sheets, the root font size or the fonts change, and
 *                 on the document's `sk-refit` event. A size the fitting itself gave the box is no reason to fit
 *                 again: the box's size is noted as the fitting leaves it. The root carries `data-sk-fit-pending`
 *                 (./refit `FIT_PENDING`, K281) from the call for a fitting until the last fitting of the chain has
 *                 run: the one signal that a fit has settled, which the testing tools wait for.
 *                 `FLOORS` holds the floors and the ceiling: one set for every game (K14).
 *                 tests/fit-floors.test.ts keeps ../css/fit.css equal to it.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`, `settle`, the
 *                 measuring, the effect's watching, without React; its scale floor and 24/22 px); the 14 px and
 *                 44 px from seasonal-bingo-royale apps/web/src/minTextSize.test.ts at a43209a.
 * Spec:           Mini Games DECISIONS O111; Bingo docs/concepts/fit-audit.md; kit DECISIONS K14
 */

import { releaseGrid } from './fitGrow.js';
import { retractFit } from './fitPage.js';
import { clearFit, trackScroll } from './fitScroll.js';
import { settle } from './fitSettle.js';
import { DRAW_EVENT, FIT_PENDING, REFIT_EVENT, refitted, whenFonts } from './refit.js';
import { watchView } from './viewMarks.js';

// The one set for every game (K14): the smallest scale 0.6, the ceiling 1.5 (K158), and the least CSS px at a 16 px
// root font of each kind of size: 14 px text, 24 px display values, 22 px rows, 44 px touch targets on a phone
// (24 px in a dense list, K117) and 14 px badges. tests/fit-floors.test.ts keeps ../css/fit.css equal to it.
export const FLOORS = {
  scale: 0.6,
  ceiling: 1.5,
  text: 14,
  display: 24,
  row: 22,
  target: 44,
  badge: 14,
};

// The box the screen's fixed parts must fit: the root itself when it clips or scrolls, else the nearest such ancestor.
export function boxOf(root: HTMLElement): HTMLElement {
  for (let e: HTMLElement | null = root; e !== null; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.overflowY !== 'visible' && s.overflowY !== '') return e;
  }
  return document.documentElement;
}

export interface FitOptions {
  // Grow a screen above 1, up to the ceiling, where it has room. On by default; `false` keeps the scale at 1 at most.
  readonly grow?: boolean;
}

// Fits in a row that a drawing's new least height may ask for.
const MOST_DRAWN = 3;

const sizeOf = (box: HTMLElement): string =>
  `${String(box.clientWidth)}x${String(box.clientHeight)}`;

// What a fitted screen listens to, each with the call it makes; returns the stop.
function listen(
  box: HTMLElement,
  call: { redo: () => void; drawing: () => void; resized: () => void },
): () => void {
  const { redo, drawing, resized } = call;
  const live = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resized);
  live?.observe(box);
  // The page's content and its style sheets.
  const changes = new MutationObserver(redo);
  for (const part of [document.body, document.head]) {
    changes.observe(part, { childList: true, subtree: true, characterData: true });
  }
  window.visualViewport?.addEventListener('resize', resized);
  document.addEventListener(REFIT_EVENT, redo);
  box.addEventListener(DRAW_EVENT, drawing);
  const stopFonts = whenFonts(redo);
  return () => {
    stopFonts();
    live?.disconnect();
    changes.disconnect();
    window.visualViewport?.removeEventListener('resize', resized);
    document.removeEventListener(REFIT_EVENT, redo);
    box.removeEventListener(DRAW_EVENT, drawing);
  };
}

// Fits the screen now and again on each new size of its box, a change of the page's content, the visual viewport,
// the style sheets, the root font and the fonts. Returns the stop. `self`: the root fills a height of its own, so its
// own box is the one to fit.
export function watchFit(root: HTMLElement, self = false, options: FitOptions = {}): () => void {
  const { scale: floor, ceiling: top } = FLOORS;
  const ceiling = options.grow === false ? 1 : top;
  // A mark of a fitting that was not stopped would make the root its own box.
  clearFit(root, root);
  const box = self ? root : boxOf(root);
  let frame = 0;
  let last = '';
  const run = (): void => {
    frame = 0;
    settle(root, box, floor, ceiling);
    // The scroll boxes and drawing boxes look again before anything is painted (./refit).
    refitted(root, box);
    last = sizeOf(box);
    // Done where that look asked for no fitting of its own: the mark stays while one is on its way (K281).
    if (frame === 0) root.removeAttribute(FIT_PENDING);
  };
  let alive = true;
  const later = (): void => {
    if (!alive || frame !== 0) return;
    frame = requestAnimationFrame(run);
    root.setAttribute(FIT_PENDING, '');
  };
  // A drawing's new least height may answer every fit with another: only a few fits in a row come of it.
  let drawn = 0;
  const redo = (): void => {
    drawn = 0;
    later();
  };
  const drawing = (): void => {
    if (drawn < MOST_DRAWN) later();
    drawn += 1;
  };
  // The box's own new size: not an echo of the last fitting's.
  const resized = (): void => {
    if (sizeOf(box) !== last) redo();
  };
  // Where the box is scrolled is noted from the first fitting on (./fitScroll).
  const untrack = trackScroll(box);
  let started = false;
  // Only a change of the view or of a mark fits again: a resize that brings a scroll bar is no news (./viewMarks).
  const stopView = watchView((_view, changed) => {
    if (started && changed) later();
  });
  run();
  started = true;
  const hear = listen(box, { redo, drawing, resized });
  return () => {
    alive = false;
    untrack();
    cancelAnimationFrame(frame);
    root.removeAttribute(FIT_PENDING);
    stopView();
    hear();
    clearFit(root, box);
    releaseGrid(root);
    retractFit(root);
  };
}
