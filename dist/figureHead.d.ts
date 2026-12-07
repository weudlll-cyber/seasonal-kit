/**
 * @file   src/figureHead.ts
 * @brief  The player figure's head group: neck, head, hair, beard, face, glasses, headwear
 *         (K153).
 *
 * Responsibility: `head` is the group `head`, its pivot at the neck (x 60, y 54 of the full view),
 *                 drawn in this order: the hair's back layer, the neck, the head (round or oval)
 *                 in the skin colour, the beard, the face, the hair's top and cap layers, the
 *                 glasses, the headwear. The face is its own group `face` (pivot at the head's
 *                 centre), so an expression override (`smile`, `laugh`, `wink`, `cool`) changes
 *                 that group only. The face's lines are the skin tone's own line colour, which
 *                 contrasts on it (./figureCatalogue). Numbers and table colours only.
 * Depends on:     ./figureDraw, ./figureHair, ./figureHeadwear
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { type Pivot } from './figureDraw.js';
export declare const NECK: Pivot;
export interface HeadLook {
    readonly head: number;
    readonly skin: string;
    readonly line: string;
    readonly expression: number;
    readonly hair: number;
    readonly hairColour: string;
    readonly beard: number;
    readonly glasses: number;
    readonly headwear: number;
    readonly headwearColour: string;
}
export declare function head(look: HeadLook): string;
