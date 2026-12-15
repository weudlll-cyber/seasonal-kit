/**
 * @file   src/testing/probeWhole.ts
 * @brief  How many of a selector's elements the reader sees whole (`wholeCount`).
 *
 * Responsibility: in-page functions ./probe runs, each given ./probeBase's helpers (`b`):
 *                 `wholeItems` (since v0.38.0) counts how many of a selector's elements are wholly in
 *                 sight, in the window and in every box around them, and (since v0.40.0) covered by
 *                 nothing: no part painted over a corner or the middle, and no sticky `::before` or
 *                 `::after` of a scrolling box over them (the kit's own "More below", a
 *                 `.sk-scroll-box`'s `::after`, is none, since v0.47.0). A part that takes no pointer
 *                 (`pointer-events: none`) covers like any other (since v0.41.0): it takes one while
 *                 the count is made (`takeAllPointers`). With `leading` (since v0.41.0) the answer is
 *                 how many of the first items are whole, up to the first that is not.
 *                 Like ./probeBase they are put into the page as source text.
 * Depends on:     ./probeBase (types)
 * Source:         ./probeRules, moved here unchanged (v0.64.0).
 */
import type { Base, Rect } from './probeBase.js';
declare function stickyStrip(b: Base, box: Element, pseudo: string): Rect | null;
declare function underSign(b: Base, el: Element, seen: Rect): boolean;
declare function paintedOver(el: Element, box: Rect): boolean;
declare function takeAllPointers(b: Base): () => void;
declare function isWhole(b: Base, el: Element): boolean;
declare function wholeItems(b: Base, selector: string, leading?: boolean): number;
export declare const WHOLE: {
    stickyStrip: typeof stickyStrip;
    underSign: typeof underSign;
    paintedOver: typeof paintedOver;
    takeAllPointers: typeof takeAllPointers;
    isWhole: typeof isWhole;
    wholeItems: typeof wholeItems;
};
export type Whole = typeof WHOLE;
export {};
