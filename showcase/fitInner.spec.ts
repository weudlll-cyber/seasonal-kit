/**
 * @file   showcase/fitInner.spec.ts
 * @brief  A screen over at its floor shows "More below" for a game's own scroller inside it (v0.66.11, K207).
 *
 * Responsibility: on ./sweep's fitted test screen at a window where even the floor leaves it over, the cards sit in a
 *                 scroller of the game's own (`overflow: auto`, the height of the root), as Mini Games' result
 *                 screen has: the scroller becomes a kit scroll box with its strip and its sign, and scrolled to the end
 *                 its last card's bottom edge stands inside it, whole. Where the screen fits, nothing is marked.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (owner decision of 2026-12-22; Mini Games' seasonal-target-result at 1280 x 630: 0.60).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

// The cards wrapped in a scroller of the game's own, as tall as the root.
async function wrap(page: Page): Promise<void> {
  await page.evaluate(() => {
    const root = document.querySelector('[data-testid="fitted"]') as HTMLElement;
    const inner = document.createElement('div');
    inner.id = 'game-scroller';
    inner.style.cssText = 'overflow:auto;height:100%;min-height:0;';
    inner.append(...root.childNodes);
    root.append(inner);
    document.dispatchEvent(new Event('sk-refit'));
  });
  await settled(page);
  await settled(page);
}

async function open(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto('/sweep/?screen=fitted&fill');
  await page.getByTestId('fitted').waitFor();
  await settled(page);
  await wrap(page);
}

test('a game scroller inside a screen over at its floor gets the strip and the sign, and ends whole', async ({
  page,
}) => {
  await open(page, 800, 420);
  const scroller = page.locator('#game-scroller');
  await expect(page.getByTestId('fitted')).toHaveAttribute('data-sk-fit', 'scroll');
  await expect(scroller).toHaveClass(/sk-scroll-box/);
  await expect(scroller).toHaveAttribute('data-sk-more', 'true');
  const end = await scroller.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    const last = el.querySelector('[data-testid="fitted-card"]:last-of-type, section:last-of-type');
    const room =
      el.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(el).borderBottomWidth);
    return { last: (last ?? el.lastElementChild)?.getBoundingClientRect().bottom ?? 0, room };
  });
  expect(end.last).toBeLessThanOrEqual(end.room + 1);
});

test('where the screen fits, the game scroller is no kit scroll box', async ({ page }) => {
  await open(page, 1920, 1080);
  await expect(page.locator('#game-scroller')).not.toHaveClass(/sk-scroll-box/);
});
