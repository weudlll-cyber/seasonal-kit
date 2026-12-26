/**
 * @file   src/mulberry32.test.ts
 * @brief  The seeded generator gives the same numbers for the same seed, always inside [0, 1).
 *
 * Responsibility: the first three numbers of seed 1 are pinned (the figures' frozen draw, K153, and
 *                 the specs' repeatable windows stand on this sequence); two generators of one seed
 *                 agree and one seed is not another; a long run stays in [0, 1).
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { mulberry32 } from './mulberry32.js';

describe('mulberry32', () => {
  it('gives the pinned sequence for a seed', () => {
    const next = mulberry32(1);
    expect([next(), next(), next()]).toEqual([
      0.6270739405881613, 0.002735721180215478, 0.5274470399599522,
    ]);
  });

  it('is the same for the same seed and not for another', () => {
    const [a, b, c] = [mulberry32(7), mulberry32(7), mulberry32(8)];
    expect(a()).toBe(b());
    expect(mulberry32(7)()).not.toBe(c());
  });

  it('stays in [0, 1)', () => {
    const next = mulberry32(0xdeadbeef);
    for (let i = 0; i < 10_000; i += 1) {
      const value = next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
