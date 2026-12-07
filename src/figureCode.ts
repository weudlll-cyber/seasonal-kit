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
import { FIGURE_CLOTHING, FIGURE_FIELDS, figurePart, type FigureSpec } from './figureCatalogue.js';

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

// FNV-1a over the seed's UTF-16 units: a 32-bit start for the generator.
function hash(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// mulberry32: small, fast and the same in every engine.
function generator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomFigure(seed: string): FigureSpec {
  const next = generator(hash(seed));
  // Every catalogue id is its index (tested), so a drawn index is the id.
  const spec = Object.fromEntries(
    FIGURE_FIELDS.map(([field, family]) => [field, Math.floor(next() * family.length)]),
  ) as Record<keyof FigureSpec, number>;
  // A pattern shows: its second colour is another colour than the base.
  if (spec.topSecondColour === spec.topColour) {
    spec.topSecondColour = (spec.topColour + 1) % FIGURE_CLOTHING.length;
  }
  return spec;
}
