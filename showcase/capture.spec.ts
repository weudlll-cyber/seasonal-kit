/**
 * @file   showcase/capture.spec.ts
 * @brief  `capture` and `compare` in a real browser: the sizes, the verdicts, the server's badge (v0.51.0, K140;
 *         test tools, step 2).
 *
 * Responsibility: `capture` on small pages of its own: a screen taken twice, the same, is unchanged at every
 *                 size; a box that moved between two takes is changed, with the changed area outlined in one
 *                 side-by-side image; a running clock is not comparable, with the reason, never changed; a
 *                 screen that does not open is not comparable. The sizes are 1920x950, 390x844 and the
 *                 owner's two windows 1280x630 and 1279x663 at a device pixel ratio of 1.5 (the pictures are
 *                 their CSS size, and a size after them is at 1 again), at a 16 px root font. Under
 *                 `sk-compare` only the game and commit under test are pictured. The rest of the tool (time,
 *                 seed, schemes, embedded, `only`, fixtures) is ./captureModes.spec.ts. Everything is written
 *                 to a folder of this test's own, which is deleted at the end.
 * Depends on:     @playwright/test, ../src/testing/capture, compareTakes, png, ./capturePages
 * Source:         `compare.spec.ts` (v0.51.0 to v0.60.6).
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { capture, TAKE_SIZES } from '../src/testing/capture.js';
import { compareTakes, type Verdict } from '../src/testing/compareTakes.js';
import { decodePng } from '../src/testing/png.js';
import { sizeName } from '../src/testing/screens.js';
import type { SweepScreen } from '../src/testing/sweep.js';

import { box, broken, clock } from './capturePages.js';
import { expect, test } from './csp.js';

// capture drives Chromium (it sets the pixel ratio by CDP and the root font on the open page), so the
// nightly Firefox and WebKit runs (browsers.yml) leave this file out.
test.skip(({ browserName }) => browserName !== 'chromium', 'capture is a Chromium tool');

let base = '';
test.beforeAll(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-capture-spec-'));
});
test.afterAll(() => {
  rmSync(base, { recursive: true, force: true });
});

// The take options of most tests: light only, so the counts are per size.
const light = { schemes: ['light'] as const, settleMs: 300 };
const sizes = ['1920x950', '390x844', '1280x630@1.5', '1279x663@1.5'];

// Under sk-compare the capture asks the server who it is, before the first picture (K178).
test('under sk-compare only the game and commit under test are pictured', async ({ page }) => {
  const served: SweepScreen = { name: 'Served', open: (on) => on.goto('/').then(() => undefined) };
  const take = (screen: SweepScreen, out: string): Promise<unknown> =>
    capture(page, [screen], {
      out: join(base, out),
      sizes: [{ width: 390, height: 844 }],
      schemes: ['light'],
      settleMs: 100,
    });
  try {
    process.env['SK_COMPARE_GAME'] = 'demo';
    process.env['SK_COMPARE_SIDE'] = 'new';
    await take(served, 'own');
    // A page without a badge is taken for the old state only.
    await expect(take(box(40), 'none')).rejects.toThrow('no build badge');
    process.env['SK_COMPARE_SIDE'] = 'old';
    await take(box(40), 'old-state');
    process.env['SK_COMPARE_GAME'] = 'other';
    await expect(take(served, 'foreign')).rejects.toThrow('Nothing was measured');
  } finally {
    delete process.env['SK_COMPARE_GAME'];
    delete process.env['SK_COMPARE_SIDE'];
  }
});

// Three takes of three screens at four sizes, each a real browser look: slow on a loaded machine.
async function threeTakes(page: Parameters<typeof capture>[0], tag: string): Promise<string[]> {
  const dirs = ['master', 'branch', 'same'].map((n) => join(base, `${n}-${tag}`)) as [
    string,
    string,
    string,
  ];
  await capture(page, [box(40), clock, broken], { out: dirs[0], ...light });
  await capture(page, [box(240), clock, broken], { out: dirs[1], ...light });
  await capture(page, [box(40)], { out: dirs[2], ...light });
  return dirs;
}

test('the sizes are the four windows, and the pictures are the windows’ own size', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const [master] = await threeTakes(page, 'sizes');
  expect(TAKE_SIZES.map(sizeName)).toEqual(sizes);
  const width = (file: string): number => decodePng(readFileSync(join(master ?? '', file))).width;
  expect(sizes.map((z) => width(`the-box__${z}__light.png`))).toEqual([1920, 390, 1280, 1279]);
  // The root font was 16 px when the pictures were taken.
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(
    '16px',
  );
});

const kinds = (v: Verdict, kind: string) => v.results.filter((r) => r.kind === kind);

test('the same screen twice is unchanged, a moved box is changed and outlined, a clock is not comparable', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const [master = '', branch = '', same = ''] = await threeTakes(page, 'verdict');
  const against = (label: string, dir: string, out: string): Verdict =>
    compareTakes(
      [
        { label: 'master', dir: master },
        { label, dir },
      ],
      join(base, out),
    );
  // The same screen against itself: nothing changed.
  expect(kinds(against('same', same, 'unchanged'), 'changed')).toEqual([]);

  const verdict = against('branch', branch, 'out');
  expect(kinds(verdict, 'changed').map((r) => `${r.screen} @ ${r.size}`)).toEqual(
    sizes.map((z) => `The box @ ${z}`),
  );
  const loose = kinds(verdict, 'notComparable');
  expect(loose.map((r) => r.screen)).toEqual([
    ...sizes.map(() => 'The clock'),
    ...sizes.map(() => 'The broken one'),
  ]);
  expect(loose[0]?.reason).toContain('changes by itself');
  expect(loose[4]?.reason).toBe('it did not open: no such page');
  // The side-by-side picture: master and branch, the changed area outlined in magenta.
  const image = join(base, 'out', 'changed', 'branch', 'the-box__1920x950__light.png');
  const both = decodePng(readFileSync(image));
  expect(both.width).toBe(1920 * 2 + 24);
  const magenta = [...both.data].reduce(
    (n, _, i) =>
      i % 4 === 0 && both.data[i] === 255 && both.data[i + 1] === 0 && both.data[i + 2] === 255
        ? n + 1
        : n,
    0,
  );
  expect(magenta).toBeGreaterThan(500);
});

// The window's pixel ratio when the screen opened: the owner's two windows are taken at 1.5, and the
// size after them (the next screen's first) at 1 again.
test('the owner’s two windows are at a device pixel ratio of 1.5, the others at 1', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const ratios: number[] = [];
  const watched = (name: string): SweepScreen => ({
    ...box(10),
    name,
    open: async (p) => {
      await box(10).open(p);
      ratios.push(await p.evaluate(() => devicePixelRatio));
    },
  });
  await capture(page, [watched('One'), watched('Two')], {
    out: join(base, 'ratio'),
    schemes: ['light'],
    settleMs: 50,
  });
  expect(ratios).toEqual([1, 1, 1.5, 1.5, 1, 1, 1.5, 1.5]);
});
