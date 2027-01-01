/**
 * @file   src/testing/compareTakes.ts
 * @brief  The tool `compare`: two or more takes set against each other in one run, a verdict file, and a night
 *         set against the night before (test tools, step 2).
 *
 * Responsibility: `compareTakes(takes, out)` sets the first take (the base, usually master) against each of the
 *                 others (one or several branches), picture by picture, keyed by screen, size, scheme and
 *                 mode. A picture is unchanged, changed, or not comparable (the take gave a reason, or the
 *                 picture is in one take only): never changed because it could not be compared. It opens only
 *                 what it needs: the two files of a picture are read once, equal bytes are unchanged without
 *                 a decode, and only a picture whose bytes differ is decoded (./compareImages), and only a
 *                 changed one writes an image (`<out>/changed/<take>/<file>`, old and new side by side, the
 *                 changed area outlined). It writes `<out>/verdict.json` and `<out>/verdict.md`: every
 *                 difference listed with its screen, size, scheme, mode, pixel count and area.
 *                 `compareNights(before, now)` sets the changed pictures of a verdict against the verdict of
 *                 the night before: NEW (changed now, not before), GONE (changed before, not now) and STAYED
 *                 (both); `compareTakes` does it where `before` is given.
 * Depends on:     ./captureTake, ./compareFolder, ./compareImages; node:fs
 * Source:         the verdict and the side-by-side image of the former `compareRun.ts` (K140); the words NEW,
 *                 GONE and STAYED are `playCompare.ts`'s (K172); the rest is new (test tools, step 2).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { keyOf, readTake, type TakeEntry } from './captureTake.js';
import { within } from './compareFolder.js';
import { compareImages } from './compareImages.js';
import { placeOf, partUnder } from './reviewGroups.js';
import { writeReview } from './reviewFile.js';
import type { Difference, Region } from './reviewDifference.js';

export interface Take {
  readonly label: string;
  readonly dir: string;
}

type Kind = 'changed' | 'unchanged' | 'notComparable';

// One picture of one take against the same picture of the base.
export interface Result {
  readonly take: string;
  readonly screen: string;
  readonly size: string;
  readonly scheme: string;
  readonly mode: string;
  readonly kind: Kind;
  // For a changed picture: how many pixels differ, the box round them ("412x96" or "sizes differ") and
  // the side-by-side image's path under the verdict's folder.
  readonly pixels?: number;
  readonly area?: string;
  readonly image?: string;
  // For the picture review: where the change is, its kind, the marked part under it and the group it is in.
  readonly region?: Region;
  readonly difference?: Difference;
  readonly part?: string;
  readonly group?: string;
  // For a picture that cannot be compared.
  readonly reason?: string;
}

export interface Night {
  readonly new: readonly string[];
  readonly gone: readonly string[];
  readonly stayed: readonly string[];
}

export interface Verdict {
  readonly base: string;
  readonly takes: readonly string[];
  readonly results: readonly Result[];
  // The picture review's group count for this run (./reviewFile): `sk-review check` holds the review to it.
  readonly review?: { readonly groups: number };
  // Against the night before, where there was one.
  readonly night?: Night;
}

// A result as the verdict and the night comparison name it: the take, then the picture.
const nameOf = (r: Pick<Result, 'take' | 'screen' | 'size' | 'scheme' | 'mode'>): string =>
  `${r.take}: ${r.screen} @ ${r.size} ${r.scheme}${r.mode === 'embedded' ? ' embedded' : ''}`;

// The take being set against the base, and where the verdict goes.
interface Sides {
  readonly take: Take;
  readonly base: Take;
  readonly out: string;
}

// The part of a changed picture's result: its count, its area and its side-by-side image, written.
function changedPart(
  sides: Sides,
  file: string,
  result: ReturnType<typeof compareImages>,
  parts: TakeEntry['parts'],
): Pick<Result, 'pixels' | 'area' | 'image' | 'region' | 'difference' | 'part'> {
  const image = `changed/${sides.take.label}/${file}`;
  mkdirSync(within(sides.out, 'changed', sides.take.label), { recursive: true });
  writeFileSync(within(sides.out, image), result.sideBySide ?? Buffer.alloc(0));
  const { box } = result;
  const area =
    box === null
      ? 'sizes differ'
      : `${String(box.right - box.left + 1)}x${String(box.bottom - box.top + 1)}`;
  const region = result.region ?? { left: 0, top: 0, right: 0, bottom: 0 };
  const part = partUnder(parts, region, result.picture);
  return {
    pixels: result.pixels,
    area,
    image,
    region,
    difference: result.difference ?? 'shape',
    part,
  };
}

// One picture of a take, set against the base's.
function resultOf(sides: Sides, now: TakeEntry, before: TakeEntry | undefined): Result {
  const { take, base } = sides;
  const id = {
    take: take.label,
    screen: now.screen,
    size: now.size,
    scheme: now.scheme,
    mode: now.mode,
  };
  const reason =
    before === undefined
      ? `it is in ${take.label} only`
      : (before.notComparable ?? now.notComparable);
  if (reason !== undefined || before === undefined) {
    return { ...id, kind: 'notComparable', reason: reason ?? '' };
  }
  const [a, b] = [
    readFileSync(within(base.dir, before.file)),
    readFileSync(within(take.dir, now.file)),
  ];
  if (a.equals(b)) return { ...id, kind: 'unchanged' };
  const result = compareImages(a, b);
  if (!result.changed) return { ...id, kind: 'unchanged' };
  return { ...id, kind: 'changed', ...changedPart(sides, now.file, result, now.parts) };
}

export function compareNights(before: Verdict, now: Verdict): Night {
  const changed = (v: Verdict): Set<string> =>
    new Set(v.results.filter((r) => r.kind === 'changed').map(nameOf));
  const [was, is] = [changed(before), changed(now)];
  return {
    new: [...is].filter((k) => !was.has(k)),
    gone: [...was].filter((k) => !is.has(k)),
    stayed: [...is].filter((k) => was.has(k)),
  };
}

export function readVerdict(dir: string): Verdict {
  const file = within(dir, 'verdict.json');
  if (!existsSync(file))
    throw new Error(`${dir} has no verdict.json: the night before did not run`);
  return JSON.parse(readFileSync(file, 'utf8')) as Verdict;
}

const bullets = (items: readonly string[]): string[] =>
  items.length === 0 ? ['- none'] : items.map((i) => `- ${i}`);

export function verdictText(v: Verdict): string {
  const count = (kind: Kind): number => v.results.filter((r) => r.kind === kind).length;
  const changed = v.results.filter((r) => r.kind === 'changed');
  const lines = [
    `# Takes ${v.takes.join(', ')} against ${v.base}`,
    '',
    `Changed ${String(count('changed'))}, unchanged ${String(count('unchanged'))}, not comparable ${String(count('notComparable'))}.`,
    '',
    '## Changed',
    ...bullets(
      changed.map(
        (r) =>
          `${nameOf(r)}: ${String(r.pixels ?? 0)} px differ, area ${r.area ?? ''} (${r.image ?? ''})`,
      ),
    ),
    '',
    '## Not comparable',
    ...bullets(
      v.results
        .filter((r) => r.kind === 'notComparable')
        .map((r) => `${nameOf(r)}: ${r.reason ?? ''}`),
    ),
  ];
  if (v.night !== undefined) {
    lines.push(
      '',
      '## Against the night before',
      '',
      '### New',
      ...bullets(v.night.new),
      '',
      '### Gone',
      ...bullets(v.night.gone),
      '',
      '### Stayed',
      ...bullets(v.night.stayed),
    );
  }
  return `${lines.join('\n')}\n`;
}

// The gone pictures of a take (in the base only) are not comparable either.
function missingFromTake(
  take: Take,
  base: Take,
  now: readonly TakeEntry[],
  was: readonly TakeEntry[],
): Result[] {
  return was
    .filter((b) => !now.some((n) => keyOf(n) === keyOf(b)))
    .map((b) => ({
      take: take.label,
      screen: b.screen,
      size: b.size,
      scheme: b.scheme,
      mode: b.mode,
      kind: 'notComparable' as const,
      reason: `it is in ${base.label} only`,
    }));
}

export function compareTakes(takes: readonly Take[], out: string, before?: Verdict): Verdict {
  const [base, ...others] = takes;
  if (base === undefined || others.length === 0) throw new Error('compare needs two takes or more');
  const labels = takes.map((t) => t.label);
  if (new Set(labels).size !== labels.length)
    throw new Error(`take labels must differ: ${labels.join(', ')}`);
  mkdirSync(out, { recursive: true });
  const was = readTake(base.dir);
  const results = others.flatMap((take) => {
    const now = readTake(take.dir);
    return [
      ...now.map((entry) =>
        resultOf(
          { take, base, out },
          entry,
          was.find((b) => keyOf(b) === keyOf(entry)),
        ),
      ),
      ...missingFromTake(take, base, now, was),
    ];
  });
  const { review, groupOf } = writeReview(takes, results, out);
  const grouped = results.map((r): Result => {
    const group = groupOf.get(placeOf(r));
    return r.kind === 'changed' && group !== undefined ? { ...r, group } : r;
  });
  const plain: Verdict = {
    base: base.label,
    takes: others.map((t) => t.label),
    results: grouped,
    review: { groups: review.groups.length },
  };
  const verdict = before === undefined ? plain : { ...plain, night: compareNights(before, plain) };
  writeFileSync(within(out, 'verdict.json'), JSON.stringify(verdict, null, 2));
  writeFileSync(within(out, 'verdict.md'), verdictText(verdict));
  return verdict;
}
