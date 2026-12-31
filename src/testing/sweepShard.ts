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

const SHARD = /^(\d{1,3})\/(\d{1,3})$/;
const MOST_PARTS = 256;

// The units of the parted walk this process has handed in so far, over every sweep call.
let counted = 0;

// The units of part `text`, the first of them counted as number `first`; all of them where no part is
// named. Without a count of its own: ./playWindows splits its windows with it (since v0.61.0).
export function partOf<U>(units: readonly U[], text: string | undefined, first = 0): readonly U[] {
  if (text === undefined || text === '') return units;
  const match = SHARD.exec(text);
  const part = Number(match?.[1]);
  const parts = Number(match?.[2]);
  if (match === null || part < 1 || part > parts || parts > MOST_PARTS) {
    throw new Error(
      `the sweep part "${text}" is not i/n with 1 <= i <= n <= ${String(MOST_PARTS)}`,
    );
  }
  return units.filter((_unit, index) => (first + index) % parts === part - 1);
}

// What the units handed in so far weigh in each part (the seconds they took, or are counted at): the next unit goes to
// the lightest part.
let loads: number[] = [];

// The units of part `text`, in the order of the walk, counted over every call of the process. Without `weigh`, every
// n-th unit. With it (since v0.69.0), each unit goes to the part that has the least so far, by the seconds `weigh`
// gives it, so the parts end about equally long; ties go to the lower part, so with equal weights it is every n-th
// unit again. Every part makes the same calls in the same order with the same weights, so they agree.
export function shardUnits<U>(
  units: readonly U[],
  text: string | undefined,
  weigh?: (unit: U) => number,
): readonly U[] {
  if (text === undefined || text === '' || weigh === undefined) {
    const found = partOf(units, text, counted);
    // A walk that is not parted is not counted.
    if (text !== undefined && text !== '') counted += units.length;
    return found;
  }
  // The same check of the text, for its part and count.
  partOf([], text);
  const [part = 0, parts = 0] = text.split('/').map(Number);
  if (loads.length !== parts) loads = Array.from({ length: parts }, () => 0);
  return units.filter((unit) => {
    const lightest = loads.indexOf(Math.min(...loads));
    loads[lightest] = (loads[lightest] ?? 0) + weigh(unit);
    return lightest === part - 1;
  });
}
