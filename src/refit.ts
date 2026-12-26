/**
 * @file   src/refit.ts
 * @brief  What a scroll box redoes in the same step as a fit, so no frame is painted in between
 *         (v0.64.0).
 *
 * Responsibility: a fit changes row heights and box heights; the "More below" marks
 *                 (./scrollMore) and the heading fold (./foldHeadings) heard of it from their size
 *                 observers only a frame later, so one frame was painted with the sign over half a
 *                 line. `afterFit(box, redo)` puts a box's redo on the list (in the order of the
 *                 calls: the marks before the cut, which reads them) and returns the take-off;
 *                 `refitted(root, box)` runs those of the fitted box, the root and every scroll box
 *                 and drawing box (./drawingBox) and pinned part (./pinFit) in it. ./fit calls it after each
 *                 fitting, never inside an observer's delivery. A
 *                 web font that swaps in changes row heights the same way, so each redo also runs
 *                 when the document's fonts have loaded (`loadingdone`).
 * Used by:        ./fit, ./scrollMore, ./foldHeadings, ./sightWatch, ./leastRows, ./react/useLongWords
 * Source:         new in the kit.
 */
// What a drawing box (./drawingBox) and a list's least rows (./leastRows) tell the fit when a least
// height changes (./fit listens on the fitted box).
export const DRAW_EVENT = 'sk-draw';

// A game or a test asks for one more fitting: `document.dispatchEvent(new Event('sk-refit'))` (v0.66.4,
// HANDBOOK "Asking for a refit"). For a change the fit cannot see, a rule edited through the CSS object
// model (`sheet.insertRule`, `rule.style.setProperty`); a style or link element added, taken away or
// rewritten is seen without it (./fit).
export const REFIT_EVENT = 'sk-refit';

const redone = new WeakMap<Element, Set<() => void>>();

export function afterFit(box: Element, redo: () => void): () => void {
  const list = redone.get(box) ?? new Set();
  redone.set(box, list.add(redo));
  // Undefined in a DOM without a font set (a test's).
  const fonts = (document as { fonts?: FontFaceSet }).fonts;
  fonts?.addEventListener('loadingdone', redo);
  return () => {
    list.delete(redo);
    fonts?.removeEventListener('loadingdone', redo);
  };
}

export function refitted(root: Element, box: Element): void {
  for (const each of new Set([
    box,
    root,
    ...root.querySelectorAll('.sk-scroll-box, [data-sk-draw], [data-sk-pin]'),
  ])) {
    for (const redo of redone.get(each) ?? []) redo();
  }
}
