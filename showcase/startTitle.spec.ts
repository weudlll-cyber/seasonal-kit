/**
 * @file   showcase/startTitle.spec.ts
 * @brief  The start card's title follows the window's height as well as its width (v0.54.0).
 *
 * Responsibility: `--sk-start-title` (css/frames-start.css) is the width's size (3rem to 5.5rem,
 *                 `2rem + 6vw`) kept under 8 % of the window's height: a desktop window of 950, 768
 *                 or 720 px high gets a smaller title than before (88 px), a phone (390 x 844) and a
 *                 window of 1100 px or more keep today's. The title's size is read at each size from
 *                 the heading itself, at 100 % font; it is the token's, so `--fit` is 1 there.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (Seasonal Cases' finding SC-N31: 88 px at 1920 x 950).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

// Window, the title before this change (px), and now.
const SIZES = [
  { width: 1920, height: 950, before: 88, now: 76 },
  { width: 1366, height: 768, before: 88, now: 61.44 },
  { width: 1280, height: 720, before: 88, now: 57.6 },
  { width: 390, height: 844, before: 55.4, now: 55.4 },
] as const;

// The title's size in px at the heading itself.
const titleSize = (page: Page): Promise<number> =>
  page
    .locator('.sk-start-head h1')
    .evaluate((h1) => Number.parseFloat(getComputedStyle(h1).fontSize));

test('a tall window keeps the title it had', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1200 });
  await page.goto('/?theme=light');
  await settled(page);
  const now = await titleSize(page);
  // The former rule, set by hand on the same page.
  await page.addStyleTag({
    content: '.sk-start-card { --sk-start-title: clamp(3rem, 2rem + 6vw, 5.5rem) !important; }',
  });
  await settled(page);
  expect(now).toBeCloseTo(await titleSize(page), 1);
});

for (const { width, height, now } of SIZES) {
  test(`the start title is ${String(now)} px at ${String(width)} x ${String(height)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?theme=light');
    await settled(page);
    expect(await titleSize(page)).toBeCloseTo(now, 1);
  });
}
