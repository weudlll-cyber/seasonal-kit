/**
 * @file   src/figureCode.ts
 * @brief  The player figure's short code and its strict parser (K153).
 *
 * Responsibility: `figureCode(spec)` writes a figure as a versioned ASCII code: only [0-9a-z], a
 *                 fixed length per version, the first character the version. Version 1 is 19
 *                 characters: "1", then every field of FIGURE_FIELDS in base 36 (the item in two
 *                 characters, the rest in one). The code is safe in a header and a URL.
 *                 `parseFigure(code)` is strict: anything that is not a string of exactly that
 *                 length and alphabet, an unknown version or an id the catalogue does not have
 *                 gives undefined, never a throw. `checkedFigure(spec)` reads a spec once into a
 *                 checked copy of numbers (or throws a RangeError); figureCode and figureSvg use
 *                 only that copy. The random figure is ./figureRandom. Pure, runs in
 *                 browsers and in Node.
 * Depends on:     ./figureCatalogue
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { type FigureSpec } from './figureCatalogue.js';
export declare function checkedFigure(spec: FigureSpec): FigureSpec;
export declare function figureCode(spec: FigureSpec): string;
export declare function parseFigure(code: unknown): FigureSpec | undefined;
