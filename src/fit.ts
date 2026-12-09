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
 *                 when asked (`afterFonts`, since v0.12.0), once web fonts have loaded, in the
 *                 next frame, never inside the observer's own delivery, so nothing loops.
 *                 Since v0.60.0 (K168) a fit is never one pixel over its box (1 px is kept back,
 *                 ./fitMeasure `ROUNDING_PX`), it fits again on every notification of ./viewMarks
 *                 (load, resize, `sk-root-font`, a change of the root font size), it marks the root
 *                 `data-sk-fit="fit"` or, at its floor and still over, `"scroll"` (./fitScroll: the
 *                 box scrolls as a whole), and it publishes its scale for the bars beside it
 *                 (./fitPage).
 *                 `FIT_FLOORS` holds each game's floors and ceiling: one set for every game, with no
 *                 value of a game's own (the owner, 2026-11-30, DECISIONS K14); the lookup by game
 *                 stays, so callers need no change. tests/fit-floors.test.ts keeps the entries equal and
 *                 ../css/fit.css equal to them. `MIN_POINTER_TARGET` is the 24 px every pointer
 *                 target keeps in every game (WCAG 2.5.8, K33).
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`,
 *                 `settle`, the measuring, the effect's watching, without React; its scale floor
 *                 and 24/22 px); the 14 px and 44 px from seasonal-bingo-royale
 *                 apps/web/src/minTextSize.test.ts at a43209a.
 * Spec:           Mini Games DECISIONS O111; Bingo docs/concepts/fit-audit.md; kit DECISIONS K14
 */

import { measure, ROUNDING_PX, type Fitting } from './fitMeasure.js';
import { announceFit, publishFit, retractFit } from './fitPage.js';
import { clearFit, markFit } from './fitScroll.js';
import { watchView } from './viewMarks.js';

export type FitGame = 'mini-games' | 'bingo' | 'seasonal-party' | 'cases';

// WCAG 2.5.8 (AA): every pointer target in every game is at least 24 × 24 CSS px, or has that
// much room around it (DECISIONS K33, since v0.11.0). The 44 px touch-target floor below stays;
// this is the least any target anywhere may be. ../css/fit.css has it as `--sk-min-target`; the
// showcase's axe run checks it (`target-size`).
export const MIN_POINTER_TARGET = 24;

export interface FitFloors {
  // The smallest scale; 1 means the game's screens never shrink.
  readonly scale: number;
  // The largest scale (since v0.58.0); 1 means they never grow.
  readonly ceiling: number;
  // CSS px at a 16 px root font, each the least its kind of size may become. A larger root font
  // raises text, display, row and badge in proportion (../css/fit.css writes them in rem too,
  // since v0.42.0); the target stays its px at every root font (since v0.42.1).
  readonly text: number;
  readonly display: number;
  readonly row: number;
  // A touch target on a phone.
  readonly target: number;
  // A count on a button's corner (the bar's unread badge).
  readonly badge: number;
}

// The one set (the owner, 2026-11-30, K14): 14 px text, 24 px display values, 22 px rows, 44 px
// touch targets (24 px in a dense list, K117), 14 px badges, and the scale 0.6 (2026-11-28). The
// ceiling, 1.5 (K158, v0.58.0), is one value for every game: a 1920x950 window is 1.32 times a
// 1280x720 one by height, so 1.5 leaves room for wider windows without a screen ever growing past
// what its text caps (../css/fit.css) allow.
const FLOORS: FitFloors = {
  scale: 0.6,
  ceiling: 1.5,
  text: 14,
  display: 24,
  row: 22,
  target: 44,
  badge: 14,
};

export const FIT_FLOORS: Readonly<Record<FitGame, FitFloors>> = {
  'mini-games': FLOORS,
  bingo: FLOORS,
  'seasonal-party': FLOORS,
  cases: FLOORS,
};

// The passes of one fitting after the first measurement: each halves the gap left.
const PASSES = 7;

// Tolerances, all from Mini Games' useFit.ts (866df03), named since v0.10.1:
// - ROUNDING_PX (./fitMeasure, since v0.60.0, K168): the room kept back. Fitting means at most this
//   much less than the box, so the content is never one pixel over it. It used to be 0.5 px over.
// - UNDER_BY: how far below the proportional scale the first guess stays, so it lands inside
//   rather than on the edge.
const UNDER_BY = 0.005;
// - SCALE_STEP: scales are kept to three decimals (a 1000th), finer than a pixel at any size.
const SCALE_STEP = 1000;
// - CLOSE_ENOUGH: the search stops once the largest fitting and the smallest failing scale are
//   within 1 % (a few pixels at most).
const CLOSE_ENOUGH = 0.01;

const rounded = (scale: number): number => Math.round(scale * SCALE_STEP) / SCALE_STEP;

// Whether the fixed parts fit: within the room less the rounding, or, with no room at all (a
// test's DOM), taking none.
const fitsIn = (used: number, room: number): boolean => used <= Math.max(room - ROUNDING_PX, 0);

// The scale on the root and, where the root fills the page, on the page for the bars beside it
// (their growth changes the room, so each tried scale is published too).
function setScale(root: HTMLElement, box: HTMLElement, scale: number): void {
  root.style.setProperty('--fit', String(scale));
  publishFit(root, box, scale);
}

// Whether the content is over the box at all, by the box's own size, not the margin of `fitsIn`:
// only a screen that is still over at its floor scrolls (K168).
const overflows = ({ used, room }: Fitting): boolean => room > 0 && used > room;

// The next scale from one measurement: the fixed parts took `used` pixels of `room` at the
// scale `current`; they shrink about in proportion, so the largest scale ≤ 1 that fits, a
// little under it to stay inside (never below the floor). Already fitting: `current` stays.
export function nextScale(current: number, used: number, room: number, floor: number): number {
  if (fitsIn(used, room) || used <= 0 || room <= 0) return current;
  const next = Math.min(1, (current * room) / used) - UNDER_BY;
  return Math.max(floor, rounded(next));
}

// The box the screen's fixed parts must fit: the root itself when it clips or scrolls, else
// the nearest such ancestor.
export function boxOf(root: HTMLElement): HTMLElement {
  for (let e: HTMLElement | null = root; e !== null; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.overflowY !== 'visible' && s.overflowY !== '') return e;
  }
  return document.documentElement;
}

// One fitting, from 1 every time. Without room at 1: a proportional first guess, then halving the
// gap between the largest scale found to fit and the smallest found not to, so the result is the
// largest that fits (within 1 %) also where some sizes do not shrink. With room at 1 and a ceiling
// above it (`grow`, since v0.58.0): the ceiling if that fits, else the same halving between 1 and
// the ceiling. At most nine measurements.
export function settle(root: HTMLElement, box: HTMLElement, floor: number, ceiling = 1): number {
  const fits = (scale: number): boolean => {
    setScale(root, box, scale);
    const { used, room } = measure(root, box);
    return fitsIn(used, room);
  };
  // A new fitting starts clean: no mark of the last one, no scrollbar in the box's size.
  clearFit(root, box);
  let scale = 1;
  // A floor and a ceiling of 1 mean a screen that never changes: nothing is measured for it.
  if (floor < 1 || ceiling > 1) {
    if (fits(1)) {
      scale = ceiling > 1 ? largestFitting(fits, 1, ceiling) : 1;
    } else if (floor < 1) {
      const first = measure(root, box);
      scale = largestFitting(fits, floor, 1, nextScale(1, first.used, first.room, floor));
    }
  }
  setScale(root, box, scale);
  root.dataset['skFitScale'] = String(scale);
  markFit(root, box, overflows(measure(root, box)));
  announceFit();
  return scale;
}

// The largest scale in [low, high] at which `fits` holds, to within 1 %, where `low` is known to
// fit (an assumption of the shrinking search: the floor is taken as fitting) and `high` is tried
// first (the ceiling when growing) unless a first guess is given.
function largestFitting(
  fits: (scale: number) => boolean,
  low: number,
  high: number,
  first?: number,
): number {
  // Growing: the whole range fits when its top does; a first guess is the shrinking search's.
  if (first === undefined && fits(high)) return high;
  let [fit, over] = [low, high];
  let guess = first ?? rounded((low + high) / 2);
  for (let pass = 0; pass < PASSES && over - fit > CLOSE_ENOUGH; pass += 1) {
    if (fits(guess)) fit = guess;
    else over = guess;
    guess = rounded((fit + over) / 2);
  }
  return fit;
}

const sizeOf = (box: HTMLElement): string =>
  `${String(box.clientWidth)}x${String(box.clientHeight)}`;

export interface FitOptions {
  // Fit again once web fonts have loaded (`document.fonts` `loadingdone`, and `fonts.ready` for
  // the load already under way), since text set in a late font changes height without the
  // box's size changing (a WebKit wrap 32 px over the card, Mini Games T404). Off by default:
  // a game that names nothing is fitted exactly as before (since v0.12.0).
  readonly afterFonts?: boolean;
  // Grow a screen above 1, up to the ceiling, where it has room (since v0.58.0). On by default,
  // since every game asked for it; `false` keeps the scale at 1 at most, as before.
  readonly grow?: boolean;
}

// Fits the screen now and again on each new size of its box or of the visual viewport (a
// phone's keyboard), and, with `afterFonts`, once web fonts have loaded; the scale's own change
// of the root's height is not watched. Returns the stop. `self`: the root fills a height of its
// own, so its own box is the one to fit.
export function watchFit(
  root: HTMLElement,
  game: FitGame,
  self = false,
  options: FitOptions = {},
): () => void {
  const { scale: floor, ceiling: top } = FIT_FLOORS[game];
  const ceiling = options.grow === false ? 1 : top;
  // A mark of a fitting that was not stopped would make the root its own box.
  clearFit(root, root);
  const box = self ? root : boxOf(root);
  let frame = 0;
  let live = true;
  // Always in the next frame, never inside the observer's or the font set's own delivery.
  const later = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      settle(root, box, floor, ceiling);
    });
  };
  // The same marks and notifications as the layout's (./viewMarks): the first fitting measures the
  // page in its view, and a change of the root font size fits again (K168). The first call of the
  // listener is the watch's own start.
  let started = false;
  const stopView = watchView(() => {
    if (started) later();
  });
  settle(root, box, floor, ceiling);
  started = true;
  let size = sizeOf(box);
  const resized = (): void => {
    const now = sizeOf(box);
    if (now === size) return;
    size = now;
    later();
  };
  // Browsers only; a test's DOM may have no ResizeObserver.
  const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resized);
  watch?.observe(box);
  window.visualViewport?.addEventListener('resize', resized);
  // Undefined in a DOM without a font set; a late font changes the text, not the box's size, so
  // this fits again whatever the size is.
  const fonts: FontFaceSet | undefined = options.afterFonts === true ? document.fonts : undefined;
  fonts?.addEventListener('loadingdone', later);
  void fonts?.ready.then(() => {
    if (live) later();
  });
  return () => {
    live = false;
    cancelAnimationFrame(frame);
    watch?.disconnect();
    window.visualViewport?.removeEventListener('resize', resized);
    fonts?.removeEventListener('loadingdone', later);
    stopView();
    clearFit(root, box);
    retractFit(root);
  };
}
