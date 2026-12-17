/**
 * @file   showcase/fitGuaranteeFill.spec.ts
 * @brief  The fit's corrections of v0.60.2 (K168), proved on ./sweep's fitted test screen.
 *
 * Responsibility: what Bingo's adoption of v0.60.1 found (its kit-adoption §27), each as it would show
 *                 in a browser, at the default font:
 *                 - a screen whose root fills its box and whose cards row takes the height that is
 *                   left (`?screen=fitted&fill`, as under the docked strip, K127) fits like the same
 *                   screen that does not fill: the same scale, marked `fit`, nothing over, no
 *                   scrollbar (it settled at the floor, 0.6, before);
 *                 - the settled scale never falls as the window grows, in height and in width, for
 *                   both screens, reached by resizing the window upwards;
 *                 - the probe finds no off-scale text on a page whose app header, game bar and
 *                   strip grew with the fit (1920x1080 and 1280x720);
 *                 - a fitted page with bars that grow is quiet: after it settled, nothing fits again
 *                   (no mutation of `data-sk-fit-scale` in 1.5 s).
 *                 Runs with ./fitGuarantee.spec.ts: only where `SK_FIT_PROOF` is set
 *                 (../playwright.config.ts), in the sweep workflow's `fit` job and nightly.
 * Depends on:     @playwright/test, ../src/testing, ./screens
 * Source:         new in the kit (K168, v0.60.2).
 */
import type { Page } from '@playwright/test';

import { probe } from '../src/testing/index.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const SCREENS = [
  { name: 'a screen that does not fill its box', query: '' },
  { name: 'a screen that fills its box', query: '&fill' },
] as const;

async function open(page: Page, query: string): Promise<void> {
  await page.goto(`/sweep/?screen=fitted${query}`);
  await page.getByTestId('fitted').waitFor();
  // The fit, then the box's new size once the bars have grown, then the fit again.
  await settled(page);
  await settled(page);
}

const scaleOf = (page: Page): Promise<number> =>
  page.evaluate(() =>
    Number(document.querySelector('[data-testid="fitted"]')?.getAttribute('data-sk-fit-scale')),
  );

// What the screen shows: its mark, how far its box is over, the box's scrollbar, in CSS px.
const shown = (page: Page): Promise<{ mark: string | null; over: number; bar: number }> =>
  page.evaluate(() => {
    const box = document.querySelector<HTMLElement>('.sweep-box');
    return {
      mark: document.querySelector('[data-testid="fitted"]')?.getAttribute('data-sk-fit') ?? null,
      over:
        box === null
          ? -1
          : Math.max(box.scrollHeight - box.clientHeight, box.scrollWidth - box.clientWidth),
      bar: box === null ? -1 : box.offsetWidth - box.clientWidth - 2 * box.clientLeft,
    };
  });

const WINDOWS = [
  { width: 1920, height: 1080, scale: 1 },
  { width: 1280, height: 720, scale: 1 },
  { width: 1280, height: 630, scale: 1.5 },
  { width: 1024, height: 600, scale: 1 },
] as const;

test.describe('a layout that fills its box fits when its content does', () => {
  for (const w of WINDOWS) {
    test.describe(`${String(w.width)}x${String(w.height)} at ${String(w.scale)}`, () => {
      test.use({ viewport: { width: w.width, height: w.height }, deviceScaleFactor: w.scale });

      test('has the scale of the screen that does not fill, and shows nothing over', async ({
        page,
      }) => {
        await open(page, '');
        const plain = await scaleOf(page);
        await open(page, '&fill');
        expect(await scaleOf(page)).toBe(plain);
        expect(plain).toBeGreaterThan(0.6);
        const seen = await shown(page);
        expect(seen).toEqual({ mark: 'fit', over: 0, bar: 0 });
      });
    });
  }
});

test.describe('the settled scale never falls as the window grows', () => {
  for (const screen of SCREENS) {
    test(`${screen.name}: by height and by width`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: 1280, height: 600 });
      await open(page, screen.query);
      let before = 0;
      for (const height of [600, 650, 700, 750, 800, 900, 1000, 1100]) {
        await page.setViewportSize({ width: 1280, height });
        await settled(page);
        await settled(page);
        const now = await scaleOf(page);
        expect(now, `at 1280x${String(height)}`).toBeGreaterThanOrEqual(before);
        before = now;
      }
      await page.setViewportSize({ width: 1024, height: 900 });
      await settled(page);
      await settled(page);
      before = await scaleOf(page);
      for (const width of [1100, 1280, 1536, 1920, 2560]) {
        await page.setViewportSize({ width, height: 900 });
        await settled(page);
        await settled(page);
        const now = await scaleOf(page);
        expect(now, `at ${String(width)}x900`).toBeGreaterThanOrEqual(before);
        before = now;
      }
    });
  }
});

test.describe('the probe accepts the kit’s own grown bars', () => {
  for (const size of [
    { width: 1920, height: 1080 },
    { width: 1280, height: 720 },
  ]) {
    test(`${String(size.width)}x${String(size.height)}`, async ({ page }) => {
      await page.setViewportSize(size);
      await open(page, '');
      const grown = await page.evaluate(() =>
        parseFloat(getComputedStyle(document.querySelector('.sk-game-bar') as Element).fontSize),
      );
      // At 1920x1080 the bars are grown (14 px at scale 1): the finding exists only where they are.
      if (size.width === 1920) expect(grown).toBeGreaterThan(14.5);
      expect((await probe(page)).textSizes).toEqual([]);
    });
  }
});

test.describe('a fitted page with growing bars is quiet', () => {
  for (const w of [WINDOWS[0], WINDOWS[2]]) {
    test(`${String(w.width)}x${String(w.height)} at ${String(w.scale)}`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: { width: w.width, height: w.height },
        deviceScaleFactor: w.scale,
      });
      const page = await context.newPage();
      await open(page, '');
      // Every fit sets the attribute, the same value or not: count them for a second and a half.
      const fits = await page.evaluate(
        () =>
          new Promise<number>((done) => {
            let count = 0;
            const root = document.querySelector('[data-testid="fitted"]') as Element;
            const seen = new MutationObserver((list) => {
              count += list.length;
            });
            seen.observe(root, { attributes: true, attributeFilter: ['data-sk-fit-scale'] });
            setTimeout(() => {
              seen.disconnect();
              done(count);
            }, 1500);
          }),
      );
      expect(fits).toBe(0);
      await context.close();
    });
  }
});
