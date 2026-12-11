/**
 * @file   src/testing/probeSign.ts
 * @brief  The probe's findings about the "More below" sign (K170, v0.60.4): content under it, and a box
 *         whose outer height depends on it.
 *
 * Responsibility: `signOverlaps(b)` runs in the browser. For each scrolling box the kit marks
 *                 (`data-sk-scrolls="true"`) it takes the sign's box, the strip at its bottom (its bottom border since v0.60.4, before that a sticky
 *                 `::after` line inside), and looks, at rest, half way and at the end of the scroll, at points across it with
 *                 `elementsFromPoint`: any visible element with text or a picture of its own that lies there and
 *                 is not the box or its ancestor is "content under the sign" (G1: 0 px). `signJumps(b)`
 *                 flips `data-sk-more` and `data-sk-scrolls` of each such box for a moment and reads its outer
 *                 height: a box that changes height is one whose size depends on the sign, which is how a box
 *                 that follows its content resized on every frame (G2: 0 px). Put into the page as source
 *                 text, like ./probe's other parts: they use nothing imported.
 * Source:         new in the kit (owner order of 2026-12-11, K170).
 */
import type { Base } from './probeBase.js';
export declare function signOverlaps(b: Base): string[];
export declare function signJumps(b: Base): string[];
export declare function signWords(b: Base): string[];
export declare const SIGN: {
    signOverlaps: typeof signOverlaps;
    signJumps: typeof signJumps;
    signWords: typeof signWords;
};
export type Sign = typeof SIGN;
