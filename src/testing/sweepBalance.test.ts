// @vitest-environment jsdom
/**
 * @file   src/testing/sweepBalance.test.ts
 * @brief  The sweep says where it is at least once a minute, and splits its parts by what the units took (v0.69.0).
 *
 * Responsibility: `startProgress` writes a line on its timer with the part, the look and the seconds, and not after
 *                 `stop`; `readTimes` / `weigher` / `writeTimes` keep and read back the seconds per unit (none for no
 *                 file, a refusal for a file that is no record of seconds, the mean for a unit not seen);
 *                 `shardUnits` with weights gives each unit to the lightest part, so the parts end about equally
 *                 long, all the parts together hold every unit once, equal weights give every n-th unit as before;
 *                 `sweep` writes the seconds of each unit it walked, splits by a times file, and says its look while
 *                 it waits. Each test loads the modules afresh: a new process's count starts at 0.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (night chain of 2026-12-29, piece 3).
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Page } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { SweepOptions, SweepScreen } from './sweep.js';
import { startProgress } from './sweepProgress.js';
import { keyOf, readTimes, weigher, writeTimes } from './sweepTimes.js';

let shardUnits: typeof import('./sweepShard.js').shardUnits;
let sweep: typeof import('./sweep.js').sweep;

beforeEach(async () => {
  vi.resetModules();
  ({ shardUnits } = await import('./sweepShard.js'));
  ({ sweep } = await import('./sweep.js'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const folder = (): string => mkdtempSync(join(tmpdir(), 'sk-sweep-times-'));

describe('startProgress', () => {
  it('writes the part, the look and the seconds every period, and stops when told', () => {
    vi.useFakeTimers();
    let now = 0;
    const lines: string[] = [];
    const progress = startProgress(
      '2/3',
      (line) => void lines.push(line),
      60_000,
      () => now,
    );
    progress.at('lobby 390x844 16px light');
    now = 60_000;
    vi.advanceTimersByTime(60_000);
    now = 120_000;
    vi.advanceTimersByTime(60_000);
    expect(lines).toEqual([
      'sweep progress: part 2/3, lobby 390x844 16px light, 60 s',
      'sweep progress: part 2/3, lobby 390x844 16px light, 120 s',
    ]);
    progress.stop();
    vi.advanceTimersByTime(180_000);
    expect(lines).toHaveLength(2);
  });

  it('names the start before any look, and uses a minute by default', () => {
    vi.useFakeTimers();
    const lines: string[] = [];
    const progress = startProgress('all', (line) => void lines.push(line));
    vi.advanceTimersByTime(59_999);
    expect(lines).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(lines).toEqual([expect.stringContaining('part all, starting,')]);
    progress.stop();
  });
});

describe('the times of the units', () => {
  it('keys a unit by its screens’ names', () => {
    expect(keyOf([{ name: 'lobby' }])).toBe('lobby');
    expect(keyOf([{ name: 'result' }, { name: 'recap' }])).toBe('result+recap');
  });

  it('reads back what was written, and nothing for no file', () => {
    const file = join(folder(), 'times.json');
    writeTimes(file, { lobby: 4.2, 'result+recap': 11 });
    expect(readTimes(file)).toEqual({ lobby: 4.2, 'result+recap': 11 });
    expect(readTimes(join(folder(), 'none.json'))).toEqual({});
    expect(readTimes(undefined)).toEqual({});
    expect(readTimes('')).toEqual({});
  });

  it('refuses a file that is no record of seconds', () => {
    const file = join(folder(), 'times.json');
    for (const bad of ['[1, 2]', '{"lobby": "4"}', 'null', '3']) {
      writeFileSync(file, bad);
      expect(() => readTimes(file), bad).toThrow(/not a record of seconds/);
    }
  });

  it('weighs a unit as measured, one not seen at the mean, and 1 with nothing measured', () => {
    const weigh = weigher({ a: 2, b: 6 });
    expect([weigh('a'), weigh('b'), weigh('c')]).toEqual([2, 6, 4]);
    expect(weigher({})('x')).toBe(1);
  });
});

// Every part as a process of its own over the same calls: what each walked.
async function partsOf(
  calls: readonly (readonly string[])[],
  parts: number,
  weigh: (unit: string) => number,
): Promise<string[][]> {
  const walked: string[][] = [];
  for (let part = 1; part <= parts; part += 1) {
    vi.resetModules();
    const fresh = (await import('./sweepShard.js')).shardUnits;
    walked.push(calls.flatMap((call) => fresh(call, `${String(part)}/${String(parts)}`, weigh)));
  }
  return walked;
}

describe('shardUnits with weights', () => {
  const seconds: Record<string, number> = { a: 50, b: 10, c: 10, d: 10, e: 10, f: 10 };
  const weigh = (unit: string): number => seconds[unit] ?? 1;
  const units = Object.keys(seconds);
  const length = (walked: string[]): number => walked.reduce((sum, u) => sum + weigh(u), 0);

  it('gives each unit to the lightest part, so the parts are about equally long', async () => {
    const walked = await partsOf([units], 2, weigh);
    expect(walked).toEqual([['a'], ['b', 'c', 'd', 'e', 'f']]);
    expect(walked.map(length)).toEqual([50, 50]);
    // By count the same walk is 80 s against 20 s.
    const byCount = await partsOf([units], 2, () => 1);
    expect(byCount.map(length)).toEqual([70, 30]);
  });

  it('holds every unit once over the parts, whatever the calls are', async () => {
    const shapes = [[units], units.map((u) => [u]), [['a'], ['b', 'c'], ['d', 'e', 'f']]];
    for (const calls of shapes) {
      for (const parts of [1, 2, 3, 4, 7]) {
        const walked = await partsOf(calls, parts, weigh);
        expect(walked.flat().sort()).toEqual(units);
      }
    }
  });

  it('is every n-th unit where the weights are equal, as it was', async () => {
    expect(await partsOf([['a', 'b', 'c', 'd', 'e', 'f', 'g']], 3, () => 5)).toEqual([
      ['a', 'd', 'g'],
      ['b', 'e'],
      ['c', 'f'],
    ]);
  });

  it('refuses a malformed part, and keeps everything without one', () => {
    expect(() => shardUnits(['a'], '0/3', weigh)).toThrow(/is not i\/n/);
    expect(shardUnits(['a', 'b'], undefined, weigh)).toEqual(['a', 'b']);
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

describe('the sweep with times', () => {
  it('writes the seconds of each unit it walked, over every call, and splits by a file of them', async () => {
    const file = join(folder(), 'times.json');
    const opened: string[] = [];
    await sweep(clean, named(['a', 'b'], opened), { ...walk, times: file });
    await sweep(clean, named(['c'], opened), { ...walk, times: file });
    const written = readTimes(file);
    expect(Object.keys(written)).toEqual(['a', 'b', 'c']);
    expect(Object.values(written).every((s) => s >= 0)).toBe(true);
    // A part takes the units by those seconds: a is the long one and stands alone in part 1.
    const balance = join(folder(), 'balance.json');
    writeFileSync(balance, JSON.stringify({ a: 30, b: 10, c: 10, d: 10 }));
    vi.resetModules();
    const fresh = (await import('./sweep.js')).sweep;
    const walked: string[] = [];
    await fresh(clean, named(['a', 'b', 'c', 'd'], walked), { ...walk, shard: '1/2', balance });
    expect(walked).toEqual(['a']);
  });

  it('takes the file from the environment, and writes none where none is named', async () => {
    const file = join(folder(), 'times.json');
    vi.stubEnv('SK_SWEEP_TIMES', file);
    await sweep(clean, named(['a'], []), walk);
    expect(Object.keys(readTimes(file))).toEqual(['a']);
    vi.stubEnv('SK_SWEEP_TIMES', '');
    writeFileSync(file, '{}');
    await sweep(clean, named(['b'], []), walk);
    expect(readFileSync(file, 'utf8')).toBe('{}');
  });

  it('says its look while it waits, and stops saying it when it ends', async () => {
    vi.useFakeTimers();
    const lines: string[] = [];
    let release: () => void = () => undefined;
    const slow: SweepScreen = {
      name: 'lobby',
      open: () =>
        new Promise<void>((done) => {
          release = done;
        }),
    };
    const run = sweep(clean, [slow], {
      ...walk,
      note: (l) => void lines.push(l),
      progressEveryMs: 1000,
    });
    await vi.advanceTimersByTimeAsync(2500);
    expect(lines).toEqual([
      expect.stringContaining('part all, lobby 390x844 16px light,'),
      expect.stringContaining('part all, lobby 390x844 16px light,'),
    ]);
    release();
    await run;
    await vi.advanceTimersByTimeAsync(5000);
    expect(lines).toHaveLength(2);
  });
});
