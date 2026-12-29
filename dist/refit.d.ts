/**
 * @file   src/refit.ts
 * @brief  What a part redoes in the same step as a fit, and when more fonts have loaded: one list, one listener
 *         (v0.64.0).
 *
 * Responsibility: a fit changes row heights and box heights; what measures them (a list's least rows
 *                 ./leastRows, a drawing's or a pin's sight ./sightWatch, a result's long words
 *                 ./react/useLongWords) heard of it from their size observers only a frame later, so one
 *                 frame was painted with the old measure. `afterFit(box, redo)` puts a box's redo on the
 *                 list and returns the take-off; `refitted(root, box)` runs those of the fitted box, the
 *                 root and every scroll box, drawing box and pinned part in it, in the order of the
 *                 calls. ./fit calls it after each fitting, never inside an observer's delivery.
 *                 A web font that swaps in changes row heights the same way, and that is heard in one
 *                 place: `whenFonts(redo)` calls `redo` once the fonts that are loading have (`ready`) and each
 *                 time more of them have loaded (`loadingdone`), through the one listener this module keeps
 *                 while anyone waits. Each redo of `afterFit` is on it, and so are ./fit's own refit and
 *                 ./react/useLeastRows's placings floor.
 *                 The names of the events the fit and its neighbours send and hear are here too.
 * Used by:        ./fit, ./leastRows, ./sightWatch, ./fitPage, ./viewMarks, ./react/useLongWords,
 *                 ./react/useHeaderFold, ./testing/sweep, ./testing/compareCapture
 * Source:         new in the kit.
 */
export declare const DRAW_EVENT = "sk-draw";
export declare const REFIT_EVENT = "sk-refit";
export declare const PAGE_FIT_EVENT = "sk-fit-page";
export declare const ROOT_FONT_EVENT = "sk-root-font";
export declare const FIT_PENDING = "data-sk-fit-pending";
export declare function whenFonts(redo: () => void): () => void;
export declare function afterFit(box: Element, redo: () => void): () => void;
export declare function refitted(root: Element, box: Element): void;
