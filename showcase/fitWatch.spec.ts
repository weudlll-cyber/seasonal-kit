/**
 * @file   showcase/fitWatch.spec.ts
 * @brief  A fit never moves what the viewer scrolled, and fits again for a size, not for a text (K320).
 *
 * Responsibility: on `?screen=fit-watch` (./FitWatchScreen.tsx) a fitted root holds a clock that writes a new text every
 *                 100 ms, a list the fit reads at its least rows, and a `<details>`. With a box around it that scrolls, or the page
 *                 scrolled, for 5 s the scroll stays where the viewer put it (no scroll event ever reports another place) and the fit
 *                 runs zero times while no size changes (`sk-fit-page` is announced once per fitting). A part that is given a new
 *                 size (no content changes) is fitted again. A `<details>` that opens in a box that clips grows a part, not the
 *                 box, and the fit takes the scale a full fit takes (`sk-refit`). Chromium; the fit is the kit's, not the browser's.
 * Depends on:     @playwright/test
 * Source:         new in the kit (K320), from Mini Games' Mind Games phone page (kit v0.68.0).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';

declare global {
  interface Window {
    __fits?: number;
    __places?: number[];
  }
}

// Open a case and wait until its first fit has settled (the root carries no `data-sk-fit-pending`).
async function open(page: Page, query: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/?screen=fit-watch&theme=light&${query}`);
  await settled(page);
}

async function settled(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const root = document.querySelector('[data-testid="fw-root"]');
    return root !== null && !root.hasAttribute('data-sk-fit-pending');
  });
  await page.evaluate(
    () =>
      new Promise((done) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            done(true);
          });
        });
      }),
  );
}

// Counts the fittings (`sk-fit-page`, once per fitting) and the places a scroller is ever reported at, from now on.
async function listen(page: Page, scroller: string): Promise<void> {
  await page.evaluate((which) => {
    window.__fits = 0;
    window.__places = [];
    document.addEventListener('sk-fit-page', () => {
      window.__fits = (window.__fits ?? 0) + 1;
    });
    const el = which === 'page' ? window : (document.querySelector(which) as HTMLElement);
    const place = (): number =>
      which === 'page'
        ? (document.scrollingElement?.scrollTop ?? 0)
        : (el as HTMLElement).scrollTop;
    el.addEventListener('scroll', () => window.__places?.push(place()));
  }, scroller);
}

const readout = (page: Page): Promise<{ fits: number; places: number[]; clock: string }> =>
  page.evaluate(() => ({
    fits: window.__fits ?? -1,
    places: [...new Set(window.__places ?? [])],
    clock: document.querySelector('[data-testid="fw-clock"]')?.textContent ?? '',
  }));

test('a box that scrolls around the fitted screen keeps its place for 5 s under a clock, and nothing is fitted', async ({
  page,
}) => {
  await open(page, 'case=scroller&tick=100');
  const first = (await readout(page)).clock;
  await listen(page, '[data-testid="fw-scroller"]');
  await page.evaluate(() => {
    (document.querySelector('[data-testid="fw-scroller"]') as HTMLElement).scrollTop = 200;
  });
  await page.waitForTimeout(5000);
  const after = await readout(page);
  // The clock did tick: the page had a text change about every 100 ms.
  expect(after.clock).not.toBe(first);
  expect(after.places).toEqual([200]);
  expect(after.fits).toBe(0);
});

test('the scrolled page keeps its place for 5 s under a clock, and nothing is fitted', async ({
  page,
}) => {
  await open(page, 'case=page&tick=100');
  await listen(page, 'page');
  await page.evaluate(() => {
    window.scrollTo(0, 300);
  });
  await page.waitForTimeout(5000);
  const after = await readout(page);
  expect(after.places).toEqual([300]);
  expect(after.fits).toBe(0);
});

test('a part with a new size is fitted again, and the box that scrolls stays where it was', async ({
  page,
}) => {
  await open(page, 'case=scroller');
  await listen(page, '[data-testid="fw-scroller"]');
  await page.evaluate(() => {
    (document.querySelector('[data-testid="fw-scroller"]') as HTMLElement).scrollTop = 200;
  });
  // No text and no node changes: only the size of a part (a style, which no content observer hears).
  await page.evaluate(() => {
    (document.querySelector('[data-testid="fw-clock"]') as HTMLElement).style.height = '60px';
  });
  await settled(page);
  const after = await readout(page);
  expect(after.fits).toBeGreaterThanOrEqual(1);
  expect(after.places).toEqual([200]);
});

test('a <details> that opens in a box that clips is fitted at once, to the scale a full fit gives', async ({
  page,
}) => {
  await open(page, 'case=details');
  const scale = (): Promise<number> =>
    page.evaluate(() =>
      Number(
        (document.querySelector('[data-testid="fw-root"]') as HTMLElement).dataset['skFitScale'],
      ),
    );
  const closed = await scale();
  await page.evaluate(() => {
    (document.querySelector('[data-testid="fw-details"]') as HTMLDetailsElement).open = true;
  });
  await expect.poll(scale).toBeLessThan(closed);
  await settled(page);
  const opened = await scale();
  // What a full fit says of the same screen.
  await page.evaluate(() => document.dispatchEvent(new Event('sk-refit')));
  await settled(page);
  expect(await scale()).toBeCloseTo(opened, 5);
});
