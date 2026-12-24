/**
 * @file   src/leastRows.ts
 * @brief  A list's least height in whole rows, as a `min-height` only (prototype "simple fit").
 *
 * Responsibility: `watchLeastRows(part, rows)` keeps `part`'s `min-height` at what shows the first `rows` lines of
 *                 its list: the part's height around its scroll box (`.sk-scroll-box`, or the part itself) plus those
 *                 lines as they are (cards side by side are one line; a line of two lines of text is as high as it is;
 *                 heading rows count with what they head, not as lines; a sticky row, the viewer's own, is no row to
 *                 count). Fewer rows give the height of those there are. It measures again after a resize, new
 *                 content, a font and at every scale the fit reads (`LEAST_ASK`, ./fitMeasure), and puts the part's own
 *                 `min-height` back when stopped. Nothing else: no strip, no pinned copy, no give-way step.
 * Depends on:     ./fitScroll, ./refit
 * Used by:        ./react/useLeastRows, ./react/ScrollBox
 * Source:         Seasonal Cases packages/ui/src/pending/useLeastRows.ts and Mini Games
 *                 packages/ui/src/useRowsFloor.ts (2026-12-17), reduced.
 */
import { LEAST, LEAST_ASK } from './fitScroll.js';
import { afterFit, DRAW_EVENT } from './refit.js';

const ROWS = '[data-sk-row], li, tbody tr, [role="row"]';

// The list's rows that count: no head rows, no row inside a row, no sticky one.
const rowsOf = (box: Element): HTMLElement[] =>
  [...box.querySelectorAll<HTMLElement>(ROWS)].filter(
    (row) =>
      row.parentElement?.closest(ROWS) == null &&
      row.closest('thead') === null &&
      row.dataset['skRow'] !== 'head' &&
      getComputedStyle(row).position !== 'sticky',
  );

// The tops of the lines the rects lie on, in order.
const linesOf = (rects: readonly DOMRect[]): number[] =>
  [...new Set(rects.map((rect) => Math.round(rect.top)))].sort((a, b) => a - b);

// The least height, in px; null without a row laid out.
function leastOf(part: HTMLElement, box: HTMLElement, rows: number): number | null {
  const rects = rowsOf(box)
    .map((row) => row.getBoundingClientRect())
    .filter((rect) => rect.height > 0);
  const lines = linesOf(rects);
  const last = lines[Math.min(rows, lines.length) - 1];
  if (last === undefined) return null;
  const end = Math.max(...rects.filter((r) => Math.round(r.top) <= last).map((r) => r.bottom));
  const shown = end - box.getBoundingClientRect().top + box.scrollTop;
  return Math.ceil(part.offsetHeight - box.offsetHeight + shown);
}

export function watchLeastRows(part: HTMLElement, rows: number): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  const before = part.style.minHeight;
  let frame = 0;
  const boxOf = (): HTMLElement =>
    part.matches('.sk-scroll-box')
      ? part
      : (part.querySelector<HTMLElement>('.sk-scroll-box') ?? part);
  // True where the least height grew.
  const take = (): boolean => {
    const box = boxOf();
    // A measure leaves the box where it found it.
    const at = box.scrollTop;
    part.style.minHeight = before;
    const least = leastOf(part, box, rows);
    if (least === null) return false;
    const grew = least > Number.parseFloat(part.getAttribute(LEAST) ?? '0') + 1;
    part.setAttribute(LEAST, String(least));
    part.style.minHeight = `${String(least)}px`;
    if (box.scrollTop !== at) box.scrollTop = at;
    return grew;
  };
  const measure = (): void => {
    frame = 0;
    // What the fit listens for (./fit): a least height is no size or content it would hear of.
    if (take()) part.dispatchEvent(new Event(DRAW_EVENT, { bubbles: true }));
  };
  const later = (): void => {
    if (frame === 0) frame = requestAnimationFrame(measure);
  };
  part.addEventListener(LEAST_ASK, take);
  measure();
  const size = new ResizeObserver(later);
  size.observe(part);
  for (const child of boxOf().children) size.observe(child);
  const content = new MutationObserver(later);
  content.observe(part, { childList: true, subtree: true, characterData: true });
  const unfit = afterFit(part, later);
  return () => {
    cancelAnimationFrame(frame);
    part.removeEventListener(LEAST_ASK, take);
    size.disconnect();
    content.disconnect();
    unfit();
    part.style.minHeight = before;
    part.removeAttribute(LEAST);
  };
}
