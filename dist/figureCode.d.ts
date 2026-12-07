/**
 * @file   src/figureCode.ts
 * @brief  The player figure's short code, its strict parser and the seeded random figure (K153).
 *
 * Responsibility: `figureCode(spec)` writes a figure as a versioned ASCII code: only [0-9a-z], a
 *                 fixed length per version, the first character the version. Version 1 is 19
 *                 characters: "1", then every field of FIGURE_FIELDS in base 36 (the item in two
 *                 characters, the rest in one). The code is safe in a header and a URL.
 *                 `parseFigure(code)` is strict: anything that is not a string of exactly that
 *                 length and alphabet, an unknown version or an id the catalogue does not have
 *                 gives undefined, never a throw. `randomFigure(seed)` is deterministic (FNV-1a
 *                 seeding a mulberry32 generator): the same seed (the website's user id) gives the
 *                 same figure; every part is drawn from the catalogue, the pattern's second colour
 *                 is never the base. Pure, runs in browsers and in Node.
 * Depends on:     ./figureCatalogue
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { type FigureSpec } from './figureCatalogue.js';
export declare function figureCode(spec: FigureSpec): string;
export declare function parseFigure(code: unknown): FigureSpec | undefined;
export declare function randomFigure(seed: string): FigureSpec;
