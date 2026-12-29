/**
 * @file   src/testing/sweepShard.ts
 * @brief  One part of the sweep (since v0.54.0): `i/n` walks every n-th unit of the screens, so a
 *         game's CI runs the parts as parallel jobs.
 *
 * Responsibility: `shardUnits(units, text)` keeps the units of part `text` and leaves the rest. `text`
 *                 is `i/n` (1-based, whole numbers, `1 <= i <= n <= 256`). Since v0.56.0 the units
 *                 are counted across every `sweep` call of the process, not within one call (SC-N35:
 *                 a spec that calls `sweep` once per screen got all of them in part 1): the k-th
 *                 unit the process hands in (from 0) belongs to part `k mod n + 1`, so the parts
 *                 together walk every unit once and none twice, whether a spec makes one call with
 *                 many units, one call per unit, or a mix. A call whose units all belong to other
 *                 parts gets none and is skipped quietly. The count is the process's: it starts at
 *                 0 in each process, so the calls must come in the same order in every part (one
 *                 worker, one test after another, as a sweep spec runs). A unit is what `unitsOf`
 *                 makes (./sweepShare): one screen, or all the screens of one shared setup, so a
 *                 shared setup still runs once and its screens stay together. Unset or empty, all
 *                 units (today's behaviour), and such a call is not counted. A text that is not
 *                 `i/n` is refused, loudly. Since v0.69.0 a caller may weigh its units (the seconds they took
 *                 last time, ./sweepTimes): each unit then goes to the part that has the least so far, so the
 *                 parts are about equally long, not equally many; equal weights give every n-th unit as before.
 * Source:         new in the kit (Seasonal Cases' request of 2026-12-06: its full sweep takes about
 *                 one hour on one runner); the count across calls from Seasonal Cases' finding
 *                 SC-N35 of 2026-12-07.
 */
export declare function partOf<U>(units: readonly U[], text: string | undefined, first?: number): readonly U[];
export declare function shardUnits<U>(units: readonly U[], text: string | undefined, weigh?: (unit: U) => number): readonly U[];
