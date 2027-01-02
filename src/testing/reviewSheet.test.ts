/**
 * @file   src/testing/reviewSheet.test.ts
 * @brief  The review's sheets, its group ids and the edges of its check.
 *
 * Responsibility: a cell's bar is white for the light scheme, black for the dark and cyan for an embedded picture; a
 *                 piece larger than a cell is reduced to fit it; more than a page of cells is more pages; a region
 *                 beyond a shorter picture does not break a sheet; two groups with the same words get different ids;
 *                 a group without a part or a kind is `whole` and `shape`; a review that lacks a group the run has,
 *                 holds one it does not, a word that is no verdict, a verdict without a line why or the wrong
 *                 number of pictures is refused; a verdict carries over only where it is a verdict and not a fault;
 *                 a group of only large windows names its narrowest window at full size.
 * Depends on:     vitest, ./reviewSheet, ./reviewGroups, ./reviewCheck, ./compareTakes, ./captureTake, ./png
 * Source:         new in the kit (picture review, K379).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { writeTake } from './captureTake.js';
import { compareTakes } from './compareTakes.js';
import type { Result } from './compareTypes.js';
import { encodePng, type Raster } from './png.js';
import { carryVerdicts, checkReview, readReview, setVerdict } from './reviewCheck.js';
import { groupResults } from './reviewGroups.js';
import { sheetPages, type Pair } from './reviewSheet.js';

let root = '';
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'sk-review-sheet-'));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const plain = (width: number, height: number, grey = 255): Raster => ({
  width,
  height,
  data: new Uint8Array(width * height * 4).fill(grey),
});
const pair = (over: Partial<Pair> = {}): Pair => ({
  before: plain(60, 40),
  after: plain(60, 40, 0),
  region: { left: 0, top: 0, right: 59, bottom: 39 },
  scheme: 'light',
  mode: 'alone',
  ...over,
});

describe('sheetPages', () => {
  it('bars a cell white for light, black for dark and cyan for an embedded picture', () => {
    const colour = (over: Partial<Pair>): number[] => {
      const [page] = sheetPages([pair(over)]);
      return [...(page?.data.subarray(0, 3) ?? [])];
    };
    expect(colour({})).toEqual([255, 255, 255]);
    expect(colour({ scheme: 'dark' })).toEqual([0, 0, 0]);
    expect(colour({ mode: 'embedded' })).toEqual([0, 220, 220]);
  });

  it('reduces a piece larger than a cell, and keeps a small one at its size', () => {
    const big = sheetPages([
      pair({
        before: plain(2000, 1500),
        after: plain(2000, 1500, 0),
        region: { left: 0, top: 0, right: 1999, bottom: 1499 },
      }),
    ]);
    expect(big[0]?.width).toBeLessThanOrEqual(10 + 2 * 900 + 12);
    expect(big[0]?.height).toBeLessThanOrEqual(700);
    expect(sheetPages([pair()])[0]?.width).toBe(10 + 60 + 12 + 60);
  });

  it('starts another page after 24 cells, and cuts a region beyond a shorter picture', () => {
    expect(sheetPages(Array.from({ length: 25 }, () => pair()))).toHaveLength(2);
    const taller = pair({
      after: plain(60, 80, 0),
      region: { left: 0, top: 39, right: 59, bottom: 79 },
    });
    expect(sheetPages([taller])).toHaveLength(1);
  });
});

const changed = (over: Partial<Result>): Result => ({
  take: 'a',
  screen: 's',
  size: '1280x720',
  scheme: 'light',
  mode: 'alone',
  kind: 'changed',
  pixels: 5,
  image: 'changed/a/x.png',
  ...over,
});

describe('groupResults ids', () => {
  it('gives two groups of the same words different ids, and a group without part or kind its defaults', () => {
    const groups = groupResults([changed({}), changed({ take: 'b', image: 'changed/b/x.png' })]);
    expect(groups.map((g) => g.id)).toEqual(['s-whole-shape', 's-whole-shape-2']);
    expect(groups[0]).toMatchObject({ part: 'whole', difference: 'shape' });
  });
});

// A review folder written by hand: the run's results and the review's groups.
function folder(results: Partial<Result>[], groups: object[], runGroups: number): string {
  const dir = join(root, String(Math.random()));
  mkdirSync(dir, { recursive: true });
  const run = {
    base: 'm',
    takes: ['a'],
    review: { groups: runGroups },
    results: results.map(changed),
  };
  writeFileSync(join(dir, 'verdict.json'), JSON.stringify(run));
  writeFileSync(join(dir, 'review.json'), JSON.stringify({ version: 1, base: 'm', groups }));
  return dir;
}
const group = (over: object): object => ({
  id: 'a',
  take: 'a',
  screen: 's',
  part: 'p',
  difference: 'tone',
  count: 1,
  signature: 'x',
  sheets: [],
  full: [],
  members: [],
  verdict: 'wanted change',
  why: 'on purpose',
  ...over,
});

describe('the check: the edges', () => {
  it('names a group the review lacks, one it holds too much, a word that is no verdict and a wrong count', () => {
    const dir = folder(
      [{ group: 'a' }, { group: 'a' }],
      [group({ id: 'ghost', verdict: 'maybe' })],
      1,
    );
    const problems = checkReview(dir).join('\n');
    expect(problems).toContain('group a of the run is not in the review');
    expect(problems).toContain('group ghost is in the review and not in the run');
    expect(problems).toContain('"maybe" is not a verdict');
    expect(problems).toContain('the groups hold 1 pictures, the run changed 2');
  });

  it("wants a line why, and reads the run's count from its results where it names none", () => {
    const dir = folder([{ group: 'a' }], [group({ why: ' ' })], 1);
    expect(checkReview(dir)).toEqual(['group a has no line why']);
    const none = join(root, 'none');
    mkdirSync(none);
    expect(() => readReview(none)).toThrow('has no review.json');
  });

  it('carries a verdict that is one, not an empty one or a fault', () => {
    const [a, b, c] = [
      folder(
        [{ group: 'a' }],
        [group({}), group({ id: 'f', verdict: 'fault' }), group({ id: 'e', verdict: '' })],
        3,
      ),
      folder(
        [{ group: 'a' }],
        [group({}), group({ id: 'f' }), group({ id: 'e' }), group({ id: 'n', signature: 'y' })],
        4,
      ),
      folder([{ group: 'a' }], [group({ signature: 'changed' })], 1),
    ];
    expect(carryVerdicts(a, b)).toBe(1);
    expect(carryVerdicts(a, c)).toBe(0);
  });
});

describe('a group of more than a page', () => {
  it('draws a second sheet page and names it with a number', () => {
    const sizes = Array.from({ length: 13 }, (_, i) => `${String(1300 + i)}x700`);
    const take = (label: string, grey: number): { label: string; dir: string } => {
      const dir = join(root, label);
      const entries = sizes.flatMap((size) =>
        (['light', 'dark'] as const).map((scheme) => ({
          screen: 's',
          size,
          scheme,
          mode: 'alone' as const,
          file: `s-${size}-${scheme}.png`,
        })),
      );
      writeTake(dir, entries);
      for (const e of entries) writeFileSync(join(dir, e.file), encodePng(plain(20, 20, grey)));
      return { label, dir };
    };
    const out = join(root, 'out');
    compareTakes([take('m', 255), take('b', 0)], out);
    const [g] = readReview(out).groups;
    expect(g?.count).toBe(26);
    expect(g?.sheets).toEqual([`sheets/${g?.id ?? ''}.png`, `sheets/${g?.id ?? ''}-2.png`]);
  });
});

describe("the check without the run's own count", () => {
  it('counts the groups the results name, and sets the verdict of one of two groups only', () => {
    const dir = folder(
      [{ group: 'a' }, { group: 'b' }],
      [group({ verdict: '' }), group({ id: 'b' })],
      2,
    );
    writeFileSync(
      join(dir, 'verdict.json'),
      JSON.stringify({
        base: 'm',
        takes: ['a'],
        results: [changed({ group: 'a' }), changed({ group: 'b' })],
      }),
    );
    setVerdict(dir, 'a', 'kit', 'the kit look');
    expect(readReview(dir).groups.map((g) => g.verdict)).toEqual([
      "the kit's look",
      'wanted change',
    ]);
    expect(checkReview(dir)).toEqual([]);
  });
});

describe('the full size of a group of large windows', () => {
  it('names the narrowest window where none is a phone', () => {
    const picture = (grey: number): Buffer => encodePng(plain(30, 30, grey));
    const take = (label: string, grey: number): { label: string; dir: string } => {
      const dir = join(root, label);
      const entries = ['1280x720', '1024x768'].map((size) => ({
        screen: 's',
        size,
        scheme: 'light' as const,
        mode: 'alone' as const,
        file: `s-${size}.png`,
      }));
      writeTake(dir, entries);
      for (const e of entries) writeFileSync(join(dir, e.file), picture(grey));
      return { label, dir };
    };
    const out = join(root, 'out');
    compareTakes([take('m', 255), take('b', 0)], out);
    const [g] = readReview(out).groups;
    expect(g?.full).toEqual(['changed/b/s-1280x720.png', 'changed/b/s-1024x768.png']);
  });
});
