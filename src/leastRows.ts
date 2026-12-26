/**
 * @file   src/leastRows.ts
 * @brief  A list's least height in whole rows, as a `min-height` only (prototype "simple fit").
 *
 * Responsibility: `watchLeastRows(part, rows)` keeps `part`'s `min-height` at what shows the first `rows` lines of
 *                 its list: the part's height around its scroll box (`.sk-scroll-box`, or the part itself) plus those
 *                 lines as they are (cards side by side are one line; a line of two lines of text is as high as it is;
 *                 heading rows count with what they head, not as lines; a sticky row, the viewer's own, is no row to
 *                 count). Fewer rows give the height of those there are. It measures again after a resize, new
 *                 content, a font and at every scale the fit reads (`renewLeast`, ./fitMeasure: every part of a screen
 *                 in steps that only read or only write, each over all parts (where the boxes are scrolled, all set
 *                 back, all read, all set, the scroll put back), so the screen is laid out three times however many
 *                 lists it has), and puts the part's own `min-height` back when stopped. Nothing else: no strip, no pinned copy, no give-way step.
 * Depends on:     ./fitScroll, ./placingRows (the rows' selector), ./px, ./refit
 * Used by:        ./react/useLeastRows, ./react/ScrollBox
 * Source:         Seasonal Cases packages/ui/src/pending/useLeastRows.ts and Mini Games
 *                 packages/ui/src/useRowsFloor.ts (2026-12-17), reduced.
 */
import { READING, scrollOf, trackScroll } from './fitScroll.js';
import { PLACING_ROWS } from './placingRows.js';
import { px } from './px.js';
import { afterFit, DRAW_EVENT } from './refit.js';

// The least height in px a part was last given, as a mark: the fit reads it to see whether a list's least grew.
const LEAST = 'data-sk-least';
// A growth of the least height below this is noise (a rounding), not a change the fit must hear of.
const NOISE_PX = 1;

// Whether a row counts: no head row, no row inside a row, no sticky one. The cheap tests first: the style is read
// only of a row that is laid out.
const counts = (row: HTMLElement): boolean =>
  row.parentElement?.closest(PLACING_ROWS) == null &&
  row.closest('thead') === null &&
  row.dataset['skRow'] !== 'head' &&
  getComputedStyle(row).position !== 'sticky';

// The rects of the first `rows` lines of the list's rows, read in order and no further: a list of 400 tiles is read
// down to the first row past the lines wanted (K260; the whole list was read at every scale the fit tried, and a
// board of 400 tiles held the main thread for seconds). Rows that are not laid out are left out.
function firstLines(box: Element, rows: number): DOMRect[] {
  const found: DOMRect[] = [];
  const tops = new Set<number>();
  for (const row of box.querySelectorAll<HTMLElement>(PLACING_ROWS)) {
    const rect = row.getBoundingClientRect();
    if (rect.height <= 0 || !counts(row)) continue;
    // A row on a line below the last wanted one ends the reading.
    if (tops.size >= rows && !tops.has(Math.round(rect.top))) break;
    tops.add(Math.round(rect.top));
    found.push(rect);
  }
  return found;
}

// The least height, in px; null without a row laid out.
function leastOf(part: HTMLElement, box: HTMLElement, rows: number): number | null {
  const rects = firstLines(box, rows);
  const lines = [...new Set(rects.map((rect) => Math.round(rect.top)))].sort((x, y) => x - y);
  const last = lines[Math.min(rows, lines.length) - 1];
  if (last === undefined) return null;
  const end = Math.max(...rects.filter((r) => Math.round(r.top) <= last).map((r) => r.bottom));
  const shown = end - box.getBoundingClientRect().top + box.scrollTop;
  return Math.ceil(part.offsetHeight - box.offsetHeight + shown);
}

// The steps of one measure of a part, each of them reads or writes only, so many parts can take each step together: save
// where the box is scrolled, put the part's own height back, read the lines, set the least height, put the scroll back.
interface Steps {
  readonly save: () => void;
  readonly reset: () => void;
  readonly read: () => number | null;
  // True where the least height grew.
  readonly apply: (least: number | null) => boolean;
  readonly restore: () => void;
}

// The parts being watched: the fit renews them all at once, so many lists cost three layouts, not three each.
const watched = new Map<HTMLElement, Steps>();

// One measure of every step by itself over all parts: reads together, writes together, so a layout is forced once per
// step and not once per part (a read after a write lays the screen out again: 400 tiles, ten milliseconds each).
function renew(steps: readonly Steps[]): boolean[] {
  for (const step of steps) step.save();
  for (const step of steps) step.reset();
  const read = steps.map((step) => step.read());
  const grew = steps.map((step, i) => step.apply(read[i] ?? null));
  for (const step of steps) step.restore();
  return grew;
}

// Renews the least height of every watched part in the root, at the scale the fit is reading.
export function renewLeast(root: Element): void {
  renew([...watched].filter(([part]) => root.contains(part)).map(([, steps]) => steps));
}

// The steps of a part: it leaves the box where it found it, and the fit's reading of the lists as it was: the part
// around the box is taken as it stands with the box filling what it leaves (a list read at no height would count the
// part's stretch as its own chrome).
function stepsOf(part: HTMLElement, rows: number, boxOf: () => HTMLElement, before: string): Steps {
  let at = 0;
  let reading: [Element, string] | null = null;
  return {
    save: () => {
      at = scrollOf(boxOf());
      const held = part.closest(`[${READING}]`);
      reading = held === null ? null : [held, held.getAttribute(READING) ?? ''];
    },
    reset: () => {
      reading?.[0].removeAttribute(READING);
      part.style.minHeight = before;
    },
    read: () => leastOf(part, boxOf(), rows),
    apply: (least) => {
      if (reading !== null) reading[0].setAttribute(READING, reading[1]);
      if (least === null) return false;
      const grew = least > px(part.getAttribute(LEAST) ?? '0') + NOISE_PX;
      part.setAttribute(LEAST, String(least));
      part.style.minHeight = `${String(least)}px`;
      return grew;
    },
    // A box at its start stays there whatever its height: only a scrolled one is looked at (a read after the writes).
    restore: () => {
      const box = boxOf();
      if (at > 0 && box.scrollTop !== at) box.scrollTop = at;
    },
  };
}

export function watchLeastRows(part: HTMLElement, rows: number): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  const before = part.style.minHeight;
  let frame = 0;
  const boxOf = (): HTMLElement =>
    part.matches('.sk-scroll-box')
      ? part
      : (part.querySelector<HTMLElement>('.sk-scroll-box') ?? part);
  const steps = stepsOf(part, rows, boxOf, before);
  const take = (): boolean => renew([steps])[0] === true;
  const measure = (): void => {
    frame = 0;
    // What the fit listens for (./fit): a least height is no size or content it would hear of.
    if (take()) part.dispatchEvent(new Event(DRAW_EVENT, { bubbles: true }));
  };
  const later = (): void => {
    if (frame === 0) frame = requestAnimationFrame(measure);
  };
  watched.set(part, steps);
  const untrack = trackScroll(boxOf());
  measure();
  const size = new ResizeObserver(later);
  size.observe(part);
  // The box, not each of its rows: a list of 400 tiles has 400 sizes that change with every scale the fit tries.
  size.observe(boxOf());
  const content = new MutationObserver(later);
  content.observe(part, { childList: true, subtree: true, characterData: true });
  const unfit = afterFit(part, later);
  return () => {
    cancelAnimationFrame(frame);
    untrack();
    watched.delete(part);
    size.disconnect();
    content.disconnect();
    unfit();
    part.style.minHeight = before;
    part.removeAttribute(LEAST);
  };
}
