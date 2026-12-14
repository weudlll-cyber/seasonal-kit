/**
 * @file   src/fitSettle.ts
 * @brief  One fitting of a screen: the largest scale at which its fixed parts fit (K168).
 *
 * Responsibility: `settle(root, box, floor, ceiling)` sets `--fit` on the root and returns it: 1 where the parts fit, below 1 (never under the floor) where they
 *                 do not, and, with a ceiling above 1 (`grow`, since v0.58.0), up to it where there
 *                 is room. The result is the largest scale on a fixed grid (a hundredth, anchored
 *                 at the floor or at 1) at which the parts fit, found by halving between a scale
 *                 that fits and one that does not; so it depends on the box and the screen only,
 *                 never on the way the search went, and a larger box never settles on a smaller
 *                 scale (since v0.60.2, K168: the result used to be within 1 % of the largest, and
 *                 where it fell inside that depended on the first guess). Since v0.64.0 (K180) the
 *                 search starts at the last fitting's scale (./fitMemory), at 1 only for a new
 *                 screen: where nothing became smaller and it still fits, nothing is written at all
 *                 (no restyle, no skipped frame); else it steps out from there. `nextScale` is a
 *                 guess below 1. Marks the root `data-sk-fit` (./fitScroll), sets `data-sk-fit-scale` and
 *                 publishes its scale for the bars beside it (./fitPage).
 *                 Used by ./fit `watchFit`.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`,
 *                 `settle`), moved here from ./fit in v0.60.2.
 */
import { measure, ROUNDING_PX, type Fitting } from './fitMeasure.js';
import { announceFit, publishFit } from './fitPage.js';
import { growGrid } from './fitGrow.js';
import { forget, keep, recall, type Recalled } from './fitMemory.js';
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
// (their growth changes the room, so each tried scale is published too). The page first: it reads
// the box's size, and after `--fit` that read would restyle the screen once more.
function setScale(root: HTMLElement, box: HTMLElement, scale: number): void {
  publishFit(root, box, scale);
  root.style.setProperty('--fit', String(scale));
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
// taken as fitting and `high` as not (the caller knows it). `first` is the first scale tried; where
// it is `near` the answer, the search steps out from it in doubling steps before it halves. Neither
// changes what is found, only how many scales are tried: two, where `first` is right.
interface Bounds {
  readonly low: number;
  readonly high: number;
  readonly first: number;
  readonly near: boolean;
}

function largestFitting(fits: (scale: number) => boolean, bounds: Bounds): number {
  const { low, high, first, near } = bounds;
  const at = (k: number): number => rounded(low + k * GRID);
  let [fit, over] = [0, Math.round((high - low) / GRID)];
  let next = (first - low) / GRID + 1e-9;
  for (let step = 1; over - fit > 1; step *= 2) {
    const k = Math.min(over - 1, Math.max(fit + 1, Math.floor(next)));
    const held = fits(at(k));
    if (held) fit = k;
    else over = k;
    next = held ? k + step : k - step;
    if (!near || next <= fit || next >= over) next = (fit + over) / 2;
  }
  return at(fit);
}

// One measurement at the scale the root has, or at one that is set first.
type Probe = (scale?: number) => Fitting;

const fitting =
  (probe: Probe) =>
  (scale: number): boolean => {
    const { used, room } = probe(scale);
    return fitsIn(used, room);
  };

// The scale of a fitting: the search starts where the last one ended (./fitMemory), else at 1.
function search(probe: Probe, last: Recalled | null, floor: number, ceiling: number): number {
  const from = last?.scale ?? 1;
  const { used, room } = probe(last === null ? from : undefined);
  if (fitsIn(used, room)) {
    // Nothing is smaller than when this scale was the largest: it still is, and nothing is written.
    if (from >= ceiling || last?.holds(used, ceiling) === true) return Math.min(from, ceiling);
    // A new screen: where its parts grow with the scale, about to fill the room. Nothing to
    // measure (a box not shown) takes the ceiling: 0 of 0 is no number.
    const filling = used > 0 ? (from * room) / used : ceiling;
    const predicted = Math.min(ceiling, Math.max(from + GRID, filling));
    const first = last === null ? predicted : from + GRID;
    return largestFitting(fitting(probe), { low: from, high: ceiling + GRID, first, near: true });
  }
  if (from <= floor) return floor;
  // Where the parts shrink with the scale, about in proportion to it.
  const guess = from <= 1 ? nextScale(from, used, room, floor) : (from * room) / used;
  return largestFitting(fitting(probe), { low: floor, high: from, first: guess, near: true });
}

// One fitting: the largest scale between the floor and the ceiling at which the parts fit. A floor
// and a ceiling of 1 mean a screen that never changes: nothing is measured for it.
export function settle(root: HTMLElement, box: HTMLElement, floor: number, ceiling = 1): number {
  const probe: Probe = (scale) => {
    if (scale !== undefined) setScale(root, box, scale);
    return measure(root, box);
  };
  // A new fitting starts clean: no mark of the last one, no scrollbar in the box's size.
  clearFit(root, box);
  growGrid(root, box);
  const changes = floor < 1 || ceiling > 1;
  const scale = changes ? search(probe, recall(root, box), floor, ceiling) : 1;
  setScale(root, box, scale);
  root.dataset['skFitScale'] = String(scale);
  const last = measure(root, box);
  markFit(root, box, overflows(last));
  if (overflows(last) || !changes) forget(root);
  else keep(root, box, { scale, used: last.used, ceiling });
  announceFit();
  return scale;
}
