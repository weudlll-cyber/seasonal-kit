/**
 * @file   src/fitSettle.ts
 * @brief  One fitting of a screen: the largest scale at which its content fits (prototype "simple fit").
 *
 * Responsibility: `settle(root, box, floor, ceiling)` sets `--fit` on the root and returns it. The screen is read
 *                 with every list as low as its least rows (`reading` "least", ../css/fit.css) for a scale up to
 *                 1, and with every list whole (`reading` "whole") above 1: a screen shrinks until the least rows
 *                 fit (the rest of a list scrolls in its box) and grows only while everything is shown (the growth
 *                 cap). The scale is the largest on a grid of a hundredth, between the floor and the ceiling, at
 *                 which that content fits the box. One reading at 1 gives the first guess (the parts shrink or
 *                 grow about in proportion to the scale); the answer is then found by halving between a scale that
 *                 fits and one that does not, so it depends on the screen and the box only, never on the way it
 *                 was reached. Where the content is still over at the floor, the screen scrolls as a whole
 *                 (`data-sk-fit="scroll"`) and its lists show every row. Marks the root `data-sk-fit` and `data-sk-fit-floor`, sets
 *                 `data-sk-fit-scale` (before the first reading: the fitted text sizes follow it) and publishes
 *                 its scale for the bars beside it (./fitPage).
 * Used by:        ./fit `watchFit`
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111), reduced to its search.
 */
import { limitOf, measure, type Fitting } from './fitMeasure.js';
import { announceFit, publishFit } from './fitPage.js';
import { growGrid } from './fitGrow.js';
import { forgetFollowed } from './fitParts.js';
import { clearFit, markFit, markFloor, reading } from './fitScroll.js';

// Scales are kept to a hundredth: a few pixels at most.
const GRID = 0.01;
// How many halvings the search takes: a range of 0.5 is under 0.004 wide after seven.
const HALVINGS = 7;

const rounded = (scale: number): number => Math.round(scale / GRID) * GRID;

// Whether the content fits: within the room, with the rounding of its axis (./fitMeasure `limitOf`).
const fitsIn = (f: Fitting): boolean => f.used <= limitOf(f);

// Whether the content is over the box by its own size, not the margin of `fitsIn`.
const overflows = ({ used, room, collapsed }: Fitting): boolean =>
  collapsed === true || (room > 0 && used > room);

// The scale on the root and, where the root fills the page, on the page for the bars beside it.
function setScale(root: HTMLElement, box: HTMLElement, scale: number): void {
  publishFit(root, box, scale);
  root.style.setProperty('--fit', String(scale));
  // The four text sizes follow `--fit` only on a root with its mark (../css/fit.css): the first reading has it too.
  root.dataset['skFitScale'] = String(scale);
}

// The nearest scale to `used` of `room` at `current`: parts take about in proportion to the scale.
export function nextScale(current: number, used: number, room: number, floor: number): number {
  if (used <= 0 || room <= 0 || used <= room) return current;
  return Math.max(floor, rounded(Math.min(1, (current * room) / used)));
}

// The largest scale between `fit` (taken as fitting) and `over` (taken as not) at which the screen fits.
function largestFitting(probe: (scale: number) => Fitting, fit: number, over: number): number {
  let [low, high] = [fit, over];
  for (let i = 0; i < HALVINGS && high - low > GRID * 1.5; i += 1) {
    const middle = rounded((low + high) / 2);
    if (middle <= low || middle >= high) break;
    if (fitsIn(probe(middle))) low = middle;
    else high = middle;
  }
  return low;
}

// The scale of a fitting: up to the ceiling where the screen fits at 1, down to the floor where it does not.
function search(probe: (scale: number) => Fitting, floor: number, ceiling: number): number {
  const first = probe(1);
  if (fitsIn(first)) {
    if (ceiling <= 1) return 1;
    return fitsIn(probe(ceiling)) ? ceiling : largestFitting(probe, 1, ceiling);
  }
  if (floor >= 1) return floor;
  const guess = nextScale(1, first.used, first.room, floor);
  // The guess is the answer where the parts shrink in proportion, so it bounds the search from both sides.
  if (guess <= floor) return floor;
  return fitsIn(probe(guess))
    ? largestFitting(probe, guess, 1)
    : largestFitting(probe, floor, guess);
}

// One fitting: the largest scale between the floor and the ceiling at which the content fits. A floor and a
// ceiling of 1 mean a screen that never changes: nothing is measured for it.
export function settle(root: HTMLElement, box: HTMLElement, floor: number, ceiling = 1): number {
  // A new fitting starts clean: no mark of the last one, no scrollbar in the box's size.
  clearFit(root, box);
  forgetFollowed(box);
  growGrid(root, box);
  const changes = floor < 1 || ceiling > 1;
  const probe = (scale: number): Fitting => {
    setScale(root, box, scale);
    // Shrinking counts the least rows of the lists, growing needs all of their rows.
    reading(root, scale > 1 ? 'whole' : 'least');
    return measure(root, box);
  };
  const scale = changes ? search(probe, floor, ceiling) : 1;
  setScale(root, box, scale);
  const atFloor = changes && scale <= floor;
  markFloor(root, atFloor);
  // At the floor with the least rows still over the box, the screen scrolls as a whole (lists show every row).
  reading(root, 'least');
  const over = atFloor && overflows(measure(root, box));
  reading(root, null);
  markFit(root, box, over);
  announceFit();
  return scale;
}
