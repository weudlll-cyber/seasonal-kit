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

const SHARD = /^(\d{1,3})\/(\d{1,3})$/;
const MOST_PARTS = 256;

// The units of part `text`, in the order of the walk.
export function shardUnits<U>(units: readonly U[], text: string | undefined): readonly U[] {
  if (text === undefined || text === '') return units;
  const match = SHARD.exec(text);
  const part = Number(match?.[1]);
  const parts = Number(match?.[2]);
  if (match === null || part < 1 || part > parts || parts > MOST_PARTS) {
    throw new Error(
      `the sweep part "${text}" is not i/n with 1 <= i <= n <= ${String(MOST_PARTS)}`,
    );
  }
  const kept = units.filter((_unit, index) => index % parts === part - 1);
  if (kept.length === 0) {
    throw new Error(
      `the sweep part ${text} has no screen: the walk has ${String(units.length)} units, use at most that many parts`,
    );
  }
  return kept;
}
