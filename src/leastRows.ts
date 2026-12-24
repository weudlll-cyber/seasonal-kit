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
 *                 in three steps, all set back, all read, all set, so the screen is laid out twice however many lists
 *                 it has), and puts the part's own `min-height` back when stopped. Nothing else: no strip, no pinned copy, no give-way step.
 * Depends on:     ./fitScroll, ./refit
 * Used by:        ./react/useLeastRows, ./react/ScrollBox
 * Source:         Seasonal Cases packages/ui/src/pending/useLeastRows.ts and Mini Games
 *                 packages/ui/src/useRowsFloor.ts (2026-12-17), reduced.
 */
import { LEAST, READING } from './fitScroll.js';
import { afterFit, DRAW_EVENT } from './refit.js';

const ROWS = '[data-sk-row], li, tbody tr, [role="row"]';

// Whether a row counts: no head row, no row inside a row, no sticky one. The cheap tests first: the style is read
// only of a row that is laid out.
const counts = (row: HTMLElement): boolean =>
  row.parentElement?.closest(ROWS) == null &&
  row.closest('thead') === null &&
  row.dataset['skRow'] !== 'head' &&
  getComputedStyle(row).position !== 'sticky';

// The rects of the first `rows` lines of the list's rows, read in order and no further: a list of 400 tiles is read
// down to the first row past the lines wanted (K260; the whole list was read at every scale the fit tried, and a
// board of 400 tiles held the main thread for seconds). Rows that are not laid out are left out.
function firstLines(box: Element, rows: number): DOMRect[] {
  const found: DOMRect[] = [];
  const tops = new Set<number>();
  for (const row of box.querySelectorAll<HTMLElement>(ROWS)) {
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

// The three steps of one measure of a part: put its own height back, read the lines, set the least height.
interface Steps {
  readonly reset: () => void;
  readonly read: () => number | null;
  // True where the least height grew.
  readonly apply: (least: number | null) => boolean;
}

// The parts being watched: the fit renews them all at once, so many lists cost two layouts, not two each.
const watched = new Map<HTMLElement, Steps>();

// Renews the least height of every watched part in the root, at the scale the fit is reading.
export function renewLeast(root: Element): void {
  const mine = [...watched].filter(([part]) => root.contains(part));
  for (const [, steps] of mine) steps.reset();
  const read = mine.map(([, steps]) => steps.read());
  for (const [i, [, steps]] of mine.entries()) steps.apply(read[i] ?? null);
}

// The steps of a part: it leaves the box where it found it, and the fit's reading of the lists as it was: the part
// around the box is taken as it stands with the box filling what it leaves (a list read at no height would count the
// part's stretch as its own chrome).
function stepsOf(part: HTMLElement, rows: number, boxOf: () => HTMLElement): Steps {
  const before = part.style.minHeight;
  let at = 0;
  let reading: [Element, string] | null = null;
  return {
    reset: () => {
      at = boxOf().scrollTop;
      const held = part.closest(`[${READING}]`);
      reading = held === null ? null : [held, held.getAttribute(READING) ?? ''];
      held?.removeAttribute(READING);
      part.style.minHeight = before;
    },
    read: () => leastOf(part, boxOf(), rows),
    apply: (least) => {
      if (reading !== null) reading[0].setAttribute(READING, reading[1]);
      if (least === null) return false;
      const grew = least > Number.parseFloat(part.getAttribute(LEAST) ?? '0') + 1;
      part.setAttribute(LEAST, String(least));
      part.style.minHeight = `${String(least)}px`;
      const box = boxOf();
      if (box.scrollTop !== at) box.scrollTop = at;
      return grew;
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
  const steps = stepsOf(part, rows, boxOf);
  const take = (): boolean => {
    steps.reset();
    return steps.apply(steps.read());
  };
  const measure = (): void => {
    frame = 0;
    // What the fit listens for (./fit): a least height is no size or content it would hear of.
    if (take()) part.dispatchEvent(new Event(DRAW_EVENT, { bubbles: true }));
  };
  const later = (): void => {
    if (frame === 0) frame = requestAnimationFrame(measure);
  };
  watched.set(part, steps);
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
    watched.delete(part);
    size.disconnect();
    content.disconnect();
    unfit();
    part.style.minHeight = before;
    part.removeAttribute(LEAST);
  };
}
