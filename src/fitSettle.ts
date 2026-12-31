/**
 * @file   src/fitSettle.ts
 * @brief  One fitting of a screen: the largest scale at which its content fits (prototype "simple fit").
 *
 * Responsibility: `settle(root, box, floor, ceiling)` sets `--fit` on the root and returns it. The screen is read
 *                 with every list as low as its least rows (`reading` "least", ../css/fit.css) for a scale up to
 *                 1, and with every list whole (`reading` "whole") above 1: a screen shrinks until the least rows
 *                 fit (the rest of a list scrolls in its box) and grows only while everything is shown (the growth
 *                 cap). The scale is the largest on a grid of a hundredth, between the floor and the ceiling, at
 *                 which that content fits the box. It is found by one search: a reading at the scale the screen was
 *                 settled at (1 at first), then readings aimed at where the content would use exactly its room
 *                 (the parts shrink or grow about in proportion to the scale), kept inside the range still open
 *                 between a scale that fits and one that does not, and the middle of that range where an aim did
 *                 not halve it. The answer depends on the screen and the box only, never on the way it was reached.
 *                 Where the content is still over at the floor, the screen scrolls as a whole
 *                 (`data-sk-fit="scroll"`) and its lists show every row. Marks the root `data-sk-fit` and `data-sk-fit-floor`, sets
 *                 `data-sk-fit-scale` (before the first reading: the fitted text sizes follow it) and publishes
 *                 its scale for the bars beside it (./fitPage). The whole fitting runs with the root marked
 *                 `data-sk-fitting`, inside which no transition runs (../css/fit.css, K286): each reading is the screen at
 *                 that scale, not on its way to it. The lists' least heights (`min-height` of their parts, ./leastRows) are
 *                 renewed at the scale it settled at where its last reading was at another (K293): the state it leaves is
 *                 the state the lists' own watchers would write a frame later, so no later write is a new size.
 * Used by:        ./fit `watchFit`
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111), reduced to its search.
 */
import { limitOf, measure, sameReading, type Fitting } from './fitMeasure.js';
import { announceFit, publishFit } from './fitPage.js';
import { growGrid } from './fitGrow.js';
import { clearFit, fitting, markFit, markFloor, reading, withoutMarks } from './fitScroll.js';
import { renewLeast } from './leastRows.js';

// Scales are kept to a hundredth: a few pixels at most.
const GRID = 0.01;

const rounded = (scale: number): number => Math.round(scale / GRID) * GRID;

// Two scales no more than a grid step and a half apart are one: a step, and the half of it that rounding adds.
const NEAR = GRID * 1.5;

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

// The most readings one search takes. Each reading is a layout of the whole screen; the aim usually needs three to six,
// and a creeping aim is cut off by the midpoint (below), so a range of 0.5 ends in well under 20.
const MAX_READINGS = 20;

const within = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);

// What the search knows: the largest scale that fitted, the smallest that did not, the last two readings, and how many
// aims in a row stayed within a step of the scale just read.
interface Bracket {
  low: number | null;
  high: number | null;
  last: Point | null;
  before: Point | null;
  creeps: number;
  // How wide the range between the two ends was at the reading before, once both are known.
  width: number;
}

// Takes a reading in and says where to read next: the aim, kept inside what is still open between the two ends. An aim
// that stays within a step of the scale just read twice in a row is creeping (a content that does not follow the
// scale, or hardly does, aims at where it already is), and with both ends known an aim that did not halve the range
// since the reading before is stalled: the middle of what is open is read instead, so the search ends as halving
// would, whatever the screen does between two scales.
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
  return aimInside(known, point, span);
}

// Where to read next, with the two ends known so far (an end not found yet is the floor or the ceiling, one step
// beyond: that scale stands for "fits" (below) or "does not fit" (above)).
function aimInside(known: Bracket, point: Point, span: readonly [number, number]): number {
  const [low, high] = [known.low ?? span[0] - GRID, known.high ?? span[1] + GRID];
  const aimed = rounded(aim(point, known.before));
  known.creeps = Math.abs(aimed - point.scale) <= NEAR ? known.creeps + 1 : 0;
  // Both ends known: an aim that did not halve the range since the reading before is followed by its middle.
  const closed = known.low !== null && known.high !== null;
  const stalled = closed && high - low > known.width / 2;
  if (closed) known.width = high - low;
  const middle = known.creeps >= 2 || stalled;
  if (middle) known.creeps = 0;
  return within(middle ? rounded((low + high) / 2) : aimed, low + GRID, high - GRID);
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
  const known: Bracket = {
    low: null,
    high: null,
    last: null,
    before: null,
    creeps: 0,
    width: Infinity,
  };
  let scale = within(rounded(start), floor, ceiling);
  for (let i = 0; i < MAX_READINGS; i += 1) {
    const found = probe(scale);
    const fits = fitsIn(found);
    if (!fits && scale <= floor) return floor;
    if (fits && scale >= ceiling) return ceiling;
    scale = advance(known, { scale, used: found.used, limit: limitOf(found) }, fits, [
      floor,
      ceiling,
    ]);
    if (known.low !== null && known.high !== null && known.high - known.low < NEAR)
      return known.low;
  }
  return known.low ?? floor;
}

// The scale each root was fitted to last: where its next fitting starts.
const settled = new WeakMap<HTMLElement, number>();

// What each root's last fitting read at the scale it settled at (a screen that never changes has none).
const settledReading = new WeakMap<HTMLElement, Fitting>();

// The reading mode of a scale: the least rows of the lists up to 1, every row above it.
const modeOf = (scale: number): 'whole' | 'least' => (scale > 1 ? 'whole' : 'least');

// Whether the screen still reads at its settled scale as it did when the last fitting settled it (K320): the one reading
// that decides whether a change that moved no part's size (a clock's tick, a list's text) is news to the fit. Where it is
// the same, the largest scale that fits is the same, and nothing is laid out again; where it is not, or the screen was not
// fitted yet, the answer is no. The marks of the last fitting are off for the reading, as in a fitting.
export function unchanged(root: HTMLElement, box: HTMLElement): boolean {
  const [scale, before] = [settled.get(root), settledReading.get(root)];
  if (scale === undefined) return false;
  // A screen with nothing to fit (a floor and a ceiling of 1) is measured by no fitting: nothing can be news.
  if (before === undefined) return true;
  fitting(root, true);
  try {
    return withoutMarks(root, box, () => {
      reading(root, modeOf(scale));
      try {
        return sameReading(measure(root, box), before);
      } finally {
        reading(root, null);
      }
    });
  } finally {
    fitting(root, false);
  }
}

// One fitting: the largest scale between the floor and the ceiling at which the content fits. A floor and a
// ceiling of 1 mean a screen that never changes: nothing is measured for it.
export function settle(root: HTMLElement, box: HTMLElement, floor: number, ceiling = 1): number {
  // The whole fitting runs with the transitions inside the root off: each reading is the screen at that scale, not on its
  // way to it (a game's `transition: padding .3s` made every reading the size of the one before, K286).
  fitting(root, true);
  try {
    return fit(root, box, floor, ceiling);
  } finally {
    fitting(root, false);
  }
}

function fit(root: HTMLElement, box: HTMLElement, floor: number, ceiling: number): number {
  // A new fitting starts clean: no mark of the last one, no scrollbar in the box's size.
  clearFit(root, box);
  growGrid(root, box);
  const changes = floor < 1 || ceiling > 1;
  // The scale the last reading was taken at: the lists' least heights stand at that one.
  let probed = Number.NaN;
  const readings = new Map<number, Fitting>();
  const probe = (scale: number): Fitting => {
    probed = scale;
    setScale(root, box, scale);
    // Shrinking counts the least rows of the lists, growing needs all of their rows.
    reading(root, modeOf(scale));
    const read = measure(root, box);
    readings.set(scale, read);
    return read;
  };
  const scale = changes ? search(probe, floor, ceiling, settled.get(root) ?? 1) : 1;
  settled.set(root, scale);
  // What was read at the scale it settled at (the search read it on the way, within a hundredth where it rounded).
  const at = [...readings].find(([read]) => Math.abs(read - scale) < GRID / 2);
  if (at === undefined) settledReading.delete(root);
  else settledReading.set(root, at[1]);
  setScale(root, box, scale);
  // The search ends where it began to look, not always at the last scale it read (it reads the step above the fit last
  // when that is over): a list's least height (`min-height` of a part, ./leastRows) stands at the scale of the last reading
  // and the lists' watchers would write the settled scale's a frame later, a new size for a screen whose box is its own
  // root or that stands in a grid with another fitted root, so each fitting would be answered by another without end
  // (Seasonal Cases' start page, KF-19 and KF-22, K293). The least heights are renewed at the scale the screen settled at.
  if (changes && probed !== scale) renewLeast(root);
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
