/**
 * @file   src/testing/review.test.ts
 * @brief  The picture review: the kind of a difference, the part under it, the groups, the files, the check.
 *
 * Responsibility: a picture's change is `size`, `tone`, `shift` or `shape`; the part under a region is the smallest
 *                 marked part that holds it, else the one it overlaps most, else its band; pictures of one change
 *                 on one screen part across windows and themes are one group, another part or another kind is
 *                 another group; a compare run writes `review.json`, `review.md` and a sheet for each group and
 *                 gives every changed result its group; `sk-review check` fails for a group without a verdict,
 *                 without a line why, a fault, a count that is not the run's, and passes when all are given;
 *                 verdicts carry over to a group whose pictures did not change.
 * Depends on:     vitest, ./reviewDifference, ./reviewGroups, ./compareTakes, ./reviewCheck, ./reviewCommand, ./png
 * Source:         new in the kit (picture review, K379).
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { writeTake, type Part, type TakeEntry } from './captureTake.js';
import { compareTakes, readVerdict, type Take } from './compareTakes.js';
import { decodePng, encodePng, type Raster } from './png.js';
import { carryVerdicts, checkReview, readReview, setVerdict } from './reviewCheck.js';
import { runReview } from './reviewCommand.js';
import { classify } from './reviewDifference.js';
import { groupResults, partUnder } from './reviewGroups.js';

let root = '';
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'sk-review-'));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

// A white picture with black squares [left, top, size, grey].
type Square = readonly [number, number, number, number?];
function raster(width: number, height: number, squares: readonly Square[]): Raster {
  const data = new Uint8Array(width * height * 4).fill(255);
  for (const [left, top, size, grey = 0] of squares) {
    for (let y = top; y < top + size; y += 1) {
      for (let x = left; x < left + size; x += 1)
        data.set([grey, grey, grey, 255], (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

describe('classify', () => {
  const whole = { left: 0, top: 0, right: 99, bottom: 59 };
  it('says size where the pictures are not the same size', () => {
    expect(classify(raster(100, 60, []), raster(100, 80, []), whole)).toBe('size');
  });
  it('says tone where a shade changed and nothing else', () => {
    expect(
      classify(raster(100, 60, [[10, 10, 30, 0]]), raster(100, 60, [[10, 10, 30, 70]]), whole),
    ).toBe('tone');
  });
  it('says shift where the same content moved', () => {
    expect(classify(raster(100, 60, [[10, 10, 20]]), raster(100, 60, [[30, 10, 20]]), whole)).toBe(
      'shift',
    );
  });
  it('says shape where something appeared', () => {
    expect(classify(raster(100, 60, []), raster(100, 60, [[10, 10, 20]]), whole)).toBe('shape');
  });
});

describe('partUnder', () => {
  const parts: Part[] = [
    { name: 'page', left: 0, top: 0, right: 399, bottom: 399 },
    { name: 'rank', left: 10, top: 10, right: 200, bottom: 200 },
    { name: 'foot', left: 0, top: 300, right: 399, bottom: 399 },
  ];
  const picture = { width: 400, height: 400 };
  it('is the smallest part that holds the region', () => {
    expect(partUnder(parts, { left: 20, top: 20, right: 50, bottom: 50 }, picture)).toBe('rank');
  });
  it('is the part overlapped most where none holds the region', () => {
    expect(
      partUnder(parts.slice(1), { left: 150, top: 150, right: 390, bottom: 250 }, picture),
    ).toBe('rank');
  });
  it('takes the smaller of two parts the region overlaps alike', () => {
    const two: Part[] = [
      { name: 'big', left: 0, top: 0, right: 399, bottom: 99 },
      { name: 'small', left: 0, top: 0, right: 199, bottom: 99 },
    ];
    expect(partUnder(two, { left: 100, top: 50, right: 199, bottom: 150 }, picture)).toBe('small');
  });
  it('is the band of the region where the page has no marks, and whole where it covers most of it', () => {
    const small = { left: 5, top: 5, right: 40, bottom: 20 };
    expect(partUnder(undefined, small, picture)).toBe('band:top');
    expect(partUnder([], { ...small, top: 350, bottom: 390 }, picture)).toBe('band:bottom');
    expect(partUnder([], { left: 0, top: 0, right: 399, bottom: 300 }, picture)).toBe('whole');
  });
});

// A take with one picture for each window and scheme, the square where the changed take has it.
const windows = ['1280x720', '412x915@2.625'];
const schemes = ['light', 'dark'] as const;
function takeWith(label: string, screen: string, squareAt: number, parts: readonly Part[]): Take {
  const dir = join(root, label);
  const entries: TakeEntry[] = [];
  for (const size of windows) {
    for (const scheme of schemes) {
      const file = `${screen}__${size.replace('@', '-')}__${scheme}.png`;
      entries.push({ screen, size, scheme, mode: 'alone', file, parts });
    }
  }
  writeTake(dir, entries);
  for (const e of entries)
    writeFileSync(
      join(dir, e.file),
      encodePng(raster(200, 120, squareAt < 0 ? [] : [[squareAt, 30, 30]])),
    );
  return { label, dir };
}
const rank: Part[] = [{ name: 'ranking', left: 0, top: 0, right: 199, bottom: 119 }];

describe('compareTakes writes the review', () => {
  it('puts the same change across windows and themes into one group, with a sheet', () => {
    const out = join(root, 'out');
    const verdict = compareTakes(
      [takeWith('master', 'result', 10, rank), takeWith('branch', 'result', 60, rank)],
      out,
    );
    const review = readReview(out);
    expect(review.groups).toHaveLength(1);
    const [group] = review.groups;
    expect(group).toMatchObject({
      screen: 'result',
      part: 'ranking',
      difference: 'shift',
      count: 4,
      verdict: '',
    });
    expect(group?.sheets.every((s) => existsSync(join(out, s)))).toBe(true);
    expect(decodePng(readFileSync(join(out, group?.sheets[0] ?? ''))).width).toBeGreaterThan(200);
    expect(group?.full.length).toBe(2);
    expect(verdict.review).toEqual({ groups: 1 });
    expect(readVerdict(out).results.every((r) => r.group === group?.id)).toBe(true);
    expect(readFileSync(join(out, 'review.md'), 'utf8')).toContain('| result-ranking-shift |');
  });

  it('makes another group of another screen, and of another kind of change', () => {
    const out = join(root, 'out');
    const a = takeWith('master', 'one', 10, rank);
    const b = takeWith('branch', 'one', -1, rank);
    compareTakes([a, b], out);
    expect(readReview(out).groups.map((g) => g.difference)).toEqual(['shape']);
    const out2 = join(root, 'out2');
    compareTakes([takeWith('m2', 'two', 10, rank), takeWith('b2', 'two', 10, [])], out2);
    expect(readReview(out2).groups).toHaveLength(0);
  });
});

describe('groupResults', () => {
  const result = (over: Record<string, unknown>): never =>
    ({
      take: 'b',
      screen: 's',
      size: '100x100',
      scheme: 'light',
      mode: 'alone',
      kind: 'changed',
      pixels: 5,
      image: 'changed/b/x.png',
      part: 'p',
      difference: 'tone',
      ...over,
    }) as never;
  it('keeps a change that fits no other as a group of one, and names groups by their words', () => {
    const groups = groupResults([
      result({}),
      result({ size: '50x50' }),
      result({ part: 'q', image: 'changed/b/y.png' }),
    ]);
    expect(groups.map((g) => [g.id, g.members.length])).toEqual([
      ['s-p-tone', 2],
      ['s-q-tone', 1],
    ]);
    expect(groups[0]?.members[0]?.size).toBe('100x100');
  });
  it('leaves out what did not change', () => {
    expect(groupResults([result({ kind: 'unchanged' })])).toEqual([]);
  });
});

describe('the check', () => {
  function run(): string {
    const out = join(root, 'out');
    compareTakes(
      [takeWith('master', 'result', 10, rank), takeWith('branch', 'result', 60, rank)],
      out,
    );
    return out;
  }
  it('fails while a group has no verdict and passes when it has one', () => {
    const out = run();
    expect(checkReview(out)[0]).toContain('has no verdict');
    setVerdict(out, 'result-ranking-shift', 'kit', 'the row moved with the new pitch');
    expect(checkReview(out)).toEqual([]);
    expect(readFileSync(join(out, 'review.md'), 'utf8')).toContain("the kit's look");
  });
  it('fails for a fault, a missing why and a word that is no verdict', () => {
    const out = run();
    setVerdict(out, 'result-ranking-shift', 'fault', 'the text is cut');
    expect(checkReview(out)[0]).toContain('is a fault');
    const set = (id: string, word: string, why: string) => (): void => {
      setVerdict(out, id, word, why);
    };
    expect(set('result-ranking-shift', 'fine', 'x')).toThrow('is not a verdict');
    expect(set('result-ranking-shift', 'kit', ' ')).toThrow('one line why');
    expect(set('nope', 'kit', 'x')).toThrow('no group');
  });
  it("fails where the group count is not the run's", () => {
    const out = run();
    setVerdict(out, 'result-ranking-shift', 'wanted', 'the new Ranking');
    const review = readReview(out);
    writeFileSync(join(out, 'review.json'), JSON.stringify({ ...review, groups: [] }));
    expect(checkReview(out).join('\n')).toContain('the run has 1 groups, the review 0');
  });
  it('carries a verdict over only to a group whose pictures are the same', () => {
    const first = run();
    setVerdict(first, 'result-ranking-shift', 'kit', 'moved with the pitch');
    const second = join(root, 'out-again');
    compareTakes(
      [
        { label: 'master', dir: join(root, 'master') },
        { label: 'branch', dir: join(root, 'branch') },
      ],
      second,
    );
    expect(carryVerdicts(first, second)).toBe(1);
    expect(checkReview(second)).toEqual([]);
    const third = join(root, 'out-third');
    compareTakes(
      [{ label: 'master', dir: join(root, 'master') }, takeWith('branch', 'result', 90, rank)],
      third,
    );
    expect(carryVerdicts(first, third)).toBe(0);
  });
});

describe('sk-review', () => {
  it('ends 1 with the problems, 0 on a pass and 2 on a wrong line', () => {
    const out = join(root, 'out');
    compareTakes(
      [takeWith('master', 'result', 10, rank), takeWith('branch', 'result', 60, rank)],
      out,
    );
    const lines: string[] = [];
    const say = (l: string): void => void lines.push(l);
    expect(runReview(['check', out], say)).toBe(1);
    expect(runReview(['set', out, 'result-ranking-shift', 'kit', 'moved'], say)).toBe(0);
    expect(runReview(['check', out], say)).toBe(0);
    expect(runReview(['carry', out, out], say)).toBe(0);
    expect(runReview(['check'], say)).toBe(2);
    expect(runReview(['set', out], say)).toBe(2);
    expect(runReview(['check', join(root, 'none')], say)).toBe(2);
    expect(lines.join('\n')).toContain('usage: sk-review check');
  });
});
