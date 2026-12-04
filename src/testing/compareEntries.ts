/**
 * @file   src/testing/compareEntries.ts
 * @brief  What an earlier `captureScreens` call left in a folder, for a second call into it (v0.52.1, K140).
 *
 * Responsibility: `earlierEntries(out, screens)` reads the `captures.json` already in `out` (none:
 *                 nothing) so a second call adds to it: a repository with several games calls
 *                 `captureScreens` once for each into one folder. A screen name given twice, in
 *                 the call or an earlier one, is refused with the names, because two screens of one
 *                 name would be one picture file.
 * Depends on:     ./compareFolder, ./compareCapture (type only); node:fs
 * Source:         new in the kit (K140, v0.52.1); split out of `compareCapture.ts` for its size and
 *                 so a unit test reaches it (the capture itself is tried in a real browser).
 */
import { existsSync, readFileSync } from 'node:fs';

import type { CaptureEntry } from './compareCapture.js';
import { within } from './compareFolder.js';

export function earlierEntries(out: string, screens: readonly { name: string }[]): CaptureEntry[] {
  const file = within(out, 'captures.json');
  const before = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as CaptureEntry[]) : [];
  const seen = new Set(before.map((e) => e.screen));
  const twice = new Set<string>();
  for (const { name } of screens) {
    if (seen.has(name)) twice.add(name);
    seen.add(name);
  }
  if (twice.size > 0) {
    throw new Error(
      `screen names given twice: ${[...twice].join(', ')}: a name must be unique across all the calls into one folder`,
    );
  }
  return before;
}
