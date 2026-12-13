/**
 * @file   showcase/stopPoints.spec.ts
 * @brief  Where the kit's parts stop shrinking (v0.63.0, BACKLOG 165; docs/HANDBOOK.md "Where a part
 *         stops shrinking or growing").
 *
 * Responsibility: each part is squeezed by hand, as a game's layout or a phone's keyboard would, and
 *                 keeps its least: a box that scrolls one row above its strip, the glossy ball 24 px,
 *                 the open chat of a tall phone its head and one line, the closed chat bar's newest
 *                 line some of its words.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test, type Page } from '@playwright/test';

import { settled } from './screens.js';

async function open(page: Page, width: number, height: number, screen = 'plain'): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto(`/?theme=light&screen=${screen}`);
  await settled(page);
}

test('a box that scrolls keeps one row and its strip, though its layout leaves it nothing', async ({
  page,
}) => {
  await open(page, 1280, 720);
  const box = page.locator('.sk-scroll-box[data-sk-scrolls="true"]').first();
  // As a game's flex layout does it, from its own stylesheet.
  await page.addStyleTag({ content: '.sk-scroll-box { min-height: 0; flex: none; }' });
  await box.evaluate((el: HTMLElement) => {
    el.style.height = '4px';
  });
  expect((await box.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test('the glossy ball is never under 24 px', async ({ page }) => {
  await open(page, 1280, 720);
  const ball = page.locator('.sk-ball').first();
  await ball.evaluate((el: HTMLElement) => {
    el.style.setProperty('--sk-ball-size', '10px');
  });
  const at = await ball.boundingBox();
  expect([at?.width, at?.height]).toEqual([24, 24]);
});

test('the open chat of a tall phone keeps its head and one line above a keyboard', async ({
  page,
}) => {
  await open(page, 390, 1400, '');
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--sk-visible-height', '80px');
  });
  await page.getByTestId('chat-bar').click();
  const sheet = page.getByRole('dialog', { name: 'Chat' });
  await expect(sheet).toBeVisible();
  // Its head (44 px), the gap (8 px) and a line (24 px).
  expect(await sheet.evaluate((el) => parseFloat(getComputedStyle(el).height))).toBeCloseTo(76, 0);
});

test('the closed chat bar keeps some of its newest line however little room it has', async ({
  page,
}) => {
  await open(page, 390, 844, '');
  const width = await page.getByTestId('chat-bar').evaluate((bar: HTMLElement) => {
    bar.style.width = '120px';
    const other = document.createElement('span');
    other.style.cssText = 'flex: none; width: 110px';
    bar.append(other);
    return bar.querySelector('.sk-chat-bar-newest')?.getBoundingClientRect().width ?? 0;
  });
  // 60 % of the bar, the smaller of that and 6em.
  expect(width).toBeGreaterThanOrEqual(71);
});
