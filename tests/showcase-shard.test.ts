/**
 * @file   tests/showcase-shard.test.ts
 * @brief  The showcase's shards are dealt by what their spec files weigh, every file once (K311).
 *
 * Responsibility: `deal` puts every spec file in exactly one shard and keeps the weights of the shards within a tenth of
 *                 each other on the kit's own specs and the checked-in weights; a file the weights do not name weighs
 *                 `DEFAULT_SECONDS`; no weight names a file that is gone; `specFiles` leaves `fitGuarantee*` out unless
 *                 the proof is asked for; `parseShard` reads "n/total" and refuses the rest; `patternOf` matches one
 *                 file's absolute path on either system and not a file whose name begins the same; `weigh` sums a
 *                 Playwright JSON report by file.
 * Depends on:     scripts/showcase-shard.mjs, scripts/showcase-weights.json, showcase/
 * Source:         new in the kit (K311).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SECONDS,
  deal,
  parseShard,
  patternOf,
  specFiles,
  weigh,
} from '../scripts/showcase-shard.mjs';

const weights = JSON.parse(readFileSync('scripts/showcase-weights.json', 'utf8')) as Record<
  string,
  number
>;
const files = specFiles('showcase', {});
const seconds = (list: string[]): number =>
  list.reduce((n, f) => n + (weights[f] ?? DEFAULT_SECONDS), 0);

describe('deal', () => {
  it('puts every spec file in exactly one shard', () => {
    const shards = deal(files, weights, 3);
    expect(shards).toHaveLength(3);
    expect(shards.flat().toSorted((a, b) => a.localeCompare(b))).toEqual(files);
  });

  it('keeps the shards of the kit’s own specs within a tenth of each other', () => {
    const totals = deal(files, weights, 3).map(seconds);
    expect(Math.max(...totals) / Math.min(...totals)).toBeLessThan(1.1);
  });

  it('deals the heaviest first, each to the shard that has least, and a file that is not named weighs the default', () => {
    expect(deal(['a', 'b', 'c', 'd'], { a: 10, b: 6, c: 5, d: 3 }, 2)).toEqual([
      ['a', 'd'],
      ['b', 'c'],
    ]);
    // c is not named: it weighs 3 s, more than a and b (2 s), so it is dealt first.
    expect(DEFAULT_SECONDS).toBe(3);
    expect(deal(['a', 'b', 'c'], { a: 2, b: 2 }, 2)).toEqual([['c'], ['a', 'b']]);
  });

  it('is the same every time, whatever the order of the files', () => {
    expect(deal([...files].reverse(), weights, 3)).toEqual(deal(files, weights, 3));
  });
});

describe('the weights', () => {
  it('name only spec files that are there', () => {
    expect(Object.keys(weights).filter((name) => !files.includes(name))).toEqual([]);
  });
});

describe('specFiles', () => {
  it('leaves the long fit proofs out unless they are asked for', () => {
    expect(files.some((f) => f.startsWith('fitGuarantee'))).toBe(false);
    expect(
      specFiles('showcase', { SK_FIT_PROOF: '1' }).some((f) => f.startsWith('fitGuarantee')),
    ).toBe(true);
  });
});

describe('parseShard', () => {
  it('reads n/total and refuses the rest', () => {
    expect(parseShard('2/3')).toEqual({ current: 2, total: 3 });
    for (const bad of ['0/3', '4/3', '2', 'a/b', ''])
      expect(() => parseShard(bad), bad).toThrow('a shard is "n/total"');
  });
});

describe('patternOf', () => {
  it('matches one file’s absolute path on either system and not a file that begins like it', () => {
    const own = new RegExp(patternOf('ownHeld.spec.ts'));
    expect(own.test('/home/runner/work/kit/showcase/ownHeld.spec.ts')).toBe(true);
    expect(own.test('C:\\kit\\showcase\\ownHeld.spec.ts')).toBe(true);
    expect(own.test('/kit/showcase/ownHeldLook.spec.ts')).toBe(false);
    expect(own.test('/kit/showcase/ownHeldxspec.ts')).toBe(false);
  });
});

describe('weigh', () => {
  it('sums the tests of each spec file, heaviest first, and leaves the quick files out', () => {
    const test = (ms: number[]) => ({ results: ms.map((duration) => ({ duration })) });
    const report = {
      suites: [
        {
          file: 'a.spec.ts',
          specs: [{ tests: [test([4000])] }],
          suites: [{ specs: [{ tests: [test([3000, 2000])] }] }],
        },
        { file: 'b.spec.ts', specs: [{ tests: [test([20_000])] }] },
        { file: 'c.spec.ts', specs: [{ tests: [test([900])] }] },
      ],
    };
    expect(weigh(report)).toEqual({ 'b.spec.ts': 20, 'a.spec.ts': 9 });
    expect(Object.keys(weigh(report))).toEqual(['b.spec.ts', 'a.spec.ts']);
    expect(weigh({})).toEqual({});
  });
});
