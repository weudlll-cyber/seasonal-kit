/**
 * @file   src/figureRandom.ts
 * @brief  `randomFigure(seed)`: the seeded random figure of a member who never chose one (K153).
 *
 * Responsibility: deterministic (FNV-1a seeding ./mulberry32): the same seed (the
 *                 website's user id) gives the same figure, today and after the catalogue grows.
 *                 It draws ONLY from its own frozen table (RANDOM_V1: explicit ids and weights per
 *                 field, in the code's field order), never from a family's length, so a part added
 *                 to the catalogue later is choosable but never drawn here, and no member's figure
 *                 changes. Weights (owner decision of 2026-12-07): a wheelchair about 1 in 20,
 *                 headwear about 1 in 5, glasses and a beard about 1 in 4 each, no item (both arms
 *                 down) half of the time with the 23 items sharing the other half; every other
 *                 family is equal. The pattern's second colour is never the base.
 *                 RANDOM_V1 is never edited: another table is another version. Pure, runs in
 *                 browsers and in Node; it does not read the catalogue.
 * Depends on:     ./figureCatalogue (the FigureSpec type only), ./figureDraw (pick), ./mulberry32
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import type { FigureSpec } from './figureCatalogue.js';
export declare function randomFigure(seed: string): FigureSpec;
