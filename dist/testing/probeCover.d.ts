/**
 * @file   src/testing/probeCover.ts
 * @brief  Three faults a reader sees and the other rules did not (since v0.64.0): a part lying over
 *         text or a control, a panel with nothing in it, the same row twice.
 *
 * Responsibility: in-page functions ./probe runs, each given ./probeBase's helpers (`b`):
 *                 - `coveredParts`: an opaque part (an image, a drawing, a box with a background)
 *                   painted over a text or a control it does not hold, at two or more of five points.
 *                   Parts meant to lie over others are none: dialogs, menus, popovers (what is opened
 *                   over the page, `opened`, whatever box holds it), the docked
 *                   chat, a sticky row or head, and what a game declares (`meant`). A drawing that
 *                   takes no pointer covers all the same (./probeWhole `takeAllPointers`).
 *                 - `emptyPanels`: a panel that shows its heading and its controls, and none of the
 *                   rows or content it holds or has a list for. Content a box around the panel has
 *                   scrolled out of view is not missing: a panel cut from outside, or wholly past the
 *                   view, is judged only where it has no content at all.
 *                 - `twinRows`: a list row seen twice in one panel, one of them pinned (positioned, or
 *                   alone in a list of its own), the other in the list.
 *                 Like ./probeBase they are put into the page as source text.
 * Depends on:     ./probeBase (types), ./probeRules (types)
 * Source:         new in the kit (Bingo's three faults seen in pictures, 2026-12-14, BACKLOG 174).
 */
import type { Base, Rect, Steps } from './probeBase.js';
import type { Meant, Rules } from './probeRules.js';
declare function layers(): string;
declare function opened(): string;
declare function solid(el: Element): boolean;
declare function coverAt(b: Base, target: Element, x: number, y: number): Element | null;
declare function byDesign(r: Rules, cover: Element, target: Element, meant: readonly Meant[]): boolean;
declare function coverOf(b: Base, target: Element, box: Rect): Element | null;
interface Target {
    readonly el: Element;
    readonly box: Rect;
}
declare function batch(): number;
declare function targetsOf(b: Base, el: Element, control: boolean): Target[];
interface Pick {
    readonly el: Element;
    readonly control: boolean;
}
interface Run {
    readonly passing: readonly HTMLElement[];
    readonly meant: readonly Meant[];
}
declare function near(el: Element, targets: readonly Target[]): boolean;
declare function hitTest(b: Base, r: Rules, run: Run, picks: readonly Pick[]): string[];
declare function coveredParts(b: Base, r: Rules, meant: readonly Meant[]): Steps<string[]>;
declare function contentOf(b: Base, panel: Element, aside: readonly Element[]): 'seen' | 'hidden' | 'none';
declare function cutFromOutside(b: Base, el: Element): boolean;
declare function emptyPanels(b: Base): Steps<string[]>;
declare function rowKey(row: Element): string;
declare function isPinned(row: Element): boolean;
declare function halfSeen(b: Base, row: Element): boolean;
declare function twinRows(b: Base): Steps<string[]>;
export declare const COVER: {
    layers: typeof layers;
    solid: typeof solid;
    opened: typeof opened;
    coverAt: typeof coverAt;
    byDesign: typeof byDesign;
    coverOf: typeof coverOf;
    batch: typeof batch;
    near: typeof near;
    targetsOf: typeof targetsOf;
    hitTest: typeof hitTest;
    coveredParts: typeof coveredParts;
    contentOf: typeof contentOf;
    cutFromOutside: typeof cutFromOutside;
    emptyPanels: typeof emptyPanels;
    rowKey: typeof rowKey;
    isPinned: typeof isPinned;
    halfSeen: typeof halfSeen;
    twinRows: typeof twinRows;
};
export type Cover = typeof COVER;
export {};
