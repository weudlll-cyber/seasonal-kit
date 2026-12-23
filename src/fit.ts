/**
 * @file   src/fit.ts
 * @brief  Fitting a screen to the space it has: its scale `--fit`, and the games' floors.
 *
 * Responsibility: a screen (its root) names its fixed parts (`[data-sk-fit-fixed]`, else all its
 *                 children; ./fitMeasure measures them on both axes, the tighter deciding, since
 *                 v0.58.0). The space they have is the nearest box that clips or scrolls, or the
 *                 root's own box (`self`). `settle` finds the largest scale at which the fixed
 *                 parts fit: below 1 never under the game's scale floor, and since v0.58.0 above 1
 *                 up to the ceiling, 1.5 for every game (`grow`, on by default; `grow: false` keeps
 *                 the scale at 1 at most). It sets it on the root as the CSS custom property
 *                 `--fit`, which the screen's sizes multiply, each with its own readable floor and,
 *                 above 1, its cap (../css/fit.css), and as `data-sk-fit-scale` for tests. A fit
 *                 changes only what the screen's sizes multiply by `--fit`: never the root font, a
 *                 pointer target (44 px at every scale) or a size a game wrote in px.
 *                 `watchFit` fits again when the box's size or the visual viewport changes, and,
 *                 once web fonts have loaded, in the
 *                 next frame, never inside the observer's own delivery, so nothing loops; a new size
 *                 that came with a change of the page's content is fitted before the paint (since
 *                 v0.63.0, ./fitFollow). Since v0.64.0 (K180) a fitting starts at the last one's scale
 *                 and writes nothing where that still holds (./fitMemory), and content that grows in a
 *                 box of the same size fits again (a new digit too). Since v0.66.4 it also fits again when
 *                 a style or link element is added, taken away or rewritten, and on the document's
 *                 `sk-refit` event, which a rule edited through the CSS object model needs.
 *                 Since v0.60.0 (K168) a fit is never one pixel over its box (1 px is kept back,
 *                 ./fitMeasure `ROUNDING_PX`), it fits again on every notification of ./viewMarks
 *                 (load, resize, `sk-root-font`, a change of the root font size), it marks the root
 *                 `data-sk-fit="fit"` or, at its floor and still over, `"scroll"` (./fitScroll: the
 *                 box scrolls as a whole), and it publishes its scale for the bars beside it
 *                 (./fitPage).
 *                 Since v0.60.2 the search itself (`settle`, `nextScale`) is ./fitSettle, whose result is
 *                 the largest scale of a fixed grid, and when a notification asks for a new fitting
 *                 (and how often the fit's own echoes may) is ./fitFollow; both are exported from here.
 *                 `FLOORS` holds the floors and the ceiling: one set for every game (the owner, 2026-11-30, DECISIONS
 *                 K14; since v0.67.0 a fit takes no game). tests/fit-floors.test.ts keeps ../css/fit.css equal to it.
 *                 Late fonts always fit again (since v0.67.0;  was an option from v0.12.0).
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`,
 *                 `settle`, the measuring, the effect's watching, without React; its scale floor
 *                 and 24/22 px); the 14 px and 44 px from seasonal-bingo-royale
 *                 apps/web/src/minTextSize.test.ts at a43209a.
 * Spec:           Mini Games DECISIONS O111; Bingo docs/concepts/fit-audit.md; kit DECISIONS K14
 */

import { releaseGrid } from './fitGrow.js';
import { retractFit } from './fitPage.js';
import { follow, type Follow } from './fitFollow.js';
import { spilledOver } from './fitMeasure.js';
import { clearFit, floorOver } from './fitScroll.js';
import { settle } from './fitSettle.js';
import { DRAW_EVENT, REFIT_EVENT, refitted } from './refit.js';
import { watchView } from './viewMarks.js';

export { nextScale, settle } from './fitSettle.js';

// The one set for every game (the owner, 2026-11-30, K14; since v0.67.0 there is no lookup by game): the smallest
// scale 0.6 (2026-11-28), the ceiling 1.5 (K158, v0.58.0: a 1920x950 window is 1.32 times a 1280x720 one by height, so
// 1.5 leaves room for wider windows without a screen growing past what its text caps in ../css/fit.css allow), and
// the least CSS px at a 16 px root font of each kind of size: 14 px text, 24 px display values, 22 px rows, 44 px
// touch targets on a phone (24 px in a dense list, K117) and 14 px badges. A larger root font raises text, display,
// row and badge in proportion (../css/fit.css writes them in rem too); the target stays its px.
// tests/fit-floors.test.ts keeps ../css/fit.css equal to it, and the 24 px every pointer target keeps (WCAG 2.5.8,
// K33; `--sk-min-target`).
export const FLOORS = {
  scale: 0.6,
  ceiling: 1.5,
  text: 14,
  display: 24,
  row: 22,
  target: 44,
  badge: 14,
};

// The box the screen's fixed parts must fit: the root itself when it clips or scrolls, else
// the nearest such ancestor.
export function boxOf(root: HTMLElement): HTMLElement {
  for (let e: HTMLElement | null = root; e !== null; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.overflowY !== 'visible' && s.overflowY !== '') return e;
  }
  return document.documentElement;
}

export interface FitOptions {
  // Grow a screen above 1, up to the ceiling, where it has room (since v0.58.0). On by default,
  // since every game asked for it; `false` keeps the scale at 1 at most.
  readonly grow?: boolean;
}

// Hears what may give the box a new room: its size, a change of the page's content, the visual
// viewport, a change of the stylesheets (or the asking event) and late fonts. Returns
// the stop.
function listen(box: HTMLElement, fitting: Follow): () => void {
  let live = true;
  // Browsers only; a test's DOM may have no ResizeObserver.
  const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fitting.resized);
  watch?.observe(box);
  // A part that appears beside the box is seen here before the paint, and outside any delivery.
  const content =
    typeof MutationObserver === 'undefined' ? null : new MutationObserver(fitting.mutated);
  content?.observe(document.body, { childList: true, subtree: true, characterData: true });
  window.visualViewport?.addEventListener('resize', fitting.viewport);
  // A style or link element added, taken away or rewritten, a sheet turned off or on: a rule can change
  // every size without a size or a word changing (since v0.66.4). Nothing runs in normal play.
  const sheets =
    typeof MutationObserver === 'undefined' ? null : new MutationObserver(fitting.reason);
  sheets?.observe(document.head, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['media', 'disabled', 'href', 'rel'],
  });
  // A rule edited through the CSS object model says nothing: a game or a test asks (./refit REFIT_EVENT).
  document.addEventListener(REFIT_EVENT, fitting.reason);
  // A drawing's least height that changed (./drawingBox): no size or content says it.
  box.addEventListener(DRAW_EVENT, fitting.own);
  // Undefined in a DOM without a font set; a late font changes the text, not the box's size, so
  // this fits again whatever the size is.
  const fonts = document.fonts as FontFaceSet | undefined;
  fonts?.addEventListener('loadingdone', fitting.reason);
  void fonts?.ready.then(() => {
    if (live) fitting.reason();
  });
  return () => {
    live = false;
    watch?.disconnect();
    content?.disconnect();
    sheets?.disconnect();
    window.visualViewport?.removeEventListener('resize', fitting.viewport);
    document.removeEventListener(REFIT_EVENT, fitting.reason);
    box.removeEventListener(DRAW_EVENT, fitting.own);
    fonts?.removeEventListener('loadingdone', fitting.reason);
  };
}

// Fits the screen now and again on each new size of its box or of the visual viewport (a
// phone's keyboard), and once web fonts have loaded. A size the fitting itself
// gave the box is not a reason to fit again, and the echoes of one fitting are bounded (./fitFollow).
// Returns the stop. `self`: the root fills a height of its own, so its own box is the one to fit.
export function watchFit(root: HTMLElement, self = false, options: FitOptions = {}): () => void {
  const { scale: floor, ceiling: top } = FLOORS;
  const ceiling = options.grow === false ? 1 : top;
  // A mark of a fitting that was not stopped would make the root its own box.
  clearFit(root, root);
  const box = self ? root : boxOf(root);
  // A fitting that ends over at its floor is looked at once more (v0.67.0): the lists give way to their first row
  // there, which frees room no size change tells of (the strip's border made one, and with it the fit looked again
  // by accident). The look is the fit's own echo, bounded as any (./fitFollow), and does not ask for another.
  let lookAgain = (): void => undefined;
  let looking = false;
  const fitting = follow(
    box,
    () => {
      const echo = looking;
      looking = false;
      settle(root, box, floor, ceiling);
      // The scroll boxes look again before anything is painted (./refit, since v0.64.0).
      refitted(root, box);
      if (!echo && floorOver(root)) {
        looking = true;
        lookAgain();
      }
    },
    () => spilledOver(root, box),
  );
  lookAgain = fitting.own;
  // The same marks and notifications as the layout's (./viewMarks): the first fitting measures the
  // page in its view, and a change of the root font size fits again (K168). The first call of the
  // listener is the watch's own start.
  let started = false;
  const stopView = watchView(() => {
    if (started) fitting.reason();
  });
  fitting.fit();
  started = true;
  const unheard = listen(box, fitting);
  return () => {
    fitting.cancel();
    unheard();
    stopView();
    clearFit(root, box);
    releaseGrid(root);
    retractFit(root);
  };
}
