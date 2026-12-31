/**
 * @file   src/testing/probeBase.ts
 * @brief  The probe's shared in-page helpers: names, controls, boxes, what is clipped and seen.
 *
 * Responsibility: `nameOf` names an element for a report (`plainName` without its text and place,
 *                 `rowMark` the place's one spelling); `meet` is two boxes' common part;
 *                 `clipsOf` what the ancestors let be seen (the scrolling boxes, and the hard
 *                 clips: hidden or clip); `unit` the page zoom, window px per page px (since v0.58.0); `shown` whether a reader sees it
 *                 (visible, and no 1 px box for screen readers only); `textBoxes` the boxes of an element's own text;
 *                 `inText` WCAG 2.5.8's inline exception; `controls` what can be pressed or typed
 *                 into; `seenBox` what the ancestors leave of an element's box; `reachBox` (K318) what of it a
 *                 pointer reaches: that, less what a held own row's plate (`plateOf`) covers (`uncovered`
 *                 takes one cover off one box); `windowBox` the
 *                 window; `isEmpty` a box with nothing in it; `inSight` whether any of an element
 *                 is in the window and unclipped; `marked` adds `notVisible`'s words to a finding
 *                 about an element that is not (since v0.39.0); `drawnBox` (since v0.60.6) the box of
 *                 what an element draws, an SVG shape's through its transform and a group's none. ./probe puts these functions into the page as
 *                 source text, where they call each other by name, so they use nothing imported;
 *                 the rules (./probeRules, ./probeTargets) get them as the object `BASE`, since a
 *                 test's or Playwright's own build renames imported names inside a function's
 *                 source.
 *                 `stillRunning` (K283, moved here from ./sweepMotion) lists the animations and transitions that run and end, of the
 *                 page or of one element and its ancestors, and the wait for rest reads that list. `inMotion` (K287) is the one
 *                 notion of "moving" for a part: such an animation or transition on it or an ancestor, the game's
 *                 `data-sk-motion` on it or an ancestor, or a box that is not where `noteBoxes` read it (`forgetBoxes` drops
 *                 them); `shown` is no for a part in motion, so no rule (cut, cover, overlap, target) judges it.
 * Source:         ./probe.ts, moved here unchanged (v0.36.0); from seasonal-bingo-royale
 *                 e2e/acceptance/fitProbe.ts at 8d20904.
 */
export interface Rect {
    top: number;
    left: number;
    bottom: number;
    right: number;
}
export type Steps<T> = Generator<undefined, T>;
declare function rowMark(place: number): string;
declare function plainName(el: Element): string;
declare function nameOf(el: Element): string;
declare function meet(a: Rect, b: Rect): Rect;
declare function paddingBox(el: Element): Rect;
declare function crosses(one: Rect, two: Rect): boolean;
declare function clipsOf(el: Element): {
    scroll: Rect;
    hard: Rect;
    scrolls: boolean;
};
declare function unit(el: Element): number;
export declare function stillRunning(excused: readonly string[], within?: Element | null): string[] | null;
declare function noteBoxes(): void;
declare function forgetBoxes(): void;
declare function inMotion(el: Element): boolean;
declare function shown(el: Element): boolean;
declare function textBoxes(el: Element): Rect[];
declare function inText(el: Element): boolean;
declare function controls(): Element[];
declare function seenBox(el: Element): Rect;
declare function uncovered(box: Rect, cover: Rect): Rect;
declare function plateOf(own: Element): Rect;
declare function reachBox(el: Element): Rect;
declare function windowBox(): Rect;
declare function isEmpty(box: Rect): boolean;
declare function inSight(el: Element): boolean;
export declare function notVisible(): string;
declare function marked(el: Element, finding: string): string;
declare function drawnBox(el: Element): Rect | null;
export declare const BASE: {
    rowMark: typeof rowMark;
    plainName: typeof plainName;
    nameOf: typeof nameOf;
    meet: typeof meet;
    crosses: typeof crosses;
    paddingBox: typeof paddingBox;
    clipsOf: typeof clipsOf;
    unit: typeof unit;
    stillRunning: typeof stillRunning;
    noteBoxes: typeof noteBoxes;
    forgetBoxes: typeof forgetBoxes;
    inMotion: typeof inMotion;
    shown: typeof shown;
    textBoxes: typeof textBoxes;
    inText: typeof inText;
    controls: typeof controls;
    seenBox: typeof seenBox;
    uncovered: typeof uncovered;
    plateOf: typeof plateOf;
    reachBox: typeof reachBox;
    windowBox: typeof windowBox;
    isEmpty: typeof isEmpty;
    inSight: typeof inSight;
    notVisible: typeof notVisible;
    marked: typeof marked;
    drawnBox: typeof drawnBox;
};
export type Base = typeof BASE;
export {};
