/**
 * @file   src/fitMeasure.ts
 * @brief  What a fitted screen's fixed parts take of the box they must fit, on both axes (K158).
 *
 * Responsibility: `measure(root, box)` names the screen's fixed parts (`[data-sk-fit-fixed]`, else
 *                 all its children; text only for screen readers is no part and hides nothing,
 *                 since v0.42.0) and says how far they reach in the box's content and how much room
 *                 the box has: the height (what a clipping box inside a part has hidden counts) and,
 *                 since v0.58.0, the width (a card wider than a phone window at a 32 px root font
 *                 must shrink to it). The tighter axis, the larger share of its room used, is the
 *                 one returned, so one number decides; an axis with no room (a box with no width,
 *                 as in a test's DOM) is left out. A part that scrolls on the horizontal axis by
 *                 design (`overflow-x` other than visible) counts by its own box, not by its content.
 *                 Since v0.60.0 the root's own padding and border after its last part count too, where
 *                 the root is not the box (content is never one pixel over the box, K168).
 *                 Since v0.60.2 a part that reaches the box's bottom edge (from the pixel kept back
 *                 to half a pixel past it) may only be stretched to it, as a grid or flex is that
 *                 takes the height the docked strip leaves (K127): such a part is as high as the
 *                 box whatever the scale, so it would never fit. It is measured at its natural
 *                 height instead (its stretch, height and flex turned off for the measure, then put
 *                 back): what counts is content that does not fit. A part past the edge is over
 *                 as it is.
 *                 Used by ./fitSettle `settle`.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (the height, moved here
 *                 from ./fit in v0.58.0); the width is new (Bingo wish 2, 2026-12-09).
 */
export declare const ROUNDING_PX = 1;
export interface Fitting {
    readonly used: number;
    readonly room: number;
}
export declare function measure(root: HTMLElement, box: HTMLElement): Fitting;
