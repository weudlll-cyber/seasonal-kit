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
 *                 Since v0.63.0 (BACKLOG 170) a part with nothing in it keeps its own height in that
 *                 measure, unless it is one in %: its height is no stretch, and `auto` would take it to
 *                 nothing and out of the measure.
 *                 Since v0.63.0 (BACKLOG 159): where a part reaches past the right edge of a root narrower
 *                 than the box, the root's width is the room, as it is for a root that is the box (Bingo's
 *                 standings column in the standalone game): a marked part by its box or its content, since
 *                 the mark says it must fit; of the unmarked children only content that spills, so a part
 *                 whose own box bleeds past the edge on purpose stays as it was.
 *                 Since v0.60.3 (K168): a box that scrolls by design inside a part (overflow auto or
 *                 scroll) counts by its own box, only what a clipping box (hidden, clip) holds is hidden
 *                 (Cases' opening card); a root that is not the box is counted at its natural height too, so
 *                 parts a grid of `auto` beside `1fr` squeezes over one another take their whole height; and
 *                 a root shorter than its content (a height of its own, below the box's) is its own box: its
 *                 room is its own height, as with `self`, so content past its edge is over (Bingo §28).
 *                 A box that is laid out with no height while content stands in it is `collapsed`: it takes
 *                 no room and decides, so nothing fits in it (Mini Games' scene object at 32 px).
 *                 Used by ./fitSettle `settle`.
 *                 Since v0.64.0 a part that grows into the room a flex column leaves (`flex-grow`) is read
 *                 without that growth, wherever it stands: above another part it is never at the box's
 *                 edge, and its growth counted as content (Cases' organiser's stage, held at the floor).
 *                 Since v0.64.1 (K184) the parts that end flush with the box's edge are all read at their
 *                 natural height in one layout, after the other reads (each was a layout of the whole screen).
 *                 Since v0.66.3 (BACKLOG 175) a box whose height is its content's has no height limit
 *                 (`free`): its width and the ceiling decide (Cases' phone stage stood at the floor).
 *                 Since v0.66.3 a part's bottom margin is room it takes (`marginBelow`): a game's air under
 *                 its lowest panel was uncounted, and a panel taller than its rows ate it.
 *                 Since v0.66.7 (K203, BACKLOG 179) a part that stands below a box that scrolls or clips
 *                 between it and the fit's box counts the px as used (`clippedBy`, ./fitClip): that box is the
 *                 part's room where it is lower than the fit's (a game's result grid 2 px lower).
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (the height, moved here
 *                 from ./fit in v0.58.0); the width is new (Bingo wish 2, 2026-12-09).
 */
export declare const ROUNDING_PX = 1;
export declare function spilledOver(root: HTMLElement, box: HTMLElement): number;
export interface Fitting {
    readonly used: number;
    readonly room: number;
    readonly wide?: true;
    readonly collapsed?: true;
    readonly free?: true;
}
export declare const limitOf: ({ room, wide, free }: Fitting) => number;
export declare function measure(root: HTMLElement, box: HTMLElement): Fitting;
