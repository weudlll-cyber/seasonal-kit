/**
 * @file   src/mulberry32.ts
 * @brief  The small seeded random generator the kit uses wherever a draw must be the same every run.
 *
 * Responsibility: `mulberry32(seed)` returns a function that gives numbers in [0, 1), the same
 *                 sequence for the same 32-bit seed in every engine. The figures' random draw
 *                 (./figureRandom, whose pinned codes freeze this sequence, K153) and the tests and
 *                 specs that need a repeatable "random" window or box use it; none of them has its
 *                 own copy. Not exported from the entry: it is no part of the kit's surface.
 * Used by:        ./figureRandom, ./fitSettle.test, ../showcase/fitGuarantee.spec
 * Source:         ./figureRandom.ts had it since 110d214 (K153, 2026-12-07); the two copies in
 *                 ./fitSettle.test and the fit spec are made one (audit 2026-12-26, 05-4).
 */
export function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
