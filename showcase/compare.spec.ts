/**
 * @file   showcase/compare.spec.ts
 * @brief  The compare tool's capture in a real browser (v0.51.0, K140).
 *
 * Responsibility: `captureScreens` on small pages of its own: a screen taken twice, the same, is
 *                 unchanged at both sizes; a box that moved between the two runs is changed, with
 *                 the changed area outlined in one side-by-side image; a running clock is not
 *                 comparable, with the reason, never changed; a screen that does not open is not
 *                 comparable; a screen's setup runs once per size where asked; only the screens
 *                 given are taken, at 1920x950 and 390x844 and a 16 px root font. Since v0.52.1
 *                 time stands still (a `Date.now()` clock is unchanged), a `data-sk-volatile`
 *                 element is masked, and a second call into one folder adds to it. Everything is
 *                 written to a folder of this test's own, which is deleted at the end.
 * Depends on:     @playwright/test, ../src/testing/compareCapture, compareRun, png
 * Source:         new in the kit.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import { captureScreens, COMPARE_INSTANT, COMPARE_SIZES } from '../src/testing/compareCapture.js';
import { compareCaptures } from '../src/testing/compareRun.js';
import { decodePng } from '../src/testing/png.js';
import type { SweepScreen } from '../src/testing/sweep.js';

const box = (left: number): SweepScreen => ({
  name: 'The box',
  open: (page) =>
    page.setContent(
      `<body style="margin:0"><div style="position:absolute;left:${String(left)}px;top:40px;width:120px;height:60px;background:#114477"></div></body>`,
    ),
});

const clock: SweepScreen = {
  name: 'The clock',
  open: (page) =>
    page.setContent(
      '<body><p id="c"></p><script>setInterval(() => { c.textContent = String(performance.now()); }, 20);</script></body>',
    ),
};

const broken: SweepScreen = {
  name: 'The broken one',
  open: () => Promise.reject(new Error('no such page\nand a call log')),
};

let base = '';
test.beforeAll(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-compare-spec-'));
});
test.afterAll(() => {
  rmSync(base, { recursive: true, force: true });
});

const meta = { game: 'demo', kit: '0.51.0', base: 'origin/master' };

test('the same screen twice is unchanged, a moved box is changed and outlined, a clock is not comparable', async ({
  page,
}) => {
  // Three runs of three screens at two sizes, each a real browser look: slow on a loaded machine.
  test.setTimeout(120_000);
  const [oldDir, newDir, same, out] = ['old', 'new', 'same', 'out'].map((n) => join(base, n)) as [
    string,
    string,
    string,
    string,
  ];
  const quick = { settleMs: 300 };
  const before = await captureScreens(page, [box(40), clock, broken], { out: oldDir, ...quick });
  await captureScreens(page, [box(240), clock, broken], { out: newDir, ...quick });
  await captureScreens(page, [box(40)], { out: same, ...quick });
  // Two sizes for each screen, at the sizes of the comparison.
  expect(COMPARE_SIZES.map((s) => `${String(s.width)}x${String(s.height)}`)).toEqual([
    '1920x950',
    '390x844',
  ]);
  expect(before.map((e) => `${e.screen} @ ${e.size}`)).toEqual([
    'The box @ 1920x950',
    'The box @ 390x844',
    'The clock @ 1920x950',
    'The clock @ 390x844',
    'The broken one @ 1920x950',
    'The broken one @ 390x844',
  ]);
  // The same screen against itself: nothing changed.
  expect(compareCaptures(oldDir, same, join(base, 'unchanged'), meta).changed).toEqual([]);

  const result = compareCaptures(oldDir, newDir, out, meta);
  expect(result.changed.map((v) => `${v.screen} @ ${v.size}`)).toEqual([
    'The box @ 1920x950',
    'The box @ 390x844',
  ]);
  expect(result.notComparable.map((v) => v.screen)).toEqual([
    'The clock',
    'The clock',
    'The broken one',
    'The broken one',
  ]);
  expect(result.notComparable[0]?.reason).toContain('changes by itself');
  expect(result.notComparable[2]?.reason).toBe('it did not open: no such page');
  // The side-by-side picture: old and new, the changed area outlined in magenta.
  const both = decodePng(readFileSync(join(out, 'changed', 'the-box__1920x950.png')));
  expect(both.width).toBe(1920 * 2 + 24);
  const magenta = [...both.data].reduce(
    (n, _, i) =>
      i % 4 === 0 && both.data[i] === 255 && both.data[i + 1] === 0 && both.data[i + 2] === 255
        ? n + 1
        : n,
    0,
  );
  expect(magenta).toBeGreaterThan(500);
  // The root font was 16 px when the pictures were taken.
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(
    '16px',
  );
});

// A clock on Date.now() and a counter the game marks volatile: the kit's effect, not random data.
const dated: SweepScreen = {
  name: 'Dated',
  open: (page) =>
    page.setContent(
      '<body><p id="d"></p><p id="v" data-sk-volatile></p><script>setInterval(() => { d.textContent = new Date(Date.now()).toISOString(); v.textContent = String(Math.random()); }, 20);</script></body>',
    ),
};

test('time stands still, a volatile element is masked, and a second call adds to the folder', async ({
  page,
}) => {
  const [one, two] = [join(base, 'time-1'), join(base, 'time-2')] as const;
  const quick = { settleMs: 300 };
  const first = await captureScreens(page, [dated], { out: one, ...quick });
  await captureScreens(page, [dated], { out: two, ...quick });
  // Taken twice a moment apart, and in two runs: the same picture, though the page keeps ticking.
  expect(first.every((e) => e.notComparable === undefined)).toBe(true);
  expect(compareCaptures(one, two, join(base, 'time-out'), meta).changed).toEqual([]);
  expect(await page.evaluate(() => new Date().toISOString())).toBe(COMPARE_INSTANT);
  // A second call into the same folder adds to captures.json; a name given twice is refused.
  await captureScreens(page, [{ ...box(10), name: 'Other' }], { out: one, ...quick });
  const names = (
    JSON.parse(readFileSync(join(one, 'captures.json'), 'utf8')) as { screen: string }[]
  ).map((e) => e.screen);
  expect(names).toEqual(['Dated', 'Dated', 'Other', 'Other']);
  await expect(captureScreens(page, [dated], { out: one, ...quick })).rejects.toThrow(
    'screen names given twice: Dated',
  );
});

test('data that arrives after the screen opened is on it before the first picture', async ({
  page,
}) => {
  // Rows from a request that answers after 1.3 s: the picture waits, so the screen is comparable.
  await page.route('http://example.org/rows', async (route) => {
    await new Promise((done) => setTimeout(done, 1300));
    await route.fulfill({ contentType: 'text/plain', body: 'row one row two row three' });
  });
  const board: SweepScreen = {
    name: 'Board',
    open: (p) =>
      p.setContent(
        '<body style="margin:0"><p id="r" style="font:24px sans-serif"></p><script>fetch("http://example.org/rows").then((r) => r.text()).then((t) => { r.textContent = t; });</script></body>',
      ),
  };
  const out = join(base, 'late');
  const entries = await captureScreens(page, [board], { out, settleMs: 300 });
  expect(entries.map((e) => e.notComparable)).toEqual([undefined, undefined]);
  const shot = decodePng(readFileSync(join(out, 'board__1920x950.png')));
  // The rows are painted: without the wait the picture is the empty white page.
  const dark = [...shot.data].filter((v, i) => i % 4 === 0 && v < 100).length;
  expect(dark).toBeGreaterThan(200);
});

test('a setup runs once for each size where asked, and no screens at all is refused', async ({
  page,
}) => {
  const sizes: string[] = [];
  const screen: SweepScreen = {
    ...box(10),
    name: 'With setup',
    setupPerSize: true,
    setup: (p) => {
      sizes.push(String(p.viewportSize()?.width));
      return Promise.resolve();
    },
  };
  await captureScreens(page, [screen], { out: join(base, 'setup'), settleMs: 50 });
  expect(sizes).toHaveLength(2);
  await expect(captureScreens(page, [], { out: join(base, 'none') })).rejects.toThrow('no screens');
});
