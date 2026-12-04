/**
 * @file   src/testing/compareRun.ts
 * @brief  The two captures of a game, old kit and new, set against each other: which screens
 *         changed, which did not, which cannot be compared (K140).
 *
 * Responsibility: `compareCaptures(oldDir, newDir, outDir)` reads the `captures.json` of both runs and
 *                 sets each screen at each size against itself: changed (one image, old and new side
 *                 by side with the changed area outlined, in `<outDir>/changed/`), unchanged, or not
 *                 comparable (the reason a capture gave, or the screen is in one run only). A
 *                 screen that cannot be compared is never counted as changed. It writes
 *                 `<outDir>/index.md`, the short list the owner opens first (`indexText`), and
 *                 answers the three lists. For each changed screen the index (since v0.52.1) says how
 *                 many pixels differ and the size of the box round them. It reads the two folders and writes only under `outDir`.
 * Depends on:     ./compareCapture (types), ./compareFolder, ./compareImages; node:fs
 * Source:         new in the kit (K140).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import type { CaptureEntry } from './compareCapture.js';
import { within } from './compareFolder.js';
import { compareImages } from './compareImages.js';

export interface Verdict {
  readonly screen: string;
  readonly size: string;
  // The side-by-side image's name under `changed/`, for a changed screen.
  readonly image?: string;
  // How many pixels differ, for a changed screen.
  readonly pixels?: number;
  // The size of the box round them ("412x96"), or "sizes differ" where the two pictures are not of one
  // size (since v0.52.1), so the owner sees at once whether a change is a corner or a whole screen.
  readonly area?: string;
  // Why it cannot be compared, for a screen that cannot.
  readonly reason?: string;
}

export interface CompareResult {
  readonly changed: readonly Verdict[];
  readonly unchanged: readonly Verdict[];
  readonly notComparable: readonly Verdict[];
}

const readEntries = (dir: string): CaptureEntry[] => {
  const file = within(dir, 'captures.json');
  if (!existsSync(file)) throw new Error(`${dir} has no captures.json: the capture did not run`);
  return JSON.parse(readFileSync(file, 'utf8')) as CaptureEntry[];
};

const keyOf = (e: Pick<CaptureEntry, 'screen' | 'size'>): string => `${e.screen} @ ${e.size}`;

// One screen at one size, set against its other run.
function verdictOf(
  now: CaptureEntry,
  before: CaptureEntry | undefined,
  dirs: { readonly old: string; readonly new: string; readonly out: string },
): { kind: keyof CompareResult; verdict: Verdict } {
  const base = { screen: now.screen, size: now.size };
  const missing = before === undefined ? 'it is in the new run only' : undefined;
  const reason = missing ?? before?.notComparable ?? now.notComparable;
  if (reason !== undefined) return { kind: 'notComparable', verdict: { ...base, reason } };
  const result = compareImages(
    readFileSync(within(dirs.old, before?.file ?? '')),
    readFileSync(within(dirs.new, now.file)),
  );
  if (!result.changed || result.sideBySide === null) {
    return { kind: 'unchanged', verdict: base };
  }
  writeFileSync(within(dirs.out, 'changed', now.file), result.sideBySide);
  const { box } = result;
  const area =
    box === null
      ? 'sizes differ'
      : `${String(box.right - box.left + 1)}x${String(box.bottom - box.top + 1)}`;
  return { kind: 'changed', verdict: { ...base, image: now.file, pixels: result.pixels, area } };
}

export function indexText(
  c: CompareResult,
  meta: { game: string; kit: string; base: string },
): string {
  const list = (items: readonly Verdict[], more: (v: Verdict) => string): string[] =>
    items.length === 0 ? ['- none'] : items.map((v) => `- ${keyOf(v)}${more(v)}`);
  return [
    `# ${meta.game}: kit ${meta.kit} against ${meta.base}`,
    '',
    `Changed ${String(c.changed.length)}, unchanged ${String(c.unchanged.length)}, not comparable ${String(c.notComparable.length)}.`,
    'Each changed screen is one image in `changed/`: the old on the left, the new on the right, the changed area outlined.',
    'This folder is deleted after the merge (`sk-compare --clean`).',
    '',
    '## Changed',
    ...list(
      c.changed,
      (v) =>
        ` (changed/${v.image ?? ''}, ${String(v.pixels ?? 0)} px differ, area ${v.area ?? ''})`,
    ),
    '',
    '## Not comparable',
    ...list(c.notComparable, (v) => `: ${v.reason ?? ''}`),
    '',
    '## Unchanged',
    ...list(c.unchanged, () => ''),
    '',
  ].join('\n');
}

export function compareCaptures(
  oldDir: string,
  newDir: string,
  outDir: string,
  meta: { game: string; kit: string; base: string },
): CompareResult {
  const [before, now] = [readEntries(oldDir), readEntries(newDir)];
  mkdirSync(within(outDir, 'changed'), { recursive: true });
  const found: Record<keyof CompareResult, Verdict[]> = {
    changed: [],
    unchanged: [],
    notComparable: [],
  };
  const dirs = { old: oldDir, new: newDir, out: outDir };
  for (const entry of now) {
    const earlier = before.find((b) => keyOf(b) === keyOf(entry));
    const { kind, verdict } = verdictOf(entry, earlier, dirs);
    found[kind].push(verdict);
  }
  // A screen of the old run that the new run lacks cannot be compared either.
  for (const gone of before.filter((b) => !now.some((n) => keyOf(n) === keyOf(b)))) {
    found.notComparable.push({
      screen: gone.screen,
      size: gone.size,
      reason: 'it is in the old run only',
    });
  }
  writeFileSync(within(outDir, 'index.md'), indexText(found, meta));
  return found;
}
