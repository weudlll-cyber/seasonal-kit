/**
 * @file   src/figureRandom.test.ts
 * @brief  The seeded random figure: frozen, weighted and calm (K153, owner decisions of
 *         2026-12-07).
 *
 * Responsibility: fixed seeds give fixed codes (any change to the frozen table or the generator
 *                 fails here); a catalogue with a part appended to every family gives the same
 *                 figures; the weights hold over many seeds (wheelchair about 1 in 20, headwear
 *                 about 1 in 5, glasses and beard about 1 in 4, no item half of the time, every
 *                 other family spread over
 *                 all its ids); the pattern's second colour is never the base.
 * Depends on:     vitest
 * Source:         new in the kit.
 */
import { describe, expect, it, vi } from 'vitest';

import { FIGURE_FIELDS, type FigurePart } from './figureCatalogue.js';
import { figureCode } from './figureCode.js';
import { randomFigure } from './figureRandom.js';

// Version 1's figures for these seeds, pinned: a member's figure never changes.
const PINNED: Readonly<Record<string, string>> = {
  '1': '110d39702362002d00m',
  '42': '10130041219a001c00g',
  // Holds nothing: both arms down.
  '3': '112c0a7031981109000',
  'user-1000': '101346700367000900f',
  'd3b07384-d9a0-4c1f-9d2e-0123456789ab': '101408e03698000300d',
};

const SEEDS = Array.from({ length: 4000 }, (_, i) => `seed-${String(i)}`);
// Drawn once for all the weight tests: drawing 4000 figures in each of a test's seven questions ran
// past its time limit on a loaded machine.
const FIGURES = SEEDS.map((seed) => randomFigure(seed));
const share = (hit: (s: ReturnType<typeof randomFigure>) => boolean): number =>
  FIGURES.filter(hit).length / FIGURES.length;

describe('randomFigure', () => {
  it('gives the pinned figure for fixed seeds', () => {
    const drawn = Object.fromEntries(
      Object.keys(PINNED).map((seed) => [seed, figureCode(randomFigure(seed))]),
    );
    expect(drawn).toEqual(PINNED);
  });

  it('stays the same when a part is appended to every family', async () => {
    vi.resetModules();
    vi.doMock('./figureCatalogue.js', async (original) => {
      const real = await original<Record<string, unknown>>();
      const grown = Object.fromEntries(
        Object.entries(real).map(([name, value]) => [
          name,
          Array.isArray(value) && name !== 'FIGURE_FIELDS'
            ? [...(value as FigurePart[]), { id: value.length, key: 'new', name: 'New' }]
            : value,
        ]),
      );
      return grown;
    });
    const fresh = await import('./figureRandom.js');
    for (const seed of [...Object.keys(PINNED), ...SEEDS.slice(0, 200)]) {
      expect(fresh.randomFigure(seed)).toEqual(randomFigure(seed));
    }
    vi.doUnmock('./figureCatalogue.js');
    vi.resetModules();
  });
});

describe('randomFigure weights', () => {
  it('is calm: a wheelchair 1 in 20, headwear 1 in 5, glasses and a beard 1 in 4, half hold nothing', () => {
    expect(share((s) => s.wheelchair === 1)).toBeCloseTo(0.05, 1);
    expect(share((s) => s.headwear !== 0)).toBeCloseTo(0.2, 1);
    expect(share((s) => s.glasses !== 0)).toBeCloseTo(0.25, 1);
    expect(share((s) => s.beard !== 0)).toBeCloseTo(0.25, 1);
    // No item (both arms down) half of the time.
    expect(share((s) => s.item !== 0)).toBeCloseTo(0.5, 1);
    // Weighted families still use every one of their parts.
    expect(new Set(FIGURES.map((f) => f.headwear)).size).toBe(6);
    expect(new Set(FIGURES.map((f) => f.item)).size).toBe(24);
  });

  it('spreads every other family over all its ids', () => {
    const weighted = new Set(['wheelchair', 'headwear', 'glasses', 'beard', 'item']);
    for (const [field, family] of FIGURE_FIELDS) {
      if (weighted.has(field)) continue;
      const counts = family.map((p) => FIGURES.filter((f) => f[field] === p.id).length);
      const fair = FIGURES.length / family.length;
      // Each id within 35 % of its fair share (the second colour has 15 of 16 per base).
      for (const count of counts) expect(Math.abs(count - fair) / fair).toBeLessThan(0.35);
    }
  });

  it('never gives the pattern a second colour equal to its base', () => {
    for (const spec of FIGURES) {
      expect(spec.topSecondColour).not.toBe(spec.topColour);
    }
  });
});
