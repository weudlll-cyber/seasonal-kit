/**
 * @file   tests/fc.ts
 * @brief  What the kit's property tests share: the run count and seed, and the "mostly right" arbitrary.
 *
 * Responsibility: `RUNS` is the fast-check setting of the parsers', inputs' and identity property tests: a
 *                 fixed seed, so CI runs the same cases every time (FC_SEED tries others); `mostly` mixes
 *                 mostly right values with a few spoiled ones, so the accepting and the refusing branches
 *                 are both reached. Tests only; it is not part of the package.
 * Depends on:     fast-check
 * Source:         new in the kit (audit 2026-12-26, 08-11; the copies were in the three property tests).
 */
import * as fc from 'fast-check';

export const RUNS = { numRuns: 400, seed: Number(process.env['FC_SEED'] ?? 20261125) };

// Mostly right, so the accepting branch is reached; a few fields spoiled or extra, so the refusing
// ones are too: unknown ladders, wrong types, other keys.
export const mostly = <T>(
  good: fc.Arbitrary<T>,
  bad: fc.Arbitrary<unknown>,
): fc.Arbitrary<unknown> => fc.oneof({ weight: 6, arbitrary: good }, { weight: 1, arbitrary: bad });
