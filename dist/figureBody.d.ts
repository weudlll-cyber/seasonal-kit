/**
 * @file   src/figureBody.ts
 * @brief  The player figure's body: the top with its pattern, the bottom, the legs (standing or
 *         seated) and the arms as sleeves with a hand (K153).
 *
 * Responsibility: drawn in the full view's 120 x 160 box, the figure's middle at x 60:
 *                 - `topPattern` gives the top's fill (the base colour, or a pattern of base and
 *                   second colour as an SVG <pattern> whose id is made from the figure's code)
 *                   and its definition;
 *                 - `torso` is the top (group `torso`); `bottomPart` the bottom's upper part on it
 *                   (group `bottom`: the waist of trousers and shorts, a skirt, the dungarees' bib
 *                   and straps);
 *                 - `legs` are the groups `leg-left` and `leg-right` (pivot at the hip) or, in a
 *                   wheelchair, `seated-leg-left` and `seated-leg-right`, each with its shoe;
 *                 - `arm` is one group `arm-left` or `arm-right` (pivot at the shoulder): the
 *                   sleeve in the top's fill and the hand in the skin colour, and the held item
 *                   in the hand when there is one (./figureItems). Left and right as seen.
 *                 Numbers and table colours only.
 * Depends on:     ./figureDraw, ./figureCatalogue
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { type Pivot } from './figureDraw.js';
export declare const MID = 60;
interface Build {
    readonly shoulder: number;
    readonly waist: number;
    readonly hip: number;
}
export declare const buildOf: (body: number) => Build;
export declare function shoulders(body: number): readonly [Pivot, Pivot];
export declare function topPattern(pattern: number, base: string, second: string, id: string): {
    readonly fill: string;
    readonly def: string;
};
export declare function torso(body: number, fill: string): string;
export declare function bottomPart(body: number, bottom: number, cloth: string, seated: boolean): string;
export declare function legs(body: number, bottom: number, seated: boolean, colours: {
    readonly skin: string;
    readonly cloth: string;
}): string;
export declare const HAND: Pivot;
export declare function arm(name: 'arm-left' | 'arm-right', pivot: Pivot, look: {
    readonly fill: string;
    readonly skin: string;
    readonly turn: number;
    readonly item: string;
}): string;
export {};
