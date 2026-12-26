/**
 * @file   src/testing/probeText.ts
 * @brief  The probe's rule on text sizes: every visible text has one of the kit's four sizes.
 *
 * Responsibility: in-page functions ./probe runs, given ./probeBase's helpers (`b`).
 *                 `offScaleText` names each visible element whose own text is set in none of
 *                 `--sk-font-size-small`, `-body`, `-lead` and `-title` as the page resolves them
 *                 at its window width and root font, inside the element's own parent so a page
 *                 zoom (CSS `zoom` on the root) changes tokens and text alike (since v0.58.0; half a
 *                 pixel apart is the same). Inside a
 *                 fitted root scaled away from 1 (../fit.ts, `data-sk-fit-scale`) a size also passes
 *                 scaled, or at the text floor where the scaled one would be under it, and the
 *                 title's also at the display floor: these are the scaled text tokens of
 *                 ../../css/fit.css (`--sk-fit-font-size-*`, since v0.49.0, K136), accepted for
 *                 every game, so none lists its scaled sizes. Since v0.60.2 a size also passes at the
 *                 scale the page gives the kit's bars (`--sk-bar-scale`, ../../css/fit.css, resolved
 *                 where the element is: the app header, the game bar and the phase strip grow by it
 *                 since v0.60.0 and v0.60.1, each size never past the next larger token, and the
 *                 header may take a scale of its own between 1 and the page's, which the in-page
 *                 `useHeaderFold` sets so that it keeps one row). Left out: the kit's own parts with a size of
 *                 their own (`kitSizes`), what a game declares (./probe `intendedTextSizes`) and
 *                 what that holds, text drawn in SVG (its size is in the drawing's units),
 *                 and a page that sets no such token. Like ./probeBase they are put into the page
 *                 as source text.
 * Depends on:     ./probeBase
 * Source:         new in the kit: the handbook asked for the four sizes and nothing checked it.
 */
import type { Base, Steps } from './probeBase.js';
declare function kitSizes(): string;
declare function resolved(asks: readonly (readonly [Element, string])[]): number[];
declare function tokenNames(): string[];
declare function hasTokens(parent: Element): boolean;
declare function sizeKey(b: Base, el: Element, names: readonly string[]): string;
declare function resolvedAlike(b: Base, els: readonly Element[], names: readonly string[], sizes: readonly string[]): Steps<Map<Element, number[]>>;
declare function inParents(b: Base, parents: readonly Element[]): Steps<Map<Element, {
    tokens: number[];
    bar: number;
}>>;
declare function allowedSizes(el: Element, tokens: readonly number[], bar: number, floors: readonly number[]): number[];
declare function seenTexts(b: Base, own: string): Steps<Element[]>;
declare function offScaleText(b: Base, meant?: readonly string[]): Steps<string[]>;
export declare const TEXT: {
    kitSizes: typeof kitSizes;
    tokenNames: typeof tokenNames;
    resolved: typeof resolved;
    hasTokens: typeof hasTokens;
    sizeKey: typeof sizeKey;
    resolvedAlike: typeof resolvedAlike;
    inParents: typeof inParents;
    allowedSizes: typeof allowedSizes;
    seenTexts: typeof seenTexts;
    offScaleText: typeof offScaleText;
};
export type Text = typeof TEXT;
export {};
