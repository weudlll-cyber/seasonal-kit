/**
 * @file   src/testing/probeRules.ts
 * @brief  The probe's rules: boxes past the window, cut text, overlapping controls.
 *
 * Responsibility: in-page functions ./probe runs, each given ./probeBase's helpers (`b`):
 *                 - `wideBoxes`: the outermost boxes reaching past the window's sides outside any
 *                   scrolling box; `edgeBoxes` (since v0.36.0) the same past the top of the page,
 *                   and past the bottom where nothing scrolls to it (a page that does not
 *                   scroll, or a fixed box);
 *                 - `isCut`: text a hard clip hides, but for the kit's own intended ellipses,
 *                   listed in `kitEllipses` (since v0.36.0), whose insides the two rules above leave
 *                   out as well (since v0.39.0), and, since v0.60.6, text that ends in an ellipsis on
 *                   purpose (`endsInEllipsis`: the clipping box around it has `text-overflow: ellipsis`);
 *                 - `overlaps` (since v0.36.0): a control in the page's flow lying over, or
 *                   under, a part beside it or beside one of its boxes. Boxes placed out of the
 *                   flow (menus, sheets, badges) are meant to lie over others and are left out,
 *                   and since v0.39.0 so is what a game declares (a grid item in a free cell, a
 *                   sheet laid over a grid);
 *                 - `wholeItems` (since v0.38.0): how many of a selector's elements are wholly in
 *                   sight, in the window and in every box around them, and (since v0.40.0)
 *                   covered by nothing: no part painted over a corner or the middle, and no
 *                   sticky `::before` or `::after` of a scrolling box over them (the kit's own "More
 *                   below", a `.sk-scroll-box`'s `::after`, is none, since v0.47.0). A part that
 *                   takes no pointer (`pointer-events: none`) covers like any other (since
 *                   v0.41.0): it takes one while the count is made (`takeAllPointers`). With
 *                   `leading` (since v0.41.0) the answer is how many of the first items are
 *                   whole, up to the first that is not.
 *                 Like ./probeBase they are put into the page as source text.
 * Depends on:     ./probeBase
 * Source:         `wideBoxes` and `isCut` moved from ./probe.ts (v0.36.0); the rest new in the
 *                 kit (findings of Mini Games, Cases and Bingo at v0.34.0). The small controls are
 *                 ./probeTargets since v0.39.0.
 */
import type { Base, Rect, Steps } from './probeBase.js';
export interface Meant {
    readonly control: string;
    readonly over: string;
}
declare function kitEllipses(): string;
declare function endsInEllipsis(el: Element): boolean;
declare function isCut(b: Base, el: Element, boxes: Rect[]): boolean;
declare function cutText(b: Base): Steps<string[]>;
declare function outermost(b: Base, past: (el: Element, r: DOMRect) => string | null): Steps<string[]>;
declare function wideBoxes(b: Base, width: number): Steps<string[]>;
declare function edgeBoxes(b: Base, height: number): Steps<string[]>;
declare function inFlow(el: Element): boolean;
declare function crosses(b: Base, one: Rect, two: Rect): boolean;
declare function isMeant(meant: readonly Meant[], control: Element, other: Element): boolean;
declare function overlapOf(b: Base, control: Element, meant: readonly Meant[]): Element | null;
declare function overlaps(b: Base, meant: readonly Meant[]): Steps<string[]>;
declare function stickyStrip(b: Base, box: Element, pseudo: string): Rect | null;
declare function underSign(b: Base, el: Element, seen: Rect): boolean;
declare function paintedOver(el: Element, box: Rect): boolean;
declare function takeAllPointers(b: Base): () => void;
declare function isWhole(b: Base, el: Element): boolean;
declare function wholeItems(b: Base, selector: string, leading?: boolean): number;
export declare const RULES: {
    kitEllipses: typeof kitEllipses;
    endsInEllipsis: typeof endsInEllipsis;
    isCut: typeof isCut;
    cutText: typeof cutText;
    outermost: typeof outermost;
    wideBoxes: typeof wideBoxes;
    edgeBoxes: typeof edgeBoxes;
    inFlow: typeof inFlow;
    crosses: typeof crosses;
    isMeant: typeof isMeant;
    overlapOf: typeof overlapOf;
    overlaps: typeof overlaps;
    stickyStrip: typeof stickyStrip;
    underSign: typeof underSign;
    paintedOver: typeof paintedOver;
    takeAllPointers: typeof takeAllPointers;
    isWhole: typeof isWhole;
    wholeItems: typeof wholeItems;
};
export type Rules = typeof RULES;
export {};
