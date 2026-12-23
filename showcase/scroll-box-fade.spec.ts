/**
 * @file   showcase/scroll-box-fade.spec.ts
 * @brief  What comes into the "More below" strip fades out, in a real browser (v0.67.4, K239).
 *
 * Responsibility: on ./ScrollScreen's long list (twelve rows of 24 px in a box of 120 px, the strip of 22 px): the
 *                 rows above the strip's margin are whole, the one that is part in is partly faded, the ones past it
 *                 are clear, and a box with nothing below, a box with the sign cut off, the viewer's pinned copy
 *                 and the page itself are left as they were.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (v0.67.4).
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(page: Page, screen = 'scroll-box'): Promise<void> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto(`/?theme=light&screen=${screen}`);
  await settled(page);
}

// Each row's opacity as the browser computes it, from the first.
const opacities = (box: Locator): Promise<number[]> =>
  box.evaluate((el) =>
    [...el.querySelectorAll('p')].map((row) => Number.parseFloat(getComputedStyle(row).opacity)),
  );

test('a row whole above the strip is clear, the one half in is faded, the rest are gone (K239)', async ({
  page,
}) => {
  await open(page);
  const seen = await opacities(page.locator('#long'));
  // The port ends 34 px above the box's foot (the strip's 22 and a margin of 12): rows 1 to 3 (0 to 72 px) are in,
  // row 4 (72 to 96) is 14 px in, rows 5 on have not come in.
  expect(seen.slice(0, 3)).toEqual([1, 1, 1]);
  expect(seen[3]).toBeGreaterThan(0);
  expect(seen[3]).toBeLessThan(0.7);
  expect(seen.slice(4)).toEqual(Array.from({ length: 8 }, () => 0));
});

test('a row fades as it comes in with the scroll and is whole when it is in', async ({ page }) => {
  await open(page);
  const box = page.locator('#long');
  await box.evaluate((el) => {
    el.scrollTop = 40;
  });
  // The scroll moves the animation, not a script: poll until the browser has drawn it.
  await expect.poll(async () => (await opacities(box))[3]).toBe(1);
  const seen = await opacities(box);
  // At 40 px of scroll row 5 (56 to 80) is in, row 6 (80 to 104) is 6 px in and hardly seen, row 7 is not in.
  expect(seen[4]).toBe(1);
  expect(seen[5]).toBeLessThan(0.01);
});

test('where nothing lies below, nothing fades', async ({ page }) => {
  await open(page);
  const box = page.locator('#long');
  await box.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(box).toHaveAttribute('data-sk-more', 'false');
  expect(await opacities(box)).toEqual(Array.from({ length: 12 }, () => 1));
});

test('the viewer’s pinned copy is left out, and so is a thing that holds others', async ({
  page,
}) => {
  await open(page, 'own-pin');
  const copy = page.locator('#ranks > [data-sk-own-pin]');
  await expect(copy).toBeVisible();
  await expect(copy).toHaveCSS('animation-name', 'none');
  // #list: a list that holds rows is no leaf, a row with only its text is.
  const names = await page.locator('#list').evaluate((box) => {
    const name = (selector: string): string =>
      getComputedStyle(box.querySelector(selector) as Element).animationName;
    return [name('ol'), name('ol > li')];
  });
  expect(names).toEqual(['none', 'sk-sign-enter']);
});
