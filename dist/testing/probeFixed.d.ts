/**
 * @file   src/testing/probeFixed.ts
 * @brief  The probe's finding `fixedOverlaps` (K168, v0.60.3): two fixed parts of a fitted root whose
 *         boxes overlap.
 *
 * Responsibility: `fixedOverlaps(b)` runs in the browser. The fixed parts of a fitted root
 *                 (`[data-sk-fit-fixed]`, else its children) take their own room one after another; where
 *                 two of them lie over each other by more than 1 px on both axes, a layout squeezed one
 *                 (a grid row of `auto` beside a row of `1fr` under a height it is given shrinks below
 *                 its content: a head of 58 px in 15, Mini Games' result room at 1279x663) and the fit
 *                 counted the screen as fitting. A part that is out of the flow on purpose (positioned
 *                 `absolute`, `fixed` or `sticky`), one inside the other and one with no box (`display:
 *                 contents`, hidden, text only for screen readers) are no pair. It is a finding of the
 *                 screen, not of the fit: ./probe names it, the fit's measure counts the root at its
 *                 natural height (../fitMeasure) so that the scale takes the parts' full height.
 *                 Put into the page as source text, like ./probe's other parts: it holds no constant
 *                 of the module (1 px is the rounding).
 *                 `collapsedParts(b)`, the same way: a fitted root or fixed part laid out with no height while
 *                 content stands in it (a grid row squeezed to 0 px) is "content in a collapsed box", since
 *                 the fit's measure counts such a box as not fitting (../fitMeasure `collapsed`).
 * Source:         new in the kit (Mini Games, round 15 and 16, kit finding; owner brief of 2026-12-11).
 */
import type { Base, Steps } from './probeBase.js';
export declare function fixedOverlaps(b: Base): Steps<string[]>;
export declare function collapsedParts(b: Base): Steps<string[]>;
export declare const FIXED: {
    fixedOverlaps: typeof fixedOverlaps;
    collapsedParts: typeof collapsedParts;
};
export type Fixed = typeof FIXED;
