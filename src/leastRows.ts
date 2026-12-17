/**
 * @file   src/leastRows.ts
 * @brief  A list's least height in whole rows: its chrome, its first rows and, where more follow, the strip
 *         (v0.65.0).
 *
 * Responsibility: `watchLeastRows(part, rows)` keeps `part`'s `min-height` at what shows the first `rows`
 *                 lines of its list whole: the part's height around its scroll box (`.sk-scroll-box`, or the
 *                 part itself), those lines as they are (cards side by side are one line; a line of two
 *                 lines of text is as high as it is; heading rows count with what they head, not as lines)
 *                 and, where more follow, the "More below" strip. Measured from the rows, without what
 *                 ./wholeRowsRoom gave them. The fit reads it as any least height. It measures again after
 *                 a resize, new content and a fit, in the next frame, and puts the part's own `min-height`
 *                 back when stopped. Fewer rows give the height of those there are.
 * Depends on:     ./refit, ./wholeRowsRoom
 * Used by:        ./react/useLeastRows, ./react/ScrollBox
 * Source:         Seasonal Cases packages/ui/src/pending/useLeastRows.ts and Mini Games
 *                 packages/ui/src/useRowsFloor.ts (2026-12-17), one kit part for both.
 */
import { afterFit } from './refit.js';
import { liftRoom } from './wholeRowsRoom.js';

const ROWS = '[data-sk-row], li, tbody tr, [role="row"]';

const px = (value: string): number => Number.parseFloat(value) || 0;

// The list's rows that count: no head rows, no row inside a row.
const rowsOf = (box: Element): HTMLElement[] =>
  [...box.querySelectorAll<HTMLElement>(ROWS)].filter(
    (row) =>
      row.parentElement?.closest(ROWS) == null &&
      row.closest('thead') === null &&
      row.dataset['skRow'] !== 'head',
  );

// The least height, in px; null without a row laid out.
function leastOf(part: HTMLElement, box: HTMLElement, rows: number): number | null {
  const found = rowsOf(box)
    .map((row) => row.getBoundingClientRect())
    .filter((rect) => rect.height > 0);
  const lines = [...new Set(found.map((rect) => Math.round(rect.top)))].sort((a, b) => a - b);
  const last = lines[Math.min(rows, lines.length) - 1];
  if (last === undefined) return null;
  const end = Math.max(...found.filter((r) => Math.round(r.top) <= last).map((r) => r.bottom));
  const shown = end - box.getBoundingClientRect().top + box.scrollTop;
  const more = lines.length > rows;
  const strip = more ? px(getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height')) : 0;
  return Math.ceil(part.offsetHeight - box.offsetHeight + shown + strip);
}

export function watchLeastRows(part: HTMLElement, rows: number): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  const before = part.style.minHeight;
  let frame = 0;
  const boxOf = (): HTMLElement =>
    part.matches('.sk-scroll-box')
      ? part
      : (part.querySelector<HTMLElement>('.sk-scroll-box') ?? part);
  const measure = (): void => {
    frame = 0;
    const box = boxOf();
    part.style.minHeight = before;
    const again = liftRoom(box);
    const least = leastOf(part, box, rows);
    again();
    if (least !== null) part.style.minHeight = `${String(least)}px`;
  };
  const later = (): void => {
    if (frame === 0) frame = requestAnimationFrame(measure);
  };
  measure();
  const size = new ResizeObserver(later);
  size.observe(part);
  for (const child of boxOf().children) size.observe(child);
  const content = new MutationObserver(later);
  content.observe(part, { childList: true, subtree: true, characterData: true });
  const unfit = afterFit(part, later);
  return () => {
    cancelAnimationFrame(frame);
    size.disconnect();
    content.disconnect();
    unfit();
    part.style.minHeight = before;
  };
}
