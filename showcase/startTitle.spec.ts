/**
 * @file   showcase/startTitle.spec.ts
 * @brief  The start card's title follows the window's width and height, and is compact (v0.54.0, K380).
 *
 * Responsibility: `--sk-start-title` (css/frames-start.css) is the width's size (1.25rem and 4 % of the width) kept under 3.5rem and
 *                 under 7 % of the window's height, and never under the display floor: a desktop window gets a title of at most 56 px
 *                 (it was 88 px), a short desktop window a smaller one, a phone (390 x 844) 35.6 px. The title's size is read at
 *                 each size from the heading itself, at 100 % font; it is the token's, so `--fit` is 1 there.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (Seasonal Cases' finding SC-N31: 88 px at 1920 x 950); the compact form is K380.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

// Window, and the title it has (px).
const SIZES = [
  { width: 1920, height: 1200, now: 56 },
  { width: 1920, height: 950, now: 56 },
  { width: 1366, height: 768, now: 53.76 },
  { width: 1280, height: 720, now: 50.4 },
  { width: 390, height: 844, now: 35.6 },
] as const;

// The title's size in px at the heading itself.
const titleSize = (page: Page): Promise<number> =>
  page
    .locator('.sk-start-head h1')
    .evaluate((h1) => Number.parseFloat(getComputedStyle(h1).fontSize));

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
