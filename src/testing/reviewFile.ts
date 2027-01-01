/**
 * @file   src/testing/reviewFile.ts
 * @brief  The review of a compare run: its groups, their sheets, and `review.json` / `review.md` (picture review, K379).
 *
 * Responsibility: `writeReview(takes, base, results, out)` groups the changed pictures (./reviewGroups), draws
 *                 each group's sheet into `<out>/sheets/<id>.png` (more pages as `<id>-2.png`, ./reviewSheet), and
 *                 writes `<out>/review.json` and `<out>/review.md`: for every group its id, screen, part, kind of
 *                 difference, count of pictures, sheet paths, the full-size pictures of the largest window and of
 *                 the narrowest phone window, its members (largest window first), a `signature` (which changes
 *                 when the group's pictures do) and an empty `verdict` and `why`. The verdict is filled in by
 *                 the person or helper who looked (`sk-review set`, ./reviewCheck) and is one of `VERDICTS`. It
 *                 returns the groups, and each result's group id, so the verdict file can say which group holds
 *                 every changed picture.
 * Depends on:     ./captureTake, ./compareFolder, ./compareTakes (types), ./png, ./reviewGroups, ./reviewSheet; node:fs
 * Source:         new in the kit (picture review, K379).
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { within } from './compareFolder.js';
import type { Result, Take } from './compareTypes.js';
import { decodePng, encodePng, type Raster } from './png.js';
import { groupResults, windowOf, type Group, type Member } from './reviewGroups.js';
import { sheetPages } from './reviewSheet.js';

export const VERDICTS = ["the kit's look", 'wanted change', 'fault'] as const;
export type ReviewVerdict = (typeof VERDICTS)[number];
// The three words as a line of text, for a sentence that names them.
export const VERDICT_WORDS = VERDICTS.map((v) => `"${v}"`).join(', ');

export interface ReviewGroup {
  readonly id: string;
  readonly take: string;
  readonly screen: string;
  readonly part: string;
  readonly difference: string;
  readonly count: number;
  readonly signature: string;
  readonly sheets: readonly string[];
  readonly full: readonly string[];
  readonly members: readonly Member[];
  readonly verdict: ReviewVerdict | '';
  readonly why: string;
}

export interface Review {
  readonly version: 1;
  readonly base: string;
  readonly groups: readonly ReviewGroup[];
}

const PHONE_MAX = 480;

const signatureOf = (g: Group): string =>
  createHash('sha256')
    .update(
      JSON.stringify([
        g.take,
        g.screen,
        g.part,
        g.difference,
        g.members.map((m) => [m.size, m.scheme, m.mode, m.pixels, m.file]),
      ]),
    )
    .digest('hex')
    .slice(0, 12);

// The largest window, and the narrowest phone window (the narrowest window where none is a phone).
function fullOf(members: readonly Member[]): string[] {
  const phones = members.filter((m) => windowOf(m.size).width <= PHONE_MAX);
  const pool = phones.length > 0 ? phones : members;
  const narrow = [...pool].sort((a, b) => windowOf(a.size).width - windowOf(b.size).width)[0];
  return [
    ...new Set([members[0]?.image, narrow?.image].filter((p): p is string => p !== undefined)),
  ];
}

const read = (dir: string, file: string): Raster => decodePng(readFileSync(within(dir, file)));

// The sheet pages of a group: the master's and the branch's picture of every member, cut to its region.
function drawSheets(g: Group, base: Take, take: Take, out: string): string[] {
  const pairs = g.members.map((m) => {
    return {
      before: read(base.dir, m.file),
      after: read(take.dir, m.file),
      region: m.region,
      scheme: m.scheme,
      mode: m.mode,
    };
  });
  mkdirSync(within(out, 'sheets'), { recursive: true });
  return sheetPages(pairs).map((raster, i) => {
    const page = i === 0 ? '' : `-${String(i + 1)}`;
    const path = `sheets/${g.id}${page}.png`;
    writeFileSync(within(out, path), encodePng(raster));
    return path;
  });
}

function reviewText(review: Review): string {
  const lines = [
    `# Picture review: ${String(review.groups.length)} groups against ${review.base}`,
    '',
    'A group is the same change on one screen part, across windows, themes and root fonts. Give each group a verdict',
    `(${VERDICT_WORDS}) and one line why: \`sk-review set <folder> <id> <verdict> "<why>"\`.`,
    '',
    '| id | screen | part | kind | pictures | sheet | verdict | why |',
    '| --- | --- | --- | --- | ---: | --- | --- | --- |',
    ...review.groups.map(
      (g) =>
        `| ${g.id} | ${g.screen} | ${g.part} | ${g.difference} | ${String(g.count)} | ${g.sheets.join(', ')} | ${g.verdict} | ${g.why} |`,
    ),
  ];
  for (const g of review.groups) {
    lines.push(
      '',
      `## ${g.id}`,
      '',
      `Full size: ${g.full.join(', ')}. Cells of the sheet, in order:`,
      '',
    );
    g.members.forEach((m, i) =>
      lines.push(
        `${String(i + 1)}. ${m.size} ${m.scheme}${m.mode === 'embedded' ? ' embedded' : ''} (${String(m.pixels)} px)`,
      ),
    );
  }
  return `${lines.join('\n')}\n`;
}

export function saveReview(out: string, review: Review): void {
  writeFileSync(within(out, 'review.json'), JSON.stringify(review, null, 2));
  writeFileSync(within(out, 'review.md'), reviewText(review));
}

// Groups the changed results, draws the sheets, writes the files; returns the review and each result's group id.
export function writeReview(
  takes: readonly Take[],
  results: readonly Result[],
  out: string,
): { review: Review; groupOf: ReadonlyMap<string, string> } {
  const [base, ...others] = takes;
  const groups = groupResults(results);
  const groupOf = new Map<string, string>();
  const made = groups.map((g): ReviewGroup => {
    const take = others.find((t) => t.label === g.take);
    const sheets = base === undefined || take === undefined ? [] : drawSheets(g, base, take, out);
    for (const m of g.members) groupOf.set(m.key, g.id);
    return {
      id: g.id,
      take: g.take,
      screen: g.screen,
      part: g.part,
      difference: g.difference,
      count: g.members.length,
      signature: signatureOf(g),
      sheets,
      full: fullOf(g.members),
      members: g.members,
      verdict: '',
      why: '',
    };
  });
  const review: Review = { version: 1, base: base?.label ?? '', groups: made };
  saveReview(out, review);
  return { review, groupOf };
}
