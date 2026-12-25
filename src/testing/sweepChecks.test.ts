// @vitest-environment jsdom
/**
 * @file   src/testing/sweepChecks.test.ts
 * @brief  A run of the sweep makes only the checks it is asked for, and screens may share one setup
 *         (v0.47.0, the owner's request of 2026-11-27).
 *
 * Responsibility: without `checks` a run makes all three (probe, floors, axe); `probe`, `floors`,
 *                 `axe` and `contrast` each make only theirs (axe's contrast rule alone is asked of
 *                 the finder, and what a finder of the game's own returns is filtered to it); `axe`
 *                 and `contrast` together are `axe`; an unknown name, an empty list and axe alone
 *                 with axe off are refused; a floor no look checks is refused only where the
 *                 floors are checked. A shared setup runs once for all the screens that carry it
 *                 (once per window size with `perSize`), the screens are looked at one after
 *                 another from it, and it fails once, naming them.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';
import { describe, expect, it } from 'vitest';

import { sweep, type SweepOptions, type SweepScreen } from './sweep.js';
import { sharedSetup } from './sweepShare.js';

// A page that counts what the sweep asks of it: probes, floor counts, and answers a floor with one
// item in sight and the probe with one small control.
function counting() {
  const calls = { probe: 0, floors: 0 };
  const fake = {
    setViewportSize: () => Promise.resolve(),
    getByTestId: () => ({ first: () => ({ isVisible: () => Promise.resolve(false) }) }),
    evaluate: (code: unknown, arg?: unknown) => {
      if (typeof code === 'string') {
        if (code.includes('return wholeItems(')) {
          calls.floors += 1;
          return Promise.resolve(1);
        }
        calls.probe += 1;
        return Promise.resolve({
          hScroll: false,
          outside: [],
          cut: [],
          smallTargets: ['a "x" 20x20'],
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
        });
      }
      return Promise.resolve((code as (a?: unknown) => unknown)(arg));
    },
  };
  return { page: fake as unknown as Page, calls };
}

const floor = { selector: 'li', least: 3, decision: 'D1' };
const screen: SweepScreen = {
  name: 'lobby',
  open: () => Promise.resolve(),
  floors: [floor],
};
const walk: SweepOptions = {
  axe: false,
  sizes: [{ width: 390, height: 844 }],
  fonts: [16],
  themes: ['light'],
};

// What an axe finder was asked, and what it answers.
function finder(answer: string[]) {
  const asked: unknown[] = [];
  return {
    axe: (_page: Page, run?: unknown) => {
      asked.push(run);
      return Promise.resolve(answer);
    },
    asked,
  };
}

const found = (run: Promise<number>): Promise<string> =>
  run.then(
    () => '',
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );

describe('the checks of a run', () => {
  it('make the full run without `checks`: the probe, the floors and axe', async () => {
    const w = counting();
    const axe = finder(['label: x']);
    const said = await found(sweep(w.page, [screen], { ...walk, axe: axe.axe }));
    expect(w.calls).toEqual({ probe: 1, floors: 1 });
    expect(axe.asked).toEqual([undefined]);
    expect(said).toContain('small control: a "x" 20x20');
    expect(said).toContain('too few in sight: li: 1 of at least 3 (D1)');
    expect(said).toContain('axe: label: x');
  });

  it('make only the probe, only the floors, only axe', async () => {
    const probeOnly = counting();
    const axe = finder(['label: x']);
    const options = { ...walk, axe: axe.axe };
    const one = await found(sweep(probeOnly.page, [screen], { ...options, checks: ['probe'] }));
    expect(probeOnly.calls).toEqual({ probe: 1, floors: 0 });
    expect([one.includes('small control'), one.includes('too few'), one.includes('axe:')]).toEqual([
      true,
      false,
      false,
    ]);
    expect(axe.asked).toEqual([]);
    const floorsOnly = counting();
    const two = await found(sweep(floorsOnly.page, [screen], { ...options, checks: ['floors'] }));
    expect(floorsOnly.calls).toEqual({ probe: 0, floors: 1 });
    expect([two.includes('small control'), two.includes('too few'), two.includes('axe:')]).toEqual([
      false,
      true,
      false,
    ]);
    const axeOnly = counting();
    const three = await found(sweep(axeOnly.page, [screen], { ...options, checks: ['axe'] }));
    expect(axeOnly.calls).toEqual({ probe: 0, floors: 0 });
    expect(three).toContain('axe: label: x');
    expect(axe.asked).toEqual([undefined]);
  });
});

describe('the checks of a run, axe and refusals', () => {
  it('ask axe for its contrast rule alone, and keep only that of a finder of the game’s own', async () => {
    const w = counting();
    const axe = finder(['label: x', 'color-contrast: .a']);
    const said = await found(
      sweep(w.page, [screen], { ...walk, axe: axe.axe, checks: ['contrast'] }),
    );
    expect(axe.asked).toEqual([{ contrastOnly: true }]);
    expect(said).toContain('axe: color-contrast: .a');
    expect(said).not.toContain('label');
    expect(w.calls).toEqual({ probe: 0, floors: 0 });
  });

  it('take `axe` with `contrast` as all of axe, and axe off whatever `checks` says', async () => {
    const both = finder(['label: x']);
    const said = await found(
      sweep(counting().page, [screen], { ...walk, axe: both.axe, checks: ['contrast', 'axe'] }),
    );
    expect([both.asked, said.includes('axe: label: x')]).toEqual([[undefined], true]);
    const off = counting();
    await found(sweep(off.page, [screen], { ...walk, checks: ['probe', 'axe'] }));
    expect(off.calls.probe).toBe(1);
  });

  it('refuse an unknown name, an empty list and axe alone where axe is off', async () => {
    const page = counting().page;
    await expect(sweep(page, [screen], { ...walk, checks: ['probes' as 'probe'] })).rejects.toThrow(
      /checks are probe, floors, axe, contrast, not "probes"/,
    );
    await expect(sweep(page, [screen], { ...walk, checks: [] })).rejects.toThrow(/no check/);
    await expect(sweep(page, [screen], { ...walk, checks: ['axe'] })).rejects.toThrow(/no check/);
  });

  it('refuse a floor no look checks only where the floors are checked', async () => {
    // A walk of the default sizes: a floor of another size would pass for ever.
    const far: SweepScreen = {
      ...screen,
      floors: [{ ...floor, sizes: [{ width: 1000, height: 1000 }] }],
    };
    const options: SweepOptions = { axe: false, fonts: [16], themes: ['light'] };
    expect(await found(sweep(counting().page, [far], options))).toContain('checked at no look');
    const probed = await found(sweep(counting().page, [far], { ...options, checks: ['probe'] }));
    expect(probed).not.toContain('checked at no look');
    expect(probed).toContain('small control');
  });
});

const sizes = [
  { width: 390, height: 844 },
  { width: 320, height: 568 },
];
// Every open and every setup, in order.
function walked(setupFails = false) {
  const log: string[] = [];
  const shared = sharedSetup(() => {
    log.push('setup');
    return setupFails ? Promise.reject(new Error('no match\nstack')) : Promise.resolve();
  });
  const each = sharedSetup(
    () => {
      log.push('setup per size');
      return Promise.resolve();
    },
    { perSize: true },
  );
  const named = (name: string, extra: Partial<SweepScreen> = {}): SweepScreen => ({
    name,
    open: () => {
      log.push(`open ${name}`);
      return Promise.resolve();
    },
    ...extra,
  });
  return { log, shared, each, named };
}
const options: SweepOptions = {
  axe: false,
  sizes,
  fonts: [16],
  themes: ['light'],
  checks: ['probe'],
};

describe('a setup shared by several screens', () => {
  it('runs once, and looks at its screens one after another, in the first one’s place', async () => {
    const w = walked();
    const screens = [
      w.named('result', { shared: w.shared }),
      w.named('lobby'),
      w.named('recap', { shared: w.shared }),
    ];
    const count = await found(sweep(counting().page, screens, options));
    expect(count).toContain('small control');
    expect(w.log).toEqual([
      'setup',
      'open result',
      'open result',
      'open recap',
      'open recap',
      'open lobby',
      'open lobby',
    ]);
  });

  it('runs before each size with `perSize`, every screen looked at in that size first', async () => {
    const w = walked();
    const screens = [w.named('result', { shared: w.each }), w.named('recap', { shared: w.each })];
    await found(sweep(counting().page, screens, options));
    expect(w.log).toEqual([
      'setup per size',
      'open result',
      'open recap',
      'setup per size',
      'open result',
      'open recap',
    ]);
  });

  it('fails once for all its screens, naming them, and looks at none of them', async () => {
    const w = walked(true);
    const screens = [
      w.named('result', { shared: w.shared }),
      w.named('recap', { shared: w.shared }),
    ];
    const said = await found(sweep(counting().page, screens, options));
    expect(said).toContain('the sweep found 1:\nresult, recap: its shared setup failed: no match');
    expect(w.log).toEqual(['setup']);
  });

  it('refuses a screen with its own setup and a shared one', async () => {
    const w = walked();
    const both = w.named('result', { shared: w.shared, setup: () => Promise.resolve() });
    await expect(sweep(counting().page, [both], options)).rejects.toThrow(
      /result has its own setup and a shared one/,
    );
  });
});
