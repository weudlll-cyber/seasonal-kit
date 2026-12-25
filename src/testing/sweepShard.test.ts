// @vitest-environment jsdom
/**
 * @file   src/testing/sweepShard.test.ts
 * @brief  One part of the sweep walks its share of the screens and no other (v0.54.0), counted
 *         over every sweep call of the process (v0.56.0, SC-N35).
 *
 * Responsibility: `shardUnits` keeps every n-th unit and the parts together hold each unit once,
 *                 for one call with many units, many calls with one unit each, and a mix; a call
 *                 whose units are all another part's gets none; no text, or an empty one, keeps
 *                 all and is not counted; a text that is not `i/n` is refused. In `sweep`, the
 *                 option `shard` and the environment's SK_SWEEP_SHARD choose the part (the option
 *                 first), screens of one shared setup stay in one part and run their setup once, a
 *                 call with nothing in this part opens nothing and returns 0, a part reports only
 *                 what it walked, and a floor of a screen in another part is not demanded of this
 *                 one. Each test loads the modules afresh: a new process's count starts at 0.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SweepOptions, SweepScreen } from './sweep.js';

// The modules as a new process loads them: the count of units starts at 0.
let shardUnits: typeof import('./sweepShard.js').shardUnits;
let sweep: typeof import('./sweep.js').sweep;
let sharedSetup: typeof import('./sweepShare.js').sharedSetup;

beforeEach(async () => {
  vi.resetModules();
  ({ shardUnits } = await import('./sweepShard.js'));
  ({ sweep } = await import('./sweep.js'));
  ({ sharedSetup } = await import('./sweepShare.js'));
});

afterEach(() => vi.unstubAllEnvs());

const units = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

// Every part of `parts` run as its own process over the same calls: what each walked.
async function partsOf(calls: readonly (readonly string[])[], parts: number): Promise<string[][]> {
  const walked: string[][] = [];
  for (let part = 1; part <= parts; part += 1) {
    vi.resetModules();
    const fresh = (await import('./sweepShard.js')).shardUnits;
    walked.push(calls.flatMap((call) => fresh(call, `${String(part)}/${String(parts)}`)));
  }
  return walked;
}

describe('shardUnits', () => {
  it('keeps every n-th unit of one call', () => {
    expect(shardUnits(units, '1/3')).toEqual(['a', 'd', 'g']);
  });

  it('gives every unit to exactly one part, whatever the calls are', async () => {
    const shapes: Record<string, string[][]> = {
      'one call with many units': [units],
      'many calls with one unit each': units.map((u) => [u]),
      'a mix': [['a'], ['b', 'c', 'd'], ['e'], ['f', 'g']],
    };
    for (const [shape, calls] of Object.entries(shapes)) {
      for (const parts of [1, 2, 3, 4, 7, 9]) {
        const walked = await partsOf(calls, parts);
        expect(walked.flat().sort(), `${shape}, ${String(parts)} parts`).toEqual(units);
      }
    }
  });

  it('spreads one call per unit over the parts, not all into part 1 (SC-N35)', async () => {
    const walked = await partsOf(
      units.map((u) => [u]),
      3,
    );
    expect(walked).toEqual([
      ['a', 'd', 'g'],
      ['b', 'e'],
      ['c', 'f'],
    ]);
  });

  it('gives a call with only other parts’ units nothing, without refusing it', () => {
    expect(shardUnits(['a'], '2/2')).toEqual([]);
    expect(shardUnits(['b'], '2/2')).toEqual(['b']);
  });

  it('keeps all of them without a text, and does not count them', () => {
    expect(shardUnits(units, undefined)).toBe(units);
    expect(shardUnits(units, '')).toBe(units);
    expect(shardUnits(['a', 'b'], '1/2')).toEqual(['a']);
  });

  it('refuses a text that is not i/n', () => {
    for (const bad of ['1', '0/3', '4/3', '1/0', 'a/b', '1/3 ', '1/257', '-1/3', '1.5/3']) {
      expect(() => shardUnits(units, bad)).toThrow(/is not i\/n/);
    }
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
          fitScrolls: [],
          fixedOverlaps: [],
          signOverlaps: [],
          signJumps: [],
          signWords: [],
          coveredParts: [],
          emptyPanels: [],
          twinRows: [],
          shortBlocks: [],
          collapsedFits: [],
          moving: [],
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

describe('the sweep with a part', () => {
  it('walks only its part, with the option or the environment, the option first', async () => {
    const opened: string[] = [];
    expect(
      await sweep(clean, named(['a', 'b', 'c', 'd', 'e'], opened), { ...walk, shard: '2/2' }),
    ).toBe(2);
    expect(opened).toEqual(['b', 'd']);
    // The next call goes on counting where this one stopped: f is unit 5, g unit 6.
    opened.length = 0;
    vi.stubEnv('SK_SWEEP_SHARD', '1/2');
    expect(await sweep(clean, named(['f', 'g'], opened), walk)).toBe(1);
    expect(opened).toEqual(['g']);
    opened.length = 0;
    expect(await sweep(clean, named(['h', 'i'], opened), { ...walk, shard: '2/2' })).toBe(1);
    // h is unit 7, the second part's.
    expect(opened).toEqual(['h']);
  });

  it('opens nothing and returns 0 where a call has nothing in its part', async () => {
    const opened: string[] = [];
    vi.stubEnv('SK_SWEEP_SHARD', '2/3');
    expect(await sweep(clean, named(['a'], opened), walk)).toBe(0);
    expect(await sweep(clean, named(['b'], opened), walk)).toBe(1);
    expect(await sweep(clean, named(['c'], opened), walk)).toBe(0);
    expect(opened).toEqual(['b']);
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
    // Units: lobby, [result, recap], admin: of two parts, 2/2 has the second.
    expect(await sweep(clean, screens, { ...walk, shard: '2/2' })).toBe(2);
    expect(opened).toEqual(['result', 'recap']);
    expect(ran).toBe(1);
  });
});

describe('the sweep with a part, its floors and its errors', () => {
  it('demands the floors only of the screens it walks', async () => {
    const opened: string[] = [];
    const [first, second] = named(['a', 'b'], opened) as [SweepScreen, SweepScreen];
    // b's floor is for a size this walk does not look at: the walk says so, only in the part that
    // holds b (a floor of a screen in another part is not this part's to check). Each part is a
    // process of its own, with its own count.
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
    vi.resetModules();
    const fresh = (await import('./sweep.js')).sweep;
    await fresh(clean, screens, { ...walk, shard: '2/2', note });
    expect(notes).toEqual([expect.stringContaining('b’s floor "li" (D1) is left out')]);
    // Without a part, the whole walk says it, as before.
    notes.length = 0;
    await fresh(clean, screens, { ...walk, note });
    expect(notes).toHaveLength(1);
  });

  it('refuses a malformed part from the environment', async () => {
    vi.stubEnv('SK_SWEEP_SHARD', 'half');
    await expect(sweep(clean, named(['a'], []), walk)).rejects.toThrow(/is not i\/n/);
  });
});
