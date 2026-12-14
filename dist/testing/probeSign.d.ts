/**
 * @file   src/testing/probeSign.ts
 * @brief  The probe's findings about the "More below" sign (K170, v0.60.4): content under it, and a box
 *         whose outer height depends on it.
 *
 * Responsibility: `signOverlaps(b)` runs in the browser. For each scrolling box the kit marks
 *                 (`data-sk-scrolls="true"`) it takes the sign's box, the box's bottom border (the strip a
 *                 box that scrolls keeps since v0.60.4): a visible element of the box's own content (a
 *                 descendant with text or a picture) painted there is "content under the sign" (G1: 0 px).
 *                 An overlay laid over the box from outside, an open header menu, is not the box's content
 *                 (since v0.63.0). It is worked out from the layout and scrolls nothing (since v0.63.0):
 *                 the strip lies outside the scrollport, which cuts everything in the box's flow at every
 *                 scroll position, so only what is positioned out of that flow is looked at, and it is
 *                 where it is whatever the box is scrolled to.
 *                 `signJumps(b)` flips `data-sk-more` and `data-sk-scrolls` of each such box for a moment
 *                 and reads its outer height: a box that changes height is one whose size depends on the
 *                 sign, which is how a box that follows its content resized on every frame (G2: 0 px).
 *                 The flip can clamp a box scrolled to its end, so every scroll position is put back.
 *                 Put into the page as source text, like ./probe's other parts: they use nothing
 *                 imported.
 * Source:         new in the kit (owner order of 2026-12-11, K170).
 */
import type { Base, Steps } from './probeBase.js';
export declare function signOverlaps(b: Base): Steps<string[]>;
export declare function signJumps(b: Base): Steps<string[]>;
export declare function signWords(b: Base): Steps<string[]>;
export declare const SIGN: {
    signOverlaps: typeof signOverlaps;
    signJumps: typeof signJumps;
    signWords: typeof signWords;
};
export type Sign = typeof SIGN;
