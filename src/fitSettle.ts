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
 *                 (no restyle, no skipped frame); else it steps out from there. Since v0.64.1 (K184)
 *                 the next scale tried is where the line through two measurements crosses the limit
 *                 (`crossing`), and the scale the search ends on is not measured a second time:
 *                 fewer scales tried and fewer layouts of the whole screen, the same scale found.
 *                 `nextScale` is a guess below 1. Marks the root `data-sk-fit` (./fitScroll), sets `data-sk-fit-scale` and
 *                 publishes its scale for the bars beside it (./fitPage). Since v0.64.2 it also sets
 *                 `data-sk-fit-floor` while the scale stands at its floor and the screen was shrunk. A game
 *                 may change the screen by that mark, so every scale is tried without it, and the floor's
 *                 result is measured again with it: what `data-sk-fit` says is the screen as it is shown
 *                 (since v0.64.4). A floor's result is never remembered, whatever that second look says:
 *                 the floor is often a passing state of a loading screen, and its scale, started from
 *                 again, would stand once that has passed (since v0.64.5). Since v0.66.1 a screen that
 *                 ended there is tried at the floor first, and searched as before where it fits there.
 *                 A screen still over at its floor gives its lists' least heights their first row only
 *                 (./leastRows, v0.66.2).
 *                 Used by ./fit `watchFit`.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`,
 *                 `settle`), moved here from ./fit in v0.60.2.
 */
import { limitOf, measure, type Fitting } from './fitMeasure.js';
import { announceFit, publishFit } from './fitPage.js';
import { growGrid } from './fitGrow.js';
import { forgetFollowed } from './fitParts.js';
import { forget, keep, recall, type Recalled } from './fitMemory.js';
import { clearFit, markFit, markFloor, stepLeast } from './fitScroll.js';

// How far below the proportional scale the first guess stays, so it lands inside rather than on
// the edge (Mini Games' useFit.ts, 866df03).
const UNDER_BY = 0.005;
// Scales are kept to three decimals (a 1000th), finer than a pixel at any size.
const SCALE_STEP = 1000;
// The grid of results: a hundredth, a few pixels at most.
const GRID = 0.01;

const rounded = (scale: number): number => Math.round(scale * SCALE_STEP) / SCALE_STEP;

// Whether the fixed parts fit: within the room, with the rounding of its axis (./fitMeasure
// `limitOf`, K168), or, with no room at all (a test's DOM), taking none.
const fitsIn = (f: Fitting): boolean => f.used <= limitOf(f);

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
  if (fitsIn({ used, room }) || used <= 0 || room <= 0) return current;
  const next = Math.min(1, (current * room) / used) - UNDER_BY;
  return Math.max(floor, rounded(next));
}

// The largest scale of the grid `low + k * 0.01` below `high` at which the parts fit, where `low` is
// taken as fitting and `high` as not (the caller knows it). `first` is the first scale tried; where
// it is `near` the answer, the search steps out from it in doubling steps before it halves. `lowUsed`
// and `highUsed` are what the parts took at those two, where that is known (NaN where not). None of
// it changes what is found, only how many scales are tried: two, where `first` is right.
interface Bounds {
  readonly low: number;
  readonly high: number;
  readonly first: number;
  readonly near: boolean;
  readonly lowUsed: number;
  readonly highUsed: number;
}

// What the search knows of one scale of the grid: its index, and what the parts took there.
interface Edge {
  readonly k: number;
  readonly used: number;
}

// Where the parts would take just `limit` (since v0.64.1): they grow about in line with the scale, a
// part that does not shrink adding a constant. The line runs through the measurements at the two ends
// of what is left, where both are known, else through the two nearest to the limit. Where the parts take
// no more at the larger of the two, the line never reaches the limit: it is infinitely far up where they
// fit, down where they do not. Null with fewer than two measurements.
function crossing(known: readonly Edge[], left: { fit: number; over: number }, limit: number) {
  const ends = [left.fit, left.over].map((k) => known.find((edge) => edge.k === k));
  const nearest = [...known].sort((p, q) => Math.abs(p.used - limit) - Math.abs(q.used - limit));
  const [a, b] = ends.every((edge) => edge !== undefined) ? ends : nearest;
  if (a === undefined || b === undefined) return null;
  const slope = (b.used - a.used) / (b.k - a.k);
  if (!(slope > 0)) return a.used <= limit ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  return a.k + (limit - a.used) / slope + 1e-9;
}

// One measurement at the scale the root has, or at one that is set first.
type Probe = (scale?: number) => Fitting;

// The search ends when the two are one step apart. The next scale is, in the order of what is known:
// where the two measurements cross the limit; one step further the way the last one went, while that
// stays in between (where `near`); else the middle. Where three crossings did not halve what was left,
// the search halves from then on, so no function of the scale can make it slow.
function largestFitting(probe: Probe, bounds: Bounds): number {
  const { low, high, first, near } = bounds;
  const at = (k: number): number => rounded(low + k * GRID);
  let [fit, over] = [0, Math.round((high - low) / GRID)];
  const known: Edge[] = [
    { k: 0, used: bounds.lowUsed },
    { k: over, used: bounds.highUsed },
  ].filter((edge) => !Number.isNaN(edge.used));
  let next = (first - low) / GRID + 1e-9;
  // How many crossings did not halve what was left.
  let slow = 0;
  let guessed = false;
  for (let step = 1; over - fit > 1; step *= 2) {
    const k = Math.min(over - 1, Math.max(fit + 1, Math.floor(next)));
    const width = over - fit;
    const reading = probe(at(k));
    const held = fitsIn(reading);
    known.push({ k, used: reading.used });
    if (held) fit = k;
    else over = k;
    if (guessed && over - fit > width / 2) slow += 1;
    const crosses = slow < 3 ? crossing(known, { fit, over }, limitOf(reading)) : null;
    guessed = crosses !== null;
    next = crosses ?? (held ? k + step : k - step);
    if (crosses === null && (!near || next <= fit || next >= over)) next = (fit + over) / 2;
  }
  return at(fit);
}

// The screens whose last fitting ended at the floor (since v0.66.1). Not a remembered result: only
// which scale is tried first.
const floored = new WeakSet<HTMLElement>();

// Whether a screen that ended at its floor is still over there: then the floor is the answer after
// one scale, as the search takes the floor for it anyway. Where the box takes its height from its
// content, nothing ever fits by the pixel kept back, and every refit walked the whole grid down to the
// floor (a phone stage of Cases: ten layouts of 2000 elements a refit).
const stillFloored = (probe: Probe, root: HTMLElement, floor: number): boolean =>
  floored.has(root) && !fitsIn(probe(floor));

// The floor's mark on the screen, and whether the next fitting tries the floor first.
function noteFloor(root: HTMLElement, atFloor: boolean): void {
  markFloor(root, atFloor);
  floored[atFloor ? 'add' : 'delete'](root);
}

// Whether the screen is over as it is shown. At its floor it may change by the mark, so it is measured
// again; still over there, its lists' least heights give way to their first row (v0.66.2) and it is
// measured once more. The scale stays: the next fitting starts from the full least heights again.
function shownOver(root: HTMLElement, box: HTMLElement, atFloor: boolean, last: Fitting): boolean {
  if (!atFloor) return overflows(last);
  if (!overflows(measure(root, box))) return false;
  stepLeast(root, true);
  return overflows(measure(root, box));
}

// The scale of a fitting: the search starts where the last one ended (./fitMemory), at 1 for a new screen.
// (v0.64.1 tried the scale the box last settled on for a new screen: the same screen then came out a
// hundredth larger or smaller in 2 of 170 looks, as the size it takes is not quite smooth in the scale.
// A scale at rest does not depend on what the box held before.)
function search(probe: Probe, last: Recalled | null, floor: number, ceiling: number): number {
  const from = last?.scale ?? 1;
  const first = probe(last === null ? from : undefined);
  const { used, room } = first;
  if (fitsIn(first)) {
    // Nothing is smaller than when this scale was the largest: it still is, and nothing is written.
    if (from >= ceiling || last?.holds(first, ceiling) === true) return Math.min(from, ceiling);
    // A new screen: where its parts grow with the scale, about to fill the room. Nothing to
    // measure (a box not shown) takes the ceiling: 0 of 0 is no number.
    const filling = used > 0 ? (from * room) / used : ceiling;
    const predicted = Math.min(ceiling, Math.max(from + GRID, filling));
    const tried = last === null ? predicted : from + GRID;
    const above = { low: from, high: ceiling + GRID, first: tried, near: true };
    return largestFitting(probe, { ...above, lowUsed: used, highUsed: Number.NaN });
  }
  if (from <= floor) return floor;
  // Where the parts shrink with the scale, about in proportion to it.
  const guess = from <= 1 ? nextScale(from, used, room, floor) : (from * room) / used;
  const below = { low: floor, high: from, first: guess, near: true };
  return largestFitting(probe, { ...below, lowUsed: Number.NaN, highUsed: used });
}

// One fitting: the largest scale between the floor and the ceiling at which the parts fit. A floor
// and a ceiling of 1 mean a screen that never changes: nothing is measured for it.
export function settle(root: HTMLElement, box: HTMLElement, floor: number, ceiling = 1): number {
  // What each scale measured: nothing but `--fit` changes between a probe and the end, so the scale the
  // search ends on needs no second reading (a layout of the whole screen, v0.64.1).
  const seen = new Map<string, Fitting>();
  const probe: Probe = (scale) => {
    if (scale !== undefined) setScale(root, box, scale);
    const reading = measure(root, box);
    seen.set(root.style.getPropertyValue('--fit'), reading);
    return reading;
  };
  // A new fitting starts clean: no mark of the last one, no scrollbar in the box's size.
  clearFit(root, box);
  forgetFollowed(box);
  growGrid(root, box);
  const changes = floor < 1 || ceiling > 1;
  const run = (from: Recalled | null): { scale: number; last: Fitting } => {
    let scale = 1;
    if (changes) {
      scale = stillFloored(probe, root, floor) ? floor : search(probe, from, floor, ceiling);
    }
    setScale(root, box, scale);
    return { scale, last: seen.get(root.style.getPropertyValue('--fit')) ?? measure(root, box) };
  };
  const memory = changes ? recall(root, box) : null;
  let fitted = run(memory);
  // A search that began at the scale of the last fitting and ends on a screen that does not fit is
  // searched again as a fresh one would be: whatever the last scale and the window's order led to,
  // the result is the one a load of this window gives (v0.64.2, Mini Games' Mind result at 1024 x 600).
  if (memory !== null && overflows(fitted.last)) fitted = run(null);
  const { scale, last } = fitted;
  // Written only when it differs: a look that finds the same scale changes nothing a watcher could see.
  if (root.dataset['skFitScale'] !== String(scale)) root.dataset['skFitScale'] = String(scale);
  // At its floor the screen may change by the mark, so it is measured again as it is shown.
  const atFloor = changes && scale <= floor;
  noteFloor(root, atFloor);
  const over = shownOver(root, box, atFloor, last);
  markFit(root, box, over);
  // A floor's result is never remembered: the next fitting searches anew (since v0.64.5).
  if (over || atFloor || !changes) forget(root);
  else keep(root, box, { scale, used: last.used, wide: last.wide === true, ceiling });
  announceFit();
  return scale;
}
