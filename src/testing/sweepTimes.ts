/**
 * @file   src/testing/sweepTimes.ts
 * @brief  How long each unit of the sweep took, kept in a file and read back to split the parts evenly (v0.69.0).
 *
 * Responsibility: a unit is one screen, or all the screens of one shared setup (./sweepShare); its key is the names of
 *                 its screens joined with `+`. `readTimes` reads a file of `{ "<key>": seconds }`, none where there is
 *                 none (a first run); `weigher` gives the seconds of a unit, those it has not seen at the mean of the
 *                 ones it has (1 when it has none), so the parts are split by what the walks measured and by nothing
 *                 else; `writeTimes` writes what a process measured. Used by ./sweep and ./sweepShard.
 * Source:         new in the kit (night chain of 2026-12-29, piece 3).
 */
import { readFileSync, writeFileSync } from 'node:fs';

/** Seconds a unit took, by its key. */
export type Times = Readonly<Record<string, number>>;

/** The key of a unit: the names of its screens. */
export const keyOf = (unit: readonly { readonly name: string }[]): string =>
  unit.map((screen) => screen.name).join('+');

/**
 * The times in the file `path`; none where `path` is unset, empty or names no file. A file that is not a record of
 * numbers is refused: a balance that silently fell back would hide a typo.
 */
export function readTimes(path: string | undefined): Times {
  if (path === undefined || path === '') return {};
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    return {};
  }
  const parsed: unknown = JSON.parse(text);
  const record = typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
  const entries = record ? Object.entries(parsed) : null;
  if (entries === null || entries.some(([, seconds]) => typeof seconds !== 'number')) {
    throw new Error(`the sweep times in "${path}" are not a record of seconds`);
  }
  return Object.fromEntries(entries as [string, number][]);
}

/** The seconds of a unit by its key: as measured, else the mean of the measured, else 1. */
export function weigher(times: Times): (key: string) => number {
  const known = Object.values(times);
  const mean = known.length === 0 ? 1 : known.reduce((a, b) => a + b, 0) / known.length;
  return (key) => times[key] ?? mean;
}

/** Writes the times; a file of a part that was cut short still holds the units it finished. */
export function writeTimes(path: string, times: Times): void {
  writeFileSync(path, `${JSON.stringify(times, null, 2)}\n`);
}
