/**
 * @file   showcase/switchPoints.spec.ts
 * @brief  The kit's switch points are measured in root-font steps, in a real browser (v0.59.0, K167).
 *
 * Responsibility: on ./LargeText's docked `round` screen in a 1280 x 720 window: at a 16 px root font
 *                 it is the desktop (the docked strip, no chat bar); at 32 px it is the phone (the chat
 *                 bar, the page marked `data-sk-view="phone"` and the low sheet), whether the font is
 *                 set before the page loads or on the page with the `sk-root-font` event, as the
 *                 sweep and sk-compare set it; and back at 16 px it is the desktop again. The kit's
 *                 CSS answers to the marks: the phone's game bar hides its words.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (Seasonal Bingo Royale's sweep 48378286077 on v0.58.0).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

const mark = (page: Page, name: string): Promise<string | null> =>
  page.evaluate((n) => document.documentElement.getAttribute(n), name);

async function setRoot(page: Page, px: number): Promise<void> {
  await page.evaluate((size) => {
    document.documentElement.style.fontSize = `${String(size)}px`;
    document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: size } }));
  }, px);
  await settled(page);
}

test.describe('1280 x 720', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/?theme=light&screen=round');
    await settled(page);
  });

  test('is the desktop at a 16 px root font', async ({ page }) => {
    expect(await mark(page, 'data-sk-view')).toBe('desktop');
    expect(await mark(page, 'data-sk-low-strip')).toBe('');
    expect(await mark(page, 'data-sk-under-640')).toBeNull();
    await expect(page.getByTestId('chat-bar')).toHaveCount(0);
  });

  test('is the phone at a 32 px root font set on the page, and the desktop again at 16', async ({
    page,
  }) => {
    await setRoot(page, 32);
    expect(await mark(page, 'data-sk-view')).toBe('phone');
    expect(await mark(page, 'data-sk-under-640')).toBe('');
    expect(await mark(page, 'data-sk-low-sheet')).toBe('');
    await expect(page.getByTestId('chat-bar')).toBeVisible();
    await setRoot(page, 16);
    expect(await mark(page, 'data-sk-view')).toBe('desktop');
    await expect(page.getByTestId('chat-bar')).toHaveCount(0);
  });

  test('is the phone when the font is set before the page loads (a browser setting)', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.fontSize = '32px';
      });
    });
    await page.reload();
    await settled(page);
    expect(await mark(page, 'data-sk-view')).toBe('phone');
    await expect(page.getByTestId('chat-bar')).toBeVisible();
  });

  test('hides the game bar’s words as a phone does, by the mark', async ({ page }) => {
    await page.goto('/?theme=light&screen=bar');
    await settled(page);
    const wide = (): Promise<number> =>
      page
        .locator('.sk-bar-label')
        .first()
        .evaluate((el) => el.getBoundingClientRect().width);
    expect(await wide()).toBeGreaterThan(2);
    await setRoot(page, 32);
    expect(await wide()).toBeLessThanOrEqual(1);
  });
});
