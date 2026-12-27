/**
 * @file   src/testing/compareTakes.test.ts
 * @brief  The verdicts of `compare`: unchanged, changed, not comparable; several takes in one run; a night
 *         against the night before.
 *
 * Responsibility: two takes of the same bytes are unchanged and are not decoded; a block of pixels that differs is
 *                 changed, with its count, its area and a side-by-side image; a picture a take could not take, or
 *                 one that is in one take only, is not comparable, never changed; a base and two branches in
 *                 one run name the branch that differs; a verdict file is written as JSON and as text and read
 *                 back; the night comparison says NEW, GONE and STAYED; wrong calls are refused.
 * Depends on:     vitest, ./compareTakes, ./captureTake, ./png; node:fs, node:os, node:path
 * Source:         new in the kit (test tools, step 2).
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { writeTake, type TakeEntry } from './captureTake.js';
import {
  compareNights,
  compareTakes,
  readVerdict,
  verdictText,
  type Take,
  type Verdict,
} from './compareTakes.js';
import { encodePng } from './png.js';

let root = '';
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'sk-compare-takes-'));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const entry = (screen: string, over: Partial<TakeEntry> = {}): TakeEntry => ({
  screen,
  size: '40x40',
  scheme: 'light',
  mode: 'alone',
  file: `${screen}.png`,
  ...over,
});

// A 40x40 picture of one colour, with a `block` x `block` square of another in its corner.
const picture = (block: number): Buffer => {
  const data = new Uint8Array(40 * 40 * 4).fill(255);
  for (let y = 0; y < block; y += 1) {
    for (let x = 0; x < block; x += 1) data.set([0, 0, 0, 255], (y * 40 + x) * 4);
  }
  return encodePng({ width: 40, height: 40, data });
};

// A take folder with these pictures: a name and the size of the dark block in it.
function take(label: string, pictures: Record<string, number>, entries?: TakeEntry[]): Take {
  const dir = join(root, label);
  const list = entries ?? Object.keys(pictures).map((name) => entry(name));
  writeTake(dir, list);
  for (const [name, block] of Object.entries(pictures)) {
    writeFileSync(join(dir, `${name}.png`), picture(block));
  }
  return { label, dir };
}

const out = (): string => join(root, 'out');

describe('compareTakes', () => {
  it('says unchanged for the same pictures and writes the verdict files', () => {
    const verdict = compareTakes([take('master', { a: 10 }), take('branch', { a: 10 })], out());
    expect(verdict.results.map((r) => r.kind)).toEqual(['unchanged']);
    expect(existsSync(join(out(), 'changed'))).toBe(false);
    expect(readVerdict(out())).toEqual(verdict);
    expect(readFileSync(join(out(), 'verdict.md'), 'utf8')).toContain('Changed 0, unchanged 1');
  });

  it('does not decode pictures whose bytes are equal', () => {
    const [a, b] = [take('master', {}, [entry('x')]), take('branch', {}, [entry('x')])];
    // Not PNGs at all: only equal bytes make them unchanged without a decode.
    writeFileSync(join(a.dir, 'x.png'), 'same bytes');
    writeFileSync(join(b.dir, 'x.png'), 'same bytes');
    expect(compareTakes([a, b], out()).results[0]?.kind).toBe('unchanged');
  });

  it('lists a changed picture with its screen, size, scheme, pixels and area, and writes its image', () => {
    const verdict = compareTakes([take('master', { a: 10 }), take('branch', { a: 20 })], out());
    const [r] = verdict.results;
    expect(r).toMatchObject({
      take: 'branch',
      screen: 'a',
      size: '40x40',
      scheme: 'light',
      mode: 'alone',
      kind: 'changed',
      pixels: 300,
    });
    expect(r?.area).toMatch(/^\d+x\d+$/);
    expect(existsSync(join(out(), r?.image ?? 'none'))).toBe(true);
    expect(readFileSync(join(out(), 'verdict.md'), 'utf8')).toContain(
      'branch: a @ 40x40 light: 300 px differ',
    );
  });

  it('is not comparable where a take gave a reason or the picture is in one take only', () => {
    const verdict = compareTakes(
      [
        take('master', { a: 10, gone: 10 }),
        take('branch', { a: 10, fresh: 10 }, [
          entry('a', { notComparable: 'it changes by itself' }),
          entry('fresh'),
        ]),
      ],
      out(),
    );
    const byScreen = Object.fromEntries(verdict.results.map((r) => [r.screen, r]));
    expect(byScreen['a']).toMatchObject({ kind: 'notComparable', reason: 'it changes by itself' });
    expect(byScreen['fresh']).toMatchObject({
      kind: 'notComparable',
      reason: 'it is in branch only',
    });
    expect(byScreen['gone']).toMatchObject({
      kind: 'notComparable',
      reason: 'it is in master only',
    });
    expect(verdict.results.some((r) => r.kind === 'changed')).toBe(false);
  });
});

describe('compareTakes with several takes', () => {
  it('sets a base against several branches in one run', () => {
    const verdict = compareTakes(
      [take('master', { a: 10 }), take('one', { a: 10 }), take('two', { a: 30 })],
      out(),
    );
    expect(verdict.results.map((r) => [r.take, r.kind])).toEqual([
      ['one', 'unchanged'],
      ['two', 'changed'],
    ]);
    expect(verdict.takes).toEqual(['one', 'two']);
  });

  it('tells embedded and alone apart', () => {
    const [m, b] = [
      take('master', { a: 10, e: 10 }, [
        entry('a'),
        entry('a', { mode: 'embedded', file: 'e.png' }),
      ]),
      take('branch', { a: 10, e: 20 }, [
        entry('a'),
        entry('a', { mode: 'embedded', file: 'e.png' }),
      ]),
    ];
    const kinds = compareTakes([m, b], out()).results.map((r) => [r.mode, r.kind]);
    expect(kinds).toEqual([
      ['alone', 'unchanged'],
      ['embedded', 'changed'],
    ]);
  });
});

describe('compareTakes called wrongly', () => {
  it('refuses one take, equal labels, and a take that did not run', () => {
    const a = take('master', { a: 10 });
    expect(() => compareTakes([a], out())).toThrow(/two takes or more/);
    expect(() => compareTakes([a, { label: 'master', dir: a.dir }], out())).toThrow(/must differ/);
    expect(() => compareTakes([a, { label: 'b', dir: join(root, 'nothing') }], out())).toThrow(
      /did not run/,
    );
  });
});

const verdictOf = (changed: string[]): Verdict => ({
  base: 'master',
  takes: ['branch'],
  results: [
    ...changed.map((screen) => ({
      take: 'branch',
      screen,
      size: '40x40',
      scheme: 'light',
      mode: 'alone',
      kind: 'changed' as const,
      pixels: 5,
      area: '1x1',
    })),
    {
      take: 'branch',
      screen: 'quiet',
      size: '40x40',
      scheme: 'light',
      mode: 'alone',
      kind: 'unchanged' as const,
    },
  ],
});

describe('compareNights', () => {
  it('says NEW, GONE and STAYED for the changed pictures of two nights', () => {
    const night = compareNights(verdictOf(['a', 'b']), verdictOf(['b', 'c']));
    expect(night).toEqual({
      new: ['branch: c @ 40x40 light'],
      gone: ['branch: a @ 40x40 light'],
      stayed: ['branch: b @ 40x40 light'],
    });
  });

  it('is written into the verdict where a night before is given', () => {
    const [m, b] = [take('master', { a: 10 }), take('branch', { a: 20 })];
    const verdict = compareTakes([m, b], out(), verdictOf(['a', 'z']));
    expect(verdict.night).toEqual({
      new: [],
      gone: ['branch: z @ 40x40 light'],
      stayed: ['branch: a @ 40x40 light'],
    });
    const text = verdictText(verdict);
    expect(text).toContain('## Against the night before');
    expect(text).toContain('### New\n- none');
    expect(text).toContain('- branch: z @ 40x40 light');
  });

  it('has no night section where there is no night before', () => {
    expect(verdictText(verdictOf([]))).not.toContain('night before');
  });

  it('is refused where the night before has no verdict', () => {
    expect(() => readVerdict(join(root, 'none'))).toThrow(/did not run/);
  });
});
