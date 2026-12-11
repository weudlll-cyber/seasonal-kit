/**
 * @file   src/fitSettle.ts
 * @brief  One fitting of a screen: the largest scale at which its fixed parts fit (K168).
 *
 * Responsibility: `settle(root, box, floor, ceiling)` sets `--fit` on the root, from 1 every time,
 *                 and returns it: 1 where the parts fit, below 1 (never under the floor) where they
 *                 do not, and, with a ceiling above 1 (`grow`, since v0.58.0), up to it where there
 *                 is room. The result is the largest scale on a fixed grid (a hundredth, anchored
 *                 at the floor or at 1) at which the parts fit, found by halving between a scale
 *                 that fits and one that does not; so it depends on the box and the screen only,
 *                 never on the way the search went, and a larger box never settles on a smaller
 *                 scale (since v0.60.2, K168: the result used to be within 1 % of the largest, and
 *                 where it fell inside that depended on the first guess). `nextScale` is the first
 *                 guess. Marks the root `data-sk-fit` (./fitScroll), sets `data-sk-fit-scale` and
 *                 publishes its scale for the bars beside it (./fitPage). At most nine measurements.
 *                 Used by ./fit `watchFit`.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`,
 *                 `settle`), moved here from ./fit in v0.60.2.
 */
import { measure, ROUNDING_PX, type Fitting } from './fitMeasure.js';
import { announceFit, publishFit } from './fitPage.js';
import { growGrid } from './fitGrow.js';
import { clearFit, markFit } from './fitScroll.js';

// How far below the proportional scale the first guess stays, so it lands inside rather than on
// the edge (Mini Games' useFit.ts, 866df03).
const UNDER_BY = 0.005;
// Scales are kept to three decimals (a 1000th), finer than a pixel at any size.
const SCALE_STEP = 1000;
// The grid of results: a hundredth, a few pixels at most.
const GRID = 0.01;

const rounded = (scale: number): number => Math.round(scale * SCALE_STEP) / SCALE_STEP;

// Whether the fixed parts fit: within the room less the rounding (./fitMeasure `ROUNDING_PX`, K168),
// or, with no room at all (a test's DOM), taking none.
const fitsIn = (used: number, room: number): boolean => used <= Math.max(room - ROUNDING_PX, 0);

// The scale on the root and, where the root fills the page, on the page for the bars beside it
// (their growth changes the room, so each tried scale is published too).
function setScale(root: HTMLElement, box: HTMLElement, scale: number): void {
  root.style.setProperty('--fit', String(scale));
  publishFit(root, box, scale);
}

// Whether the content is over the box at all, by the box's own size, not the margin of `fitsIn`:
// only a screen that is still over at its floor scrolls (K168).
const overflows = ({ used, room, collapsed }: Fitting): boolean =>
  collapsed === true || (room > 0 && used > room);

// The next scale from one measurement: the fixed parts took `used` pixels of `room` at the
// scale `current`; they shrink about in proportion, so the largest scale ≤ 1 that fits, a
// little under it to stay inside (never below the floor). Already fitting: `current` stays.
export function nextScale(current: number, used: number, room: number, floor: number): number {
  if (fitsIn(used, room) || used <= 0 || room <= 0) return current;
  const next = Math.min(1, (current * room) / used) - UNDER_BY;
  return Math.max(floor, rounded(next));
}

// The largest scale of the grid `low + k * 0.01` below `high` at which `fits` holds, where `low` is
// taken as fitting and `high` as not (the caller tried it). A first guess, as a scale, is the first
// one tried; it changes how fast the search is, never what it finds. At most seven tries for the
// 40 or 50 steps of a range.
function largestFitting(
  fits: (scale: number) => boolean,
  low: number,
  high: number,
  first?: number,
): number {
  const at = (k: number): number => rounded(low + k * GRID);
  let [fit, over] = [0, Math.round((high - low) / GRID)];
  let guess = first === undefined ? Math.floor(over / 2) : Math.floor((first - low) / GRID + 1e-9);
  while (over - fit > 1) {
    guess = Math.min(over - 1, Math.max(fit + 1, guess));
    if (fits(at(guess))) fit = guess;
    else over = guess;
    guess = Math.floor((fit + over) / 2);
  }
  return at(fit);
}

// One fitting, from 1 every time: at 1 first. Without room at 1: the search between the floor and 1
// from the proportional guess. With room at 1 and a ceiling above it: the ceiling if that fits, else
// the search between 1 and the ceiling.
export function settle(root: HTMLElement, box: HTMLElement, floor: number, ceiling = 1): number {
  let last: Fitting = { used: 0, room: 0 };
  const fits = (scale: number): boolean => {
    setScale(root, box, scale);
    last = measure(root, box);
    return fitsIn(last.used, last.room);
  };
  // A new fitting starts clean: no mark of the last one, no scrollbar in the box's size.
  clearFit(root, box);
  growGrid(root, box);
  let scale = 1;
  // A floor and a ceiling of 1 mean a screen that never changes: nothing is measured for it.
  if (floor < 1 || ceiling > 1) {
    if (fits(1)) {
      if (ceiling > 1) scale = fits(ceiling) ? ceiling : largestFitting(fits, 1, ceiling);
    } else if (floor < 1) {
      scale = largestFitting(fits, floor, 1, nextScale(1, last.used, last.room, floor));
    }
  }
  setScale(root, box, scale);
  root.dataset['skFitScale'] = String(scale);
  markFit(root, box, overflows(measure(root, box)));
  announceFit();
  return scale;
}
