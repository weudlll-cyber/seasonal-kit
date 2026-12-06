/**
 * @file   src/testing/sweepShard.ts
 * @brief  One part of the sweep (since v0.54.0): `i/n` walks every n-th unit of the screens, so a
 *         game's CI runs the parts as parallel jobs.
 *
 * Responsibility: `shardUnits(units, text)` keeps the units of part `text` and leaves the rest. `text`
 *                 is `i/n` (1-based, whole numbers, `1 <= i <= n <= 256`): unit k of the walk (from 0)
 *                 belongs to part `k mod n + 1`, so the parts together walk every unit once and none
 *                 twice. A unit is what `unitsOf` makes (./sweepShare): one screen, or all the screens
 *                 of one shared setup, so a shared setup still runs once and its screens stay together.
 *                 Unset or empty, all units (today's behaviour). A part that has no unit (n above the
 *                 number of units) and a text that is not `i/n` are refused, loudly: a part that
 *                 walked nothing would pass for ever.
 * Source:         new in the kit (Seasonal Cases' request of 2026-12-06: its full sweep takes about
 *                 one hour on one runner).
 */
export declare function shardUnits<U>(units: readonly U[], text: string | undefined): readonly U[];
