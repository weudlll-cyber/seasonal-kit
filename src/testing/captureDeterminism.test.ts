/**
 * @file   src/testing/captureDeterminism.test.ts
 * @brief  What makes two takes of one state the same: the instant, the seeded random numbers, the raster flags.
 *
 * Responsibility: `instantAfter(ms)` is `TAKE_INSTANT` plus `ms`, and no advance leaves the instant; the seed
 *                 script, run as the page runs it, gives the same numbers in the same order for one seed, other
 *                 numbers for another, all in [0, 1); the raster flags fix the colour profile and text smoothing.
 * Depends on:     vitest, node:vm
 * Source:         the `instantAfter` test of the former `compareCapture.test.ts` (v0.60.6), the rest new (test tools, step 2).
 */
import { runInNewContext } from 'node:vm';

import { describe, expect, it } from 'vitest';

import {
  instantAfter,
  RASTER_ARGS,
  rebuildLayout,
  seedScript,
  TAKE_INSTANT,
  TAKE_SEED,
} from './captureDeterminism.js';

// What `Math.random` gives n times after the script ran in a page of its own.
const numbers = (seed: number, n: number): number[] => {
  const sandbox = { Math: Object.assign(Object.create(Math) as object, { random: () => 0.5 }) };
  return runInNewContext(
    `${seedScript(seed)}; Array.from({ length: ${String(n)} }, () => Math.random())`,
    sandbox,
  ) as number[];
};

describe('rebuildLayout', () => {
  it('runs one script in the page and waits for it', async () => {
    let calls = 0;
    const page = {
      evaluate: (fn: unknown) => {
        expect(typeof fn).toBe('function');
        calls += 1;
        return Promise.resolve();
      },
    };
    await rebuildLayout(page as never);
    expect(calls).toBe(1);
  });
});

describe('instantAfter', () => {
  it('is the fixed instant plus the advance, and no advance leaves it', () => {
    expect(instantAfter(0).toISOString()).toBe(TAKE_INSTANT);
    expect(instantAfter(6000).toISOString()).toBe('2026-01-15T12:00:06.000Z');
  });
});

describe('seedScript', () => {
  it('gives the same numbers in the same order for one seed', () => {
    expect(numbers(TAKE_SEED, 5)).toEqual(numbers(TAKE_SEED, 5));
  });

  it('gives other numbers for another seed', () => {
    expect(numbers(1, 5)).not.toEqual(numbers(2, 5));
  });

  it('gives numbers in [0, 1) that are not all one value', () => {
    const list = numbers(TAKE_SEED, 50);
    expect(list.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(new Set(list).size).toBeGreaterThan(40);
  });
});

describe('RASTER_ARGS', () => {
  it('fix the colour profile and the text smoothing', () => {
    expect(RASTER_ARGS).toContain('--force-color-profile=srgb');
    expect(RASTER_ARGS).toContain('--disable-lcd-text');
  });
});
