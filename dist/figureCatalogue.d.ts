/**
 * @file   src/figureCatalogue.ts
 * @brief  The player figure's catalogue: every part with a stable numeric id and an English name
 *         (K153).
 *
 * Responsibility: one list per family (body shape, bottom, top pattern, head shape, expression,
 *                 skin tone, hair, beard, glasses, headwear, wheelchair, held item) and the colour
 *                 tables (16 clothing colours shared by top, bottom and headwear; 11 hair colours;
 *                 8 skin tones, each with the face-line colour that contrasts on it). Ids are
 *                 APPEND-ONLY: an id is never renumbered or reused, so a stored figure stays valid;
 *                 a new part gets the next id. No gender is ever asked or stored: the bottom is
 *                 chosen directly. `FIGURE_FIELDS` is the order of the code (./figureCode).
 *                 Pure data, runs in browsers and in Node.
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
export interface FigurePart {
    readonly id: number;
    readonly key: string;
    readonly name: string;
}
export interface FigureColour extends FigurePart {
    readonly hex: string;
}
export interface FigureSkin extends FigureColour {
    readonly line: string;
}
export declare function idOf(list: readonly FigurePart[], key: string): number;
export declare const FIGURE_BODIES: readonly FigurePart[];
export declare const FIGURE_BOTTOMS: readonly FigurePart[];
export declare const FIGURE_PATTERNS: readonly FigurePart[];
export declare const FIGURE_HEADS: readonly FigurePart[];
export declare const FIGURE_EXPRESSIONS: readonly FigurePart[];
export type FigureExpression = 'smile' | 'laugh' | 'wink' | 'cool';
export declare const FIGURE_HAIRS: readonly FigurePart[];
export declare const FIGURE_BEARDS: readonly FigurePart[];
export declare const FIGURE_GLASSES: readonly FigurePart[];
export declare const FIGURE_HEADWEAR: readonly FigurePart[];
export declare const FIGURE_WHEELCHAIRS: readonly FigurePart[];
export declare const FIGURE_ITEMS: readonly FigurePart[];
export declare const FIGURE_CLOTHING: FigureColour[];
export declare const FIGURE_HAIR_COLOURS: FigureColour[];
export declare const FIGURE_SKINS: readonly FigureSkin[];
export interface FigureSpec {
    readonly body: number;
    readonly bottom: number;
    readonly bottomColour: number;
    readonly pattern: number;
    readonly topColour: number;
    readonly topSecondColour: number;
    readonly head: number;
    readonly expression: number;
    readonly skin: number;
    readonly hair: number;
    readonly hairColour: number;
    readonly beard: number;
    readonly glasses: number;
    readonly headwear: number;
    readonly headwearColour: number;
    readonly wheelchair: number;
    readonly item: number;
}
export declare const FIGURE_FIELDS: readonly (readonly [keyof FigureSpec, readonly FigurePart[], 1 | 2])[];
export declare function figurePart<T extends FigurePart>(family: readonly T[], id: number): T | undefined;
