/**
 * @file   src/fitParts.ts
 * @brief  What one part of a fitted screen holds, at the size its content needs (K168).
 *
 * Responsibility: `hidden(part)` is what a clipping box in it has cut off, `naturalBottoms(items)` (and
 *                 `naturalBottom` for one) how far each reaches with its stretch turned off, all read in one layout, `ungrow(parts, box)` turns a flex column's
 *                 growth off for a whole reading, `visuallyHidden(e)` tells text for screen readers
 *                 only, `heightFollowsContent(box)` whether a box is as high as its content (since
 *                 v0.66.3), `marginBelow(part)` the air a part keeps under it (since v0.66.3). Every style changed is put back at once. Used by ./fitMeasure.
 * Source:         src/fitMeasure.ts at aab8825 (moved; `ungrow` is new in v0.64.0).
 */
export declare const HIDDEN_OVER_PX = 1;
export declare function visuallyHidden(e: Element): boolean;
export declare const paintClipped: (e: Element) => boolean;
export declare function hidden(part: Element): number;
export declare function naturalBottoms(items: ReadonlyArray<readonly [HTMLElement, number]>): number[];
export declare const marginBelow: (part: Element) => number;
export declare const naturalBottom: (part: HTMLElement, top: number) => number;
export declare function ungrow(parts: readonly Element[], box: HTMLElement): () => void;
export declare const forgetFollowed: (box: HTMLElement) => void;
export declare function heightFollowsContent(box: HTMLElement): boolean;
