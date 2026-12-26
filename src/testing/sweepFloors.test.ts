// @vitest-environment jsdom
/**
 * @file   src/testing/sweepFloors.test.ts
 * @brief  A screen's setup runs once before it opens, and a floor of visible items is held (K115,
 *         K116).
 *
 * Responsibility: the setup runs once per screen, before the first open, or with `setupPerSize`
 *                 once before each window size's looks; a failing one is one finding, what it
 *                 served is left and the rest seen. A floor reports the look that
 *                 shows too few, with the count and the decision (the first items where it says
 *                 `first`), holds only at its sizes and
 *                 fonts (16 px without any), may be allowed by name, and a floor that no look
 *                 checks stops the sweep; a walk with sizes of its own leaves out a floor of other
 *                 sizes and says so (v0.43.0). What counts as an item in sight is
 *                 ./sweepFloorsCount.test.ts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';
import { describe, expect, it, vi } from 'vitest';

import { sweep, type SweepScreen } from './sweep.js';

const CLEAN = {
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
};

// A page that logs what happens in order and shows `rows(width)` items of any list.
function walker(rows: (width: number) => number = () => 7) {
  const log: string[] = [];
  let width = 0;
  const fake = {
    setViewportSize: (s: { width: number }) => {
      width = s.width;
      return Promise.resolve();
    },
    evaluate: (code: unknown) => {
      if (typeof code === 'function' && code.name === 'wholeIn')
        return Promise.resolve(rows(width));
      // A page function (the root font, the motion's look) finds nothing here.
      if (typeof code !== 'string') return Promise.resolve(null);
      return Promise.resolve(CLEAN);
    },
    getByTestId: () => ({ first: () => ({ isVisible: () => Promise.resolve(false) }) }),
  };
  return { page: fake as unknown as Page, log };
}

const desktop = { width: 1280, height: 720 };
const phone = { width: 320, height: 568 };
const one = { axe: false, sizes: [desktop], fonts: [16], themes: ['light'] } as const;

describe('a screen’s setup', () => {
  const screen = (log: string[], name: string, fails = false): SweepScreen => ({
    name,
    setup: () => {
      log.push(`setup ${name}`);
      return fails ? Promise.reject(new Error('429 too many\ndetail')) : Promise.resolve();
    },
    open: () => {
      log.push(`open ${name}`);
      return Promise.resolve();
    },
  });

  it('runs once for each screen, before its looks', async () => {
    const w = walker();
    await sweep(w.page, [screen(w.log, 'a'), screen(w.log, 'b')], { ...one, fonts: [16, 32] });
    expect(w.log).toEqual(['setup a', 'open a', 'open a', 'setup b', 'open b', 'open b']);
  });

  it('that fails is one finding: its screen is left, the next one seen', async () => {
    const w = walker();
    const run = sweep(w.page, [screen(w.log, 'a', true), screen(w.log, 'b')], one);
    await expect(run).rejects.toThrow('the sweep found 1:\na: its setup failed: 429 too many');
    expect(w.log).toEqual(['setup a', 'setup b', 'open b']);
  });

  const twice = { axe: false, sizes: [desktop, phone], fonts: [16, 32] } as const;

  it('runs once before each size’s looks where asked, fonts and themes sharing it', async () => {
    const w = walker();
    const per = { ...screen(w.log, 'a'), setupPerSize: true };
    await sweep(w.page, [per], { ...twice, themes: ['light'] });
    expect(w.log).toEqual(['setup a', 'open a', 'open a', 'setup a', 'open a', 'open a']);
    // The default walk's dark looks share their size's run; an edge of the same size does too.
    w.log.length = 0;
    await sweep(w.page, [per], { axe: false, edges: [{ width: 390, height: 844 }] });
    expect(w.log.filter((l) => l === 'setup a')).toHaveLength(5);
    expect(w.log.filter((l) => l === 'open a')).toHaveLength(14);
  });

  it('that fails for a size is one finding for it, and the next size is seen', async () => {
    const w = walker();
    let runs = 0;
    const flaky: SweepScreen = {
      ...screen(w.log, 'a'),
      setupPerSize: true,
      setup: () => (runs++ === 0 ? Promise.reject(new Error('429')) : Promise.resolve()),
    };
    await expect(sweep(w.page, [flaky], { ...twice, themes: ['light'] })).rejects.toThrow(
      /found 1:\na 1280x720: its setup failed: 429$/,
    );
    expect(w.log).toEqual(['open a', 'open a']);
  });
});

const guesses = (more: object = {}): SweepScreen => ({
  name: 'round',
  open: () => Promise.resolve(),
  floors: [{ selector: '.guess', least: 26, decision: 'O109', sizes: [desktop], ...more }],
});
const both = { axe: false, sizes: [desktop, phone], themes: ['light'] } as const;

describe('a floor of visible items', () => {
  it('reports the look that shows too few, at its sizes and at 16 px only', async () => {
    const run = sweep(walker(() => 8).page, [guesses()], both);
    await expect(run).rejects.toThrow(
      'the sweep found 1:\nround 1280x720 16px light: too few in sight: .guess: 8 of at least 26 (O109)',
    );
  });

  it('passes with enough, holds at every size and the named fonts, and may be allowed', async () => {
    await expect(sweep(walker(() => 26).page, [guesses()], both)).resolves.toBe(4);
    const every = guesses({ sizes: undefined, fonts: [16, 32] });
    await expect(sweep(walker(() => 8).page, [every], both)).rejects.toThrow(/found 4:/);
    const allowed = { ...guesses(), allow: ['too few in sight: .guess'] };
    await expect(sweep(walker(() => 8).page, [allowed], both)).resolves.toBe(4);
  });

  it('asks the page for the first items where the floor says so', async () => {
    // The page answers 3 only to a count of the first items.
    const w = walker();
    const page = {
      ...w.page,
      evaluate: (code: unknown, arg?: { leading?: boolean }) =>
        Promise.resolve(
          typeof code === 'function' && code.name === 'wholeIn'
            ? arg?.leading === true
              ? 3
              : 7
            : typeof code !== 'string'
              ? null
              : CLEAN,
        ),
    } as unknown as Page;
    const run = sweep(page, [guesses({ least: 5, first: true })], { ...both, sizes: [desktop] });
    await expect(run).rejects.toThrow('too few in sight: .guess: 3 of the first 5 (O109)');
  });
});

describe('a floor in a narrowed walk', () => {
  const absent = 'round’s floor ".guess" (O109)';

  it('is left out, and said, in a walk whose own sizes lack all of its sizes', async () => {
    const said: string[] = [];
    const note = (line: string): void => void said.push(line);
    const narrow = { ...both, sizes: [phone], note };
    await expect(sweep(walker(() => 0).page, [guesses()], narrow)).resolves.toBe(2);
    expect(said).toEqual([`sweep: ${absent} is left out: none of its sizes is in this walk`]);
  });

  it('says it on the error stream without a `note`', async () => {
    const wrote = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    await sweep(walker().page, [guesses()], { ...both, sizes: [phone] });
    expect(wrote).toHaveBeenCalledWith(expect.stringContaining(`${absent} is left out`));
    wrote.mockRestore();
  });

  it('stops the sweep where no look would check it, in the full walk or for its font', async () => {
    const elsewhere = guesses({ sizes: [{ width: 800, height: 600 }] });
    await expect(sweep(walker().page, [elsewhere], { axe: false })).rejects.toThrow(
      `${absent} is checked at no look`,
    );
    // Its size is walked, but not its font: nothing was narrowed away by the sizes.
    const large = sweep(walker().page, [guesses({ fonts: [48] })], both);
    await expect(large).rejects.toThrow(`${absent} is checked at no look`);
    // A floor that names no size at all is a mistake in any walk.
    const none = sweep(walker().page, [guesses({ sizes: [] })], both);
    await expect(none).rejects.toThrow(`${absent} is checked at no look`);
  });
});
