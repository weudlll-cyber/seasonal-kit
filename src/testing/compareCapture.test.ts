/**
 * @file   src/testing/compareCapture.test.ts
 * @brief  The compare capture's clock instants (v0.60.6): the page's clock stands at one instant while
 *         a screen opens and moves to a later one, the same in both runs, for a screen that advances
 *         on time.
 *
 * Responsibility: `instantAfter(ms)` is `COMPARE_INSTANT` plus `ms`, and no advance leaves the instant.
 *                 The capture itself, in a real browser, is showcase/compare.spec.ts.
 * Depends on:     vitest, ./compareCapture
 * Source:         new in the kit (v0.60.6).
 */
import { describe, expect, it } from 'vitest';

import { COMPARE_INSTANT, instantAfter } from './compareCapture.js';

describe('instantAfter', () => {
  it('is the comparison’s instant moved on by the given milliseconds', () => {
    expect(instantAfter(0).toISOString()).toBe(COMPARE_INSTANT);
    expect(instantAfter(6000).toISOString()).toBe('2026-01-15T12:00:06.000Z');
  });
});
