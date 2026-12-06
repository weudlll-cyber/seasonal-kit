// @vitest-environment jsdom
/**
 * @file   src/testing/sweepShard.test.ts
 * @brief  One part of the sweep walks its share of the screens and no other (v0.54.0).
 *
 * Responsibility: `shardUnits` keeps every n-th unit and the parts together hold each unit once;
 *                 no text, or an empty one, keeps all; a text that is not `i/n` and a part with no
 *                 unit are refused. In `sweep`, the option `shard` and the environment's
 *                 SK_SWEEP_SHARD choose the part (the option first), screens of one shared setup
 *                 stay in one part and run their setup once, a part reports only what it walked, and
 *                 a floor of a screen in another part is not demanded of this one.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { sweep, type SweepOptions, type SweepScreen } from './sweep.js';
import { shardUnits } from './sweepShard.js';
import { sharedSetup } from './sweepShare.js';

const units = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

describe('shardUnits', () => {
  it('keeps every n-th unit, and the parts together hold each unit once', () => {
    expect(shardUnits(units, '1/3')).toEqual(['a', 'd', 'g']);
    expect(shardUnits(units, '2/3')).toEqual(['b', 'e']);
    expect(shardUnits(units, '3/3')).toEqual(['c', 'f']);
    for (const parts of [1, 2, 3, 4, 7]) {
      const all = Array.from({ length: parts }, (_p, i) =>
        shardUnits(units, `${String(i + 1)}/${String(parts)}`),
      );
      expect(all.flat().sort()).toEqual(units);
    }
  });

  it('keeps all of them without a text', () => {
    expect(shardUnits(units, undefined)).toBe(units);
    expect(shardUnits(units, '')).toBe(units);
  });

  it('refuses a text that is not i/n, and a part that has no unit', () => {
    for (const bad of ['1', '0/3', '4/3', '1/0', 'a/b', '1/3 ', '1/257', '-1/3', '1.5/3']) {
      expect(() => shardUnits(units, bad)).toThrow(/is not i\/n/);
    }
    expect(() => shardUnits(units, '8/8')).toThrow(/sweep part 8\/8 has no screen/);
  });
});

// A page whose probe finds nothing: only what the sweep opens is counted.
const clean = {
  setViewportSize: () => Promise.resolve(),
  getByTestId: () => ({ first: () => ({ isVisible: () => Promise.resolve(false) }) }),
  evaluate: (code: unknown, arg?: unknown) =>
    typeof code === 'string'
      ? Promise.resolve({
          hScroll: false,
          outside: [],
          cut: [],
          smallTargets: [],
          overlaps: [],
          clippedFits: [],
          textSizes: [],
        })
      : Promise.resolve((code as (a?: unknown) => unknown)(arg)),
} as unknown as Page;

const walk: SweepOptions = {
  axe: false,
  sizes: [{ width: 390, height: 844 }],
  fonts: [16],
  themes: ['light'],
};

function named(names: string[], opened: string[]): SweepScreen[] {
  return names.map((name) => ({
    name,
    open: () => {
      opened.push(name);
      return Promise.resolve();
    },
  }));
}

afterEach(() => vi.unstubAllEnvs());

describe('the sweep with a part', () => {
  it('walks only its part, with the option or the environment, the option first', async () => {
    const opened: string[] = [];
    const screens = named(['a', 'b', 'c', 'd', 'e'], opened);
    expect(await sweep(clean, screens, { ...walk, shard: '2/2' })).toBe(2);
    expect(opened).toEqual(['b', 'd']);
    opened.length = 0;
    vi.stubEnv('SK_SWEEP_SHARD', '1/3');
    expect(await sweep(clean, screens, walk)).toBe(2);
    expect(opened).toEqual(['a', 'd']);
    opened.length = 0;
    expect(await sweep(clean, screens, { ...walk, shard: '3/3' })).toBe(1);
    expect(opened).toEqual(['c']);
  });

  it('walks everything without a part, also with an empty variable', async () => {
    const opened: string[] = [];
    vi.stubEnv('SK_SWEEP_SHARD', '');
    expect(await sweep(clean, named(['a', 'b'], opened), walk)).toBe(2);
    expect(opened).toEqual(['a', 'b']);
  });

  it('keeps the screens of one shared setup in one part, and runs the setup once', async () => {
    const opened: string[] = [];
    let ran = 0;
    const played = sharedSetup(() => {
      ran += 1;
      return Promise.resolve();
    });
    const screens: SweepScreen[] = [
      ...named(['lobby'], opened),
      ...named(['result', 'recap'], opened).map((s) => ({ ...s, shared: played })),
      ...named(['admin'], opened),
    ];
    // Units: lobby, [result, recap], admin: two parts of three units are 1/2 and 2/2.
    expect(await sweep(clean, screens, { ...walk, shard: '2/2' })).toBe(2);
    expect(opened).toEqual(['result', 'recap']);
    expect(ran).toBe(1);
    opened.length = 0;
    expect(await sweep(clean, screens, { ...walk, shard: '1/2' })).toBe(2);
    expect(opened).toEqual(['lobby', 'admin']);
    expect(ran).toBe(1);
  });
});

describe('the sweep with a part, its floors and its errors', () => {
  it('demands the floors only of the screens it walks', async () => {
    const opened: string[] = [];
    const [first, second] = named(['a', 'b'], opened) as [SweepScreen, SweepScreen];
    // b's floor is for a size this walk does not look at: the walk says so, only in the part that
    // holds b (a floor of a screen in another part is not this part's to check).
    const floor = {
      selector: 'li',
      least: 3,
      decision: 'D1',
      sizes: [{ width: 1000, height: 700 }],
    };
    const screens = [first, { ...second, floors: [floor] }];
    const notes: string[] = [];
    const note = (line: string): void => void notes.push(line);
    await sweep(clean, screens, { ...walk, shard: '1/2', note });
    expect(notes).toEqual([]);
    await sweep(clean, screens, { ...walk, shard: '2/2', note });
    expect(notes).toEqual([expect.stringContaining('b’s floor "li" (D1) is left out')]);
    // Without a part, the whole walk says it, as before.
    notes.length = 0;
    await sweep(clean, screens, { ...walk, note });
    expect(notes).toHaveLength(1);
  });

  it('refuses a malformed part from the environment', async () => {
    vi.stubEnv('SK_SWEEP_SHARD', 'half');
    await expect(sweep(clean, named(['a'], []), walk)).rejects.toThrow(/is not i\/n/);
  });
});
