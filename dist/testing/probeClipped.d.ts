/**
 * @file   src/testing/probeClipped.ts
 * @brief  The probe's findings about a fitted screen as a whole: a root that cuts a part
 *         (`clippedFits`) and one that scrolls where it has to fit (`fitScrolls`).
 *
 * Responsibility: in-page functions ./probe runs, given ./probeBase's helpers (`b`); what each
 *                 finds is said there. Like ./probeBase they are put into the page as source text.
 * Depends on:     ./probeBase
 * Source:         ./probe.ts, moved here unchanged (v0.62.1); `clippedFits` from
 *                 seasonal-bingo-royale e2e/acceptance/fitProbe.ts at 8d20904's idea, K168.
 */
import type { Base, Rect, Steps } from './probeBase.js';
declare function clipsInside(el: Element, root: Element): boolean;
declare function ellipsed(el: Element, root: Element): boolean;
declare function heldBack(el: Element, root: Element): boolean;
declare function ascentRise(el: Element, first: Rect): number;
declare function unseenSvg(b: Base, el: Element): boolean;
declare function outsideOf(b: Base, root: Element): Steps<string | null>;
declare function clippedFits(b: Base): Steps<string[]>;
declare function fitScrolls(b: Base): string[];
export declare const CLIPPED: {
    clipsInside: typeof clipsInside;
    ellipsed: typeof ellipsed;
    heldBack: typeof heldBack;
    ascentRise: typeof ascentRise;
    unseenSvg: typeof unseenSvg;
    outsideOf: typeof outsideOf;
    clippedFits: typeof clippedFits;
    fitScrolls: typeof fitScrolls;
};
export type Clipped = typeof CLIPPED;
export {};
