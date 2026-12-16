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
declare function heldBack(b: Base, el: Element, text: Rect): boolean;
declare function isCut(b: Base, el: Element, boxes: Rect[]): boolean;
declare function cutBy(b: Base, el: Element, boxes: Rect[]): string;
declare function cutText(b: Base): Steps<string[]>;
declare function outermost(b: Base, past: (el: Element, r: DOMRect) => string | null): Steps<string[]>;
declare function wideBoxes(b: Base, width: number): Steps<string[]>;
declare function edgeBoxes(b: Base, height: number): Steps<string[]>;
declare function inFlow(el: Element): boolean;
declare function isMeant(meant: readonly Meant[], control: Element, other: Element): boolean;
declare function overlapOf(b: Base, control: Element, meant: readonly Meant[]): Element | null;
declare function overlaps(b: Base, meant: readonly Meant[]): Steps<string[]>;
export declare const RULES: {
    kitEllipses: typeof kitEllipses;
    endsInEllipsis: typeof endsInEllipsis;
    heldBack: typeof heldBack;
    isCut: typeof isCut;
    cutBy: typeof cutBy;
    cutText: typeof cutText;
    outermost: typeof outermost;
    wideBoxes: typeof wideBoxes;
    edgeBoxes: typeof edgeBoxes;
    inFlow: typeof inFlow;
    isMeant: typeof isMeant;
    overlapOf: typeof overlapOf;
    overlaps: typeof overlaps;
};
export type Rules = typeof RULES;
export {};
