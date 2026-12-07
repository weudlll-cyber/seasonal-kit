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
 *                 gives undefined, never a throw. The random figure is ./figureRandom. Pure, runs in
 *                 browsers and in Node.
 * Depends on:     ./figureCatalogue
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { FIGURE_FIELDS, figurePart, type FigureSpec } from './figureCatalogue.js';

const VERSION = '1';
const LENGTH = 1 + FIGURE_FIELDS.reduce((sum, [, , width]) => sum + width, 0);
const ALPHABET = /^[0-9a-z]+$/;

// Every id of the spec exists in its family (a spec from plain JavaScript may hold anything).
function isFigureSpec(spec: FigureSpec): boolean {
  return FIGURE_FIELDS.every(([field, family]) => {
    const id = spec[field];
    return Number.isInteger(id) && figurePart(family, id) !== undefined;
  });
}

export function figureCode(spec: FigureSpec): string {
  if (!isFigureSpec(spec)) throw new RangeError('Not a figure of the catalogue');
  return (
    VERSION +
    FIGURE_FIELDS.map(([field, , width]) => spec[field].toString(36).padStart(width, '0')).join('')
  );
}

export function parseFigure(code: unknown): FigureSpec | undefined {
  if (typeof code !== 'string' || code.length !== LENGTH || !ALPHABET.test(code)) return undefined;
  if (code[0] !== VERSION) return undefined;
  const spec: Partial<Record<keyof FigureSpec, number>> = {};
  let at = 1;
  for (const [field, family, width] of FIGURE_FIELDS) {
    const id = parseInt(code.slice(at, at + width), 36);
    if (figurePart(family, id) === undefined) return undefined;
    spec[field] = id;
    at += width;
  }
  return spec as FigureSpec;
}
