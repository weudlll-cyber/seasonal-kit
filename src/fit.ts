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
 *                 target (44 px at every scale) or a size a game wrote in px, and never where anything is scrolled:
 *                 the root, each box around it and the page stand where the viewer left them (K320, `keepScrolled`).
 *                 `watchFit` fits once before the first paint and again, in the next frame, when the size of the box, of
 *                 the root or of one of its fixed parts changes, the visual viewport, the root font size or the fonts
 *                 change, and on the document's `sk-refit` event. A change that may have moved no size (a text or a node
 *                 of the page, a style sheet, a `<details>` toggled) asks only for a check: one reading at the settled
 *                 scale against what the last fitting read there (`unchanged`, K320), and a fitting only where it
 *                 differs, so a clock's tick lays the screen out once and fits it never. A size the fitting itself gave
 *                 the parts is no reason to fit again: the sizes are noted as the fitting leaves them. The root carries
 *                 `data-sk-fit-pending` (./refit `FIT_PENDING`, K281) from the call for a fitting until the
 *                 last one of the chain has run: the one signal that a fit has settled, which the testing tools wait for.
 *                 A check does not raise it (K331): it runs in the next frame, fits there where a size moved (and then the
 *                 mark is the fitting's), and the tools look after that rendering; a page whose text changes every few
 *                 hundred ms was otherwise never at rest.
 *                 `FLOORS` holds the floors and the ceiling: one set for every game (K14).
 *                 tests/fit-floors.test.ts keeps ../css/fit.css equal to it.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`, `settle`, the
 *                 measuring, the effect's watching, without React; its scale floor and 24/22 px); the 14 px and
 *                 44 px from seasonal-bingo-royale apps/web/src/minTextSize.test.ts at a43209a.
 * Spec:           Mini Games DECISIONS O111; Bingo docs/concepts/fit-audit.md; kit DECISIONS K14, K320
 */

import { partsOf } from './fitMeasure.js';
import { releaseGrid } from './fitGrow.js';
import { retractFit } from './fitPage.js';
import { clearFit, keepScrolled } from './fitScroll.js';
import { settle, unchanged } from './fitSettle.js';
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

// What the fit asks of itself: `fit` for a change that is known, `check` for one that may have moved no size.
type Ask = 'check' | 'fit';

// The sizes the fit reads, in one string: the box, the root and each fixed part.
const sizesOf = (root: HTMLElement, box: HTMLElement): string =>
  [box, root, ...partsOf(root)]
    .map((e) => {
      const { width, height } = e.getBoundingClientRect();
      return `${String(width)}x${String(height)}`;
    })
    .join(' ');

interface Hearing {
  // The stop.
  readonly stop: () => void;
  // Watches the sizes of the fixed parts as they are now (a part may have come or gone).
  readonly resync: () => void;
}

// What a fitted screen listens to, each with the call it makes.
function listen(
  root: HTMLElement,
  box: HTMLElement,
  call: { redo: () => void; drawing: () => void; resized: () => void; check: () => void },
): Hearing {
  const { redo, drawing, resized, check } = call;
  const live = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resized);
  // The sizes that decide a fit: the box, the root and the fixed parts, not each of their descendants.
  let seen = new Set<Element>();
  const resync = (): void => {
    if (live === null) return;
    const next = new Set<Element>([box, root, ...partsOf(root)]);
    for (const e of seen) if (!next.has(e)) live.unobserve(e);
    for (const e of next) if (!seen.has(e)) live.observe(e);
    seen = next;
  };
  resync();
  // The page's content and its style sheets: news only where a reading differs (K320).
  const changes = new MutationObserver(check);
  for (const part of [document.body, document.head]) {
    changes.observe(part, { childList: true, subtree: true, characterData: true });
  }
  // A `<details>` opened or closed does not bubble; its size shows as a new size of a part, or in the reading.
  document.addEventListener('toggle', check, true);
  window.visualViewport?.addEventListener('resize', resized);
  document.addEventListener(REFIT_EVENT, redo);
  box.addEventListener(DRAW_EVENT, drawing);
  const stopFonts = whenFonts(redo);
  const stop = (): void => {
    stopFonts();
    live?.disconnect();
    changes.disconnect();
    document.removeEventListener('toggle', check, true);
    window.visualViewport?.removeEventListener('resize', resized);
    document.removeEventListener(REFIT_EVENT, redo);
    box.removeEventListener(DRAW_EVENT, drawing);
  };
  return { stop, resync };
}

interface Pace {
  // Asks for a fitting (`fit`) or a check (`check`) in the next frame; a fitting asked for wins over a check.
  readonly ask: (how: Ask) => void;
  // Fits now, before the first paint.
  readonly now: () => void;
  // Whether the sizes the fit reads are not those the last fitting left.
  readonly moved: () => boolean;
  readonly stop: () => void;
}

// When the fit runs: one frame for all that was asked since the last. Every run keeps what was scrolled where it was.
function pace(root: HTMLElement, box: HTMLElement, ceiling: number, after: () => void): Pace {
  let frame = 0;
  // The first fitting is `now`; what is asked after it is a check until a fitting is asked for.
  let wanted: Ask = 'check';
  let last = '';
  let alive = true;
  const work = (how: Ask): void => {
    const putBack = keepScrolled(root);
    try {
      if (how === 'fit' || !unchanged(root, box)) {
        settle(root, box, FLOORS.scale, ceiling);
        // The scroll boxes and drawing boxes look again before anything is painted (./refit).
        refitted(root, box);
      }
    } finally {
      putBack();
    }
    last = sizesOf(root, box);
    after();
    // Done where that look asked for no fitting of its own: the mark stays while one is on its way (K281). A check
    // asked for meanwhile (`wanted` is still `check`) is not a fitting.
    if (wanted !== 'fit') root.removeAttribute(FIT_PENDING);
  };
  const tick = (): void => {
    frame = 0;
    const how = wanted;
    wanted = 'check';
    work(how);
  };
  return {
    ask: (how) => {
      if (!alive) return;
      // The mark says a fitting is on its way. A check is not one: it reads the screen in the next frame, and where it
      // finds a size that moved it fits then and there, in that frame, so the testing tools (which look after the next
      // rendering) never see a check that has asked for a fitting and not yet run it. A page whose text changes all the
      // time asks for a check every few hundred ms and was never at rest (K331, Mini Games' Journey 42).
      if (how === 'fit') {
        wanted = 'fit';
        root.setAttribute(FIT_PENDING, '');
      }
      if (frame !== 0) return;
      frame = requestAnimationFrame(tick);
    },
    now: () => {
      work('fit');
    },
    moved: () => sizesOf(root, box) !== last,
    stop: () => {
      alive = false;
      cancelAnimationFrame(frame);
      root.removeAttribute(FIT_PENDING);
    },
  };
}

// Fits the screen now and again on each new size of its box, root or fixed parts, the visual viewport, the root font and
// the fonts, and checks it on a change of the page's content, style sheets or a toggled `<details>`. Returns the stop.
// `self`: the root fills a height of its own, so its own box is the one to fit.
export function watchFit(root: HTMLElement, self = false, options: FitOptions = {}): () => void {
  const ceiling = options.grow === false ? 1 : FLOORS.ceiling;
  // A mark of a fitting that was not stopped would make the root its own box.
  clearFit(root, root);
  const box = self ? root : boxOf(root);
  let hear: Hearing | null = null;
  const pacer = pace(root, box, ceiling, () => hear?.resync());
  // A drawing's new least height may answer every fit with another: only a few fits in a row come of it.
  let drawn = 0;
  const redo = (): void => {
    drawn = 0;
    pacer.ask('fit');
  };
  const drawing = (): void => {
    if (drawn < MOST_DRAWN) pacer.ask('fit');
    drawn += 1;
  };
  // A new size of the box, the root or a part: not an echo of the last fitting's.
  const resized = (): void => {
    if (pacer.moved()) redo();
  };
  let started = false;
  // Only a change of the view or of a mark fits again: a resize that brings a scroll bar is no news (./viewMarks).
  const stopView = watchView((_view, changed) => {
    if (started && changed) pacer.ask('fit');
  });
  pacer.now();
  started = true;
  hear = listen(root, box, {
    redo,
    drawing,
    resized,
    check: () => {
      pacer.ask('check');
    },
  });
  return () => {
    pacer.stop();
    stopView();
    hear.stop();
    clearFit(root, box);
    releaseGrid(root);
    retractFit(root);
  };
}
