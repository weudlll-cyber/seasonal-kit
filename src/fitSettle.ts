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

// The largest scale between `fit` (taken as fitting) and `over` (taken as not) at which the screen fits, by halving.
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

// A reading: what the content used of the room it was allowed at a scale.
interface Point {
  readonly scale: number;
  readonly used: number;
  readonly limit: number;
}

// Where the content would use exactly its room: the line through the last two readings where there are two (the
// parts take a fixed share and a share in proportion to the scale), else in proportion to the scale.
function aim(last: Point, before: Point | null): number {
  if (before !== null && before.used !== last.used) {
    return (
      last.scale +
      ((last.limit - last.used) * (last.scale - before.scale)) / (last.used - before.used)
    );
  }
  return last.used > 0 ? (last.scale * last.limit) / last.used : last.scale;
}

// How many readings the aim gets before the search halves what is left. Each reading is a layout of the whole screen.
const AIMS = 6;

const within = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);

// What the search knows: the largest scale that fitted, the smallest that did not, and the last two readings.
interface Bracket {
  low: number | null;
  high: number | null;
  last: Point | null;
  before: Point | null;
}

// Takes a reading in and says where to read next: the aim, kept inside what is still open between the two ends.
function advance(
  known: Bracket,
  point: Point,
  fits: boolean,
  span: readonly [number, number],
): number {
  const first = known.last === null;
  if (fits) known.low = point.scale;
  else known.high = point.scale;
  [known.before, known.last] = [known.last, point];
  // A screen that fits at its first reading (the scale it was settled at, or 1) is most likely settled there: the step
  // above is read next, and where that is over the answer is known after two readings, not three or four.
  if (first && fits) return rounded(point.scale + GRID);
  return within(
    rounded(aim(point, known.before)),
    known.low === null ? span[0] : known.low + GRID,
    known.high === null ? span[1] : known.high - GRID,
  );
}

// The scale of a fitting: the largest at which the screen fits, up to the ceiling and down to the floor. It starts at
// `start` (the last fitting's scale: a screen that has not changed is settled by two readings, that one and the next
// step up) and aims at the scale that uses exactly the room, from the two readings it has, so a screen of 400 tiles
// is not laid out ten times. The answer is the one halving would give: the largest scale on the grid that fits.
function search(
  probe: (scale: number) => Fitting,
  floor: number,
  ceiling: number,
  start: number,
): number {
  const known: Bracket = { low: null, high: null, last: null, before: null };
  let scale = within(rounded(start), floor, ceiling);
  for (let i = 0; i < AIMS; i += 1) {
    const found = probe(scale);
    const fits = fitsIn(found);
    if (!fits && scale <= floor) return floor;
    if (fits && scale >= ceiling) return ceiling;
    scale = advance(known, { scale, used: found.used, limit: limitOf(found) }, fits, [
      floor,
      ceiling,
    ]);
    if (known.low !== null && known.high !== null && known.high - known.low < GRID * 1.5)
      return known.low;
  }
  // A scale that never failed has the ceiling itself still open: one step above it stands for "not fitting".
  return largestFitting(probe, known.low ?? floor, known.high ?? ceiling + GRID);
}

// The scale each root was fitted to last: where its next fitting starts.
const settled = new WeakMap<HTMLElement, number>();

// One fitting: the largest scale between the floor and the ceiling at which the content fits. A floor and a
// ceiling of 1 mean a screen that never changes: nothing is measured for it.
export function settle(root: HTMLElement, box: HTMLElement, floor: number, ceiling = 1): number {
  // A new fitting starts clean: no mark of the last one, no scrollbar in the box's size.
  clearFit(root, box);
  growGrid(root, box);
  const changes = floor < 1 || ceiling > 1;
  const probe = (scale: number): Fitting => {
    setScale(root, box, scale);
    // Shrinking counts the least rows of the lists, growing needs all of their rows.
    reading(root, scale > 1 ? 'whole' : 'least');
    return measure(root, box);
  };
  const scale = changes ? search(probe, floor, ceiling, settled.get(root) ?? 1) : 1;
  settled.set(root, scale);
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
