/**
 * @file   showcase/captureModes.spec.ts
 * @brief  `capture`'s determinism and modes in a real browser (v0.52.1 to v0.60.6, K140; test tools, step 2).
 *
 * Responsibility: time stands still (a `Date.now()` clock is the same in two takes), `Math.random` is seeded (two
 *                 takes of a random drawing are the same picture), a `data-sk-volatile` element is masked, and a
 *                 second call into one folder adds to it; the colour scheme reaches the page's media query in
 *                 light and dark, and a screen is also taken embedded in a picture of its own; `only` takes the
 *                 named screens and a fixture answers outside data before the screen opens; a screen that
 *                 advances on time reaches its end where its clock is moved on; data that arrives after the
 *                 screen opened is on it before the first picture; a setup runs once per size where asked, and
 *                 no screens at all is refused. Everything is written to a folder of this test's own, which is
 *                 deleted at the end.
 * Depends on:     @playwright/test, ../src/testing/capture, captureDeterminism, captureTake, compareTakes, png,
 *                 ./capturePages
 * Source:         `compare.spec.ts` (v0.52.1 to v0.60.6), extended for the schemes, the modes, the seed and `only`.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { capture } from '../src/testing/capture.js';
import { instantAfter, TAKE_INSTANT } from '../src/testing/captureDeterminism.js';
import { readTake } from '../src/testing/captureTake.js';
import { compareTakes } from '../src/testing/compareTakes.js';
import { decodePng } from '../src/testing/png.js';
import type { SweepScreen } from '../src/testing/sweep.js';

import { box, ceremony, dated, themed } from './capturePages.js';
import { expect, test } from './csp.js';

// capture drives Chromium (it sets the pixel ratio by CDP and the root font on the open page), so the
// nightly Firefox and WebKit runs (browsers.yml) leave this file out.
test.skip(({ browserName }) => browserName !== 'chromium', 'capture is a Chromium tool');

let base = '';
test.beforeAll(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-capture-modes-'));
});
test.afterAll(() => {
  rmSync(base, { recursive: true, force: true });
});

const light = { schemes: ['light'] as const, settleMs: 300 };
const phone = { width: 390, height: 844 };

test('time stands still and random numbers are seeded: two takes of a ticking page are the same', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const [one, two] = [join(base, 'time-1'), join(base, 'time-2')] as const;
  const first = await capture(page, [dated], { out: one, ...light });
  // A screen filled in with `setContent` starts no new page, so the timers of the last one would still run
  // and draw numbers from the seed: the second take starts on an empty page, as a screen that opens by
  // address does.
  await page.goto('about:blank');
  await capture(page, [dated], { out: two, ...light });
  // Taken twice a moment apart, and in two takes: the same picture, though the page keeps ticking and
  // draws with Math.random.
  expect(first.every((e) => e.notComparable === undefined)).toBe(true);
  const verdict = compareTakes(
    [
      { label: 'one', dir: one },
      { label: 'two', dir: two },
    ],
    join(base, 'time-out'),
  );
  expect(verdict.results.filter((r) => r.kind === 'changed')).toEqual([]);
  expect(await page.evaluate(() => new Date().toISOString())).toBe(TAKE_INSTANT);
});

test('a second call adds to the folder, and a name given twice is refused', async ({ page }) => {
  test.setTimeout(120_000);
  const out = join(base, 'second');
  await capture(page, [dated], { out, sizes: [phone], ...light });
  await capture(page, [{ ...box(10), name: 'Other' }], { out, sizes: [phone], ...light });
  expect(readTake(out).map((e) => e.screen)).toEqual(['Dated', 'Other']);
  await expect(capture(page, [dated], { out, sizes: [phone], ...light })).rejects.toThrow(
    'screen names given twice: Dated',
  );
});

test('both schemes reach the page, and the embedded form is its own picture', async ({ page }) => {
  test.setTimeout(120_000);
  const out = join(base, 'schemes');
  const entries = await capture(page, [themed], { out, sizes: [phone], settleMs: 100 });
  expect(entries.map((e) => `${e.scheme} ${e.mode}`)).toEqual([
    'light alone',
    'light embedded',
    'dark alone',
    'dark embedded',
  ]);
  const corner = (file: string): number => decodePng(readFileSync(join(out, file))).data[0] ?? -1;
  expect(corner('themed__390x844__light.png')).toBe(255);
  expect(corner('themed__390x844__dark.png')).toBe(0);
  expect(corner('themed__390x844__dark__embedded.png')).toBe(0);
});

test('the layout is built again before a picture, and the scroll of a box and the focus are kept', async ({
  page,
}) => {
  const kept: SweepScreen = {
    name: 'Kept',
    open: async (p) => {
      await p.setContent(
        '<body><div id="b" style="height:50px;overflow:auto"><div style="height:500px"></div></div><input id="i"></body>',
      );
      await p.evaluate(() => {
        const box = document.getElementById('b');
        if (box !== null) box.scrollTop = 120;
        document.getElementById('i')?.focus();
      });
    },
  };
  await capture(page, [kept], {
    out: join(base, 'kept'),
    sizes: [phone],
    schemes: ['light'],
    settleMs: 50,
  });
  expect(await page.evaluate(() => document.getElementById('b')?.scrollTop)).toBe(120);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('i');
});

test('only takes the named screens, and a fixture answers outside data before the screen opens', async ({
  page,
}) => {
  const board: SweepScreen = {
    name: 'Prices',
    open: (p) =>
      p.setContent(
        '<body style="margin:0"><p id="r" style="font:24px sans-serif"></p><script>fetch("http://example.org/price").then((r) => r.text()).then((t) => { r.textContent = t; });</script></body>',
      ),
  };
  const entries = await capture(page, [box(10), board], {
    out: join(base, 'only'),
    sizes: [phone],
    schemes: ['light'],
    settleMs: 100,
    only: ['Prices'],
    fixtures: (p) =>
      p.route('http://example.org/price', (route) =>
        route.fulfill({ contentType: 'text/plain', body: 'Price 4.20' }),
      ),
  });
  expect(entries.map((e) => e.screen)).toEqual(['Prices']);
  await expect(page.locator('#r')).toHaveText('Price 4.20');
});

test('a screen that advances on time reaches its end where the clock is moved on (v0.60.6)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const text = async (): Promise<string> => (await page.locator('#s').textContent()) ?? '';
  await capture(page, [ceremony()], { out: join(base, 'held'), schemes: ['light'], settleMs: 50 });
  expect(await text()).toBe('running');
  const moved = await capture(page, [ceremony(6000)], {
    out: join(base, 'moved'),
    schemes: ['light'],
    settleMs: 50,
  });
  expect(await text()).toBe('the end');
  expect(await page.evaluate(() => new Date().toISOString())).toBe(
    instantAfter(6000).toISOString(),
  );
  // The screen stands still after the move: the two pictures a moment apart are the same.
  expect(moved.every((e) => e.notComparable === undefined)).toBe(true);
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
  const entries = await capture(page, [board], { out, ...light });
  expect(entries.map((e) => e.notComparable)).toEqual([undefined, undefined, undefined, undefined]);
  const shot = decodePng(readFileSync(join(out, 'board__1920x950__light.png')));
  // The rows are painted: without the wait the picture is the empty white page.
  const dark = [...shot.data].filter((v, i) => i % 4 === 0 && v < 100).length;
  expect(dark).toBeGreaterThan(200);
});

test('a setup runs once for each size where asked, and no screens at all is refused', async ({
  page,
}) => {
  const widths: string[] = [];
  const screen: SweepScreen = {
    ...box(10),
    name: 'With setup',
    setupPerSize: true,
    setup: (p) => {
      widths.push(String(p.viewportSize()?.width));
      return Promise.resolve();
    },
  };
  await capture(page, [screen], { out: join(base, 'setup'), schemes: ['light'], settleMs: 50 });
  expect(widths).toHaveLength(4);
  await expect(capture(page, [], { out: join(base, 'none') })).rejects.toThrow('no screens');
});
