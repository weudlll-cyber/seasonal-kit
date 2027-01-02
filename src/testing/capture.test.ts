/**
 * @file   src/testing/capture.test.ts
 * @brief  The walk of `capture` over screens, sizes, schemes and modes, on a stand-in page (test tools, step 2).
 *
 * Responsibility: `capture` takes each screen at each size in both schemes by default and gives the scheme to the
 *                 browser; a screen with `openEmbedded` is also taken embedded, in files of their own; the clock,
 *                 the seed and the fixtures are set before the screen opens, the seed once per page; the window's
 *                 ratio of 1.5 is set through the protocol and set back to 1; the clock moves where the screen asks;
 *                 `only` takes just the named screens and an unknown name is an error; a screen that does not open,
 *                 or changes by itself, is not comparable with the reason; an empty list is refused; a second
 *                 call adds to the take and a name given twice is refused; `captureScreens` is `capture` in light.
 *                 The page, the network wait, the motion wait and the theme are stood in: a real browser is
 *                 showcase/takes.spec.ts.
 * Depends on:     vitest, node:fs, node:os
 * Source:         `compareCaptureRun.test.ts` (K140), extended for the schemes, the modes and the determinism.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Page } from '@playwright/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { readTake } from './captureTake.js';
import { encodePng } from './png.js';
import type { SweepScreen } from './sweep.js';

vi.mock('./compareIdle.js', () => ({
  watchNetwork: () => ({ quiet: () => Promise.resolve(), stop: () => undefined }),
}));
vi.mock('./sweepMotion.js', () => ({ motionEnded: () => Promise.resolve() }));
// The page's rest is stood in: the first answers of a list, then true (the real read is captureStill.test.ts).
const rests = vi.hoisted(() => ({ answers: [] as boolean[] }));
vi.mock('./captureStill.js', () => ({
  waitStill: () => Promise.resolve(rests.answers.shift() ?? true),
}));
vi.mock('./screens.js', async (original) => ({
  ...(await original<typeof import('./screens.js')>()),
  applyTheme: () => Promise.resolve(),
}));

const { capture } = await import('./capture.js');
const { captureScreens } = await import('./compareCapture.js');

const white = (): Buffer =>
  encodePng({ width: 40, height: 40, data: new Uint8Array(40 * 40 * 4).fill(255) });
const dark = (): Buffer =>
  encodePng({ width: 40, height: 40, data: new Uint8Array(40 * 40 * 4).fill(0) });

// A page that records what it is told, and answers `shots` one after the other.
const PART = { name: 'ranking', left: 0, top: 0, right: 9, bottom: 9 };

function stand(shots: Buffer[]) {
  const said: string[] = [];
  const sent: object[] = [];
  const evaluated: unknown[] = [];
  const page = {
    setViewportSize: (s: { width: number; height: number }) => {
      said.push(`size ${String(s.width)}x${String(s.height)}`);
      return Promise.resolve();
    },
    clock: {
      setFixedTime: (at: Date) => {
        said.push(`clock ${at.toISOString()}`);
        return Promise.resolve();
      },
    },
    emulateMedia: (m: { colorScheme: string }) => {
      said.push(`scheme ${m.colorScheme}`);
      return Promise.resolve();
    },
    addInitScript: (script: string) => {
      said.push(script.includes('Math.random') ? 'seed' : 'script');
      return Promise.resolve();
    },
    context: () => ({
      newCDPSession: () =>
        Promise.resolve({
          send: (_: string, params: object) => {
            sent.push(params);
            return Promise.resolve();
          },
        }),
    }),
    evaluate: (run: unknown, arg: unknown) => {
      // The marked parts of the page (./captureParts): one, so a take carries them.
      if (String(run).includes('data-sk-part')) return Promise.resolve([PART]);
      evaluated.push(arg);
      return Promise.resolve();
    },
    locator: (selector: string) => ({
      first: () => ({
        evaluate: () => {
          said.push(`scroll ${selector}`);
          return Promise.resolve();
        },
      }),
    }),
    screenshot: () => Promise.resolve(shots.shift() ?? white()),
  };
  return { page: page as unknown as Page, said, sent, evaluated };
}

const folders: string[] = [];
const out = (): string => {
  const folder = mkdtempSync(join(tmpdir(), 'sk-capture-'));
  folders.push(folder);
  return folder;
};

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

const screen = (more: Partial<SweepScreen> = {}): SweepScreen => ({
  name: 'Round Result',
  open: () => Promise.resolve(),
  ...more,
});

const small = { width: 300, height: 200 };
const scaled = { width: 300, height: 200, scale: 1.5 };

describe('capture and the root font', () => {
  it('writes the marked parts of the page into the entry of a picture (picture review)', async () => {
    const one = stand([]);
    const entries = await capture(one.page, [screen()], {
      out: out(),
      sizes: [small],
      schemes: ['light'],
    });
    expect(entries[0]?.parts).toEqual([PART]);
  });

  it('sets the root font to 16 px before each picture, or to the px the call gives (K362)', async () => {
    const plain = stand([]);
    await capture(plain.page, [screen()], { out: out(), sizes: [small], schemes: ['light'] });
    expect(plain.evaluated).toContainEqual(expect.objectContaining({ size: 16 }));
    const large = stand([]);
    await capture(large.page, [screen()], {
      out: out(),
      sizes: [small],
      schemes: ['light'],
      rootFontPx: 32,
    });
    expect(large.evaluated).toContainEqual(expect.objectContaining({ size: 32 }));
    expect(large.evaluated).not.toContainEqual(expect.objectContaining({ size: 16 }));
  });
});

describe('capture', () => {
  it('takes a screen at a size in both schemes by default, in files named for them', async () => {
    const folder = out();
    const { page, said } = stand([]);
    const entries = await capture(page, [screen()], { out: folder, sizes: [small] });
    expect(entries.map((e) => [e.file, e.scheme, e.mode])).toEqual([
      ['round-result__300x200__light.png', 'light', 'alone'],
      ['round-result__300x200__dark.png', 'dark', 'alone'],
    ]);
    expect(readFileSync(join(folder, 'round-result__300x200__dark.png')).length).toBeGreaterThan(0);
    expect(said.filter((s) => s.startsWith('scheme'))).toEqual(['scheme light', 'scheme dark']);
    expect(readTake(folder)).toEqual(entries);
  });

  it('sets the clock, the seed and the fixtures before the screen opens, the seed once', async () => {
    const { page, said } = stand([]);
    await capture(page, [screen({ open: () => Promise.resolve(void said.push('open')) })], {
      out: out(),
      sizes: [small],
      fixtures: () => Promise.resolve(void said.push('fixtures')),
    });
    expect(said.indexOf('clock 2026-01-15T12:00:00.000Z')).toBeLessThan(said.indexOf('open'));
    expect(said.indexOf('seed')).toBeLessThan(said.indexOf('open'));
    expect(said.indexOf('fixtures')).toBeLessThan(said.indexOf('open'));
    expect(said.filter((s) => s === 'seed')).toHaveLength(1);
    expect(said.filter((s) => s === 'fixtures')).toHaveLength(2);
  });

  it('takes a screen with openEmbedded also embedded, in files of their own', async () => {
    const opened: string[] = [];
    const both = {
      ...screen({ open: () => Promise.resolve(void opened.push('alone')) }),
      openEmbedded: () => Promise.resolve(void opened.push('embedded')),
    };
    const entries = await capture(stand([]).page, [both], {
      out: out(),
      sizes: [small],
      schemes: ['light'],
    });
    expect(entries.map((e) => e.file)).toEqual([
      'round-result__300x200__light.png',
      'round-result__300x200__light__embedded.png',
    ]);
    expect(opened).toEqual(['alone', 'embedded']);
  });
});

describe('capture and the window', () => {
  it('scrolls the named element to the top before the picture, and only where the screen names one', async () => {
    const { page, said } = stand([]);
    const options = { out: out(), sizes: [small], schemes: ['light'] as const };
    await capture(page, [screen({ name: 'Plain' })], options);
    expect(said.some((s) => s.startsWith('scroll'))).toBe(false);
    await capture(page, [{ ...screen({ name: 'Scrolled' }), scrollTo: '.panel' }], options);
    expect(said).toContain('scroll .panel');
  });

  it('moves the fixed clock where the screen asks', async () => {
    const { page, said } = stand([]);
    await capture(page, [screen({ advanceClockMs: 6000 })], {
      out: out(),
      sizes: [small],
      schemes: ['light'],
    });
    expect(said).toContain('clock 2026-01-15T12:00:06.000Z');
  });

  it('sets a ratio of 1.5 through the protocol, and the ratio back to 1 after it', async () => {
    const { page, sent } = stand([]);
    await capture(page, [screen()], { out: out(), sizes: [scaled, small], schemes: ['light'] });
    const ratios = sent.map((p) => (p as { deviceScaleFactor: number }).deviceScaleFactor);
    expect(ratios.slice(0, 3)).toEqual([1.5, 1.5, 1.5]);
    expect(ratios.at(-1)).toBe(1);
  });

  it('takes only the named screens, and refuses a name the list lacks', async () => {
    const list = [screen({ name: 'One' }), screen({ name: 'Two' })];
    const entries = await capture(stand([]).page, list, {
      out: out(),
      sizes: [small],
      schemes: ['light'],
      only: ['Two'],
    });
    expect(entries.map((e) => e.screen)).toEqual(['Two']);
    await expect(capture(stand([]).page, list, { out: out(), only: ['Three'] })).rejects.toThrow(
      'no such screen to take: Three',
    );
  });
});

describe('capture and what it records', () => {
  it('records a screen that looks otherwise the second time, or does not open, as not comparable', async () => {
    const { page } = stand([white(), dark()]);
    const entries = await capture(
      page,
      [
        screen({ name: 'Clock' }),
        screen({ name: 'Broken', open: () => Promise.reject(new Error('no such button\nmore')) }),
      ],
      { out: out(), sizes: [small], schemes: ['light'] },
    );
    expect(entries[0]?.notComparable).toContain('it changes by itself');
    expect(entries[1]?.notComparable).toBe('it did not open: no such button');
  });

  it('records a screen that does not come to rest as not comparable, before and after its picture', async () => {
    const { page } = stand([]);
    rests.answers = [false, true, false];
    const entries = await capture(page, [screen({ name: 'Before' }), screen({ name: 'After' })], {
      out: out(),
      sizes: [small],
      schemes: ['light'],
    });
    expect(entries.map((e) => e.notComparable?.slice(0, 22))).toEqual([
      'it changes by itself a',
      'it changes by itself a',
    ]);
  });

  it('refuses an empty list of screens', async () => {
    await expect(capture(stand([]).page, [], { out: out() })).rejects.toThrow(
      'there are no screens to capture',
    );
  });

  it('adds a second call to the take and refuses a screen name given twice', async () => {
    const folder = out();
    const { page } = stand([]);
    const options = { out: folder, sizes: [small], schemes: ['light'] as const };
    await capture(page, [screen({ name: 'One' })], options);
    await capture(page, [screen({ name: 'Two' })], options);
    expect(readTake(folder).map((e) => e.screen)).toEqual(['One', 'Two']);
    await expect(capture(page, [screen({ name: 'One' })], options)).rejects.toThrow(
      'screen names given twice: One',
    );
  });
});

describe('captureScreens (the old entry)', () => {
  it('takes light only, as it always did', async () => {
    const entries = await captureScreens(stand([]).page, [screen()], {
      out: out(),
      sizes: [small],
    });
    expect(entries.map((e) => e.scheme)).toEqual(['light']);
  });
});
