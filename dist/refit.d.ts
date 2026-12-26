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
export declare const DRAW_EVENT = "sk-draw";
export declare const REFIT_EVENT = "sk-refit";
export declare function afterFit(box: Element, redo: () => void): () => void;
export declare function refitted(root: Element, box: Element): void;
