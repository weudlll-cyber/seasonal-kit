/**
 * @file   showcase/ownPinFits.spec.ts
 * @brief  The viewer's pinned row in a list that fits, inside a box that scrolls (v0.67.2, K230).
 *
 * Responsibility: on ./OwnPinFitsScreen (Bingo's phone standings): the list does not scroll, the box around it
 *                 does; the viewer's row, two lines high and last in the list, lies under that box's sign, so its
 *                 copy shows and stands whole above the sign, whatever the row's height, and is gone once the box is
 *                 scrolled to where the row itself shows whole above the sign.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (Bingo's finding of 2026-12-23, kit v0.67.1).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(page: Page): Promise<void> {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto('/?theme=light&screen=own-pin-fits');
  await settled(page);
}

// The copy's and the box's edges, and the sign's height.
const edges = (page: Page) =>
  page.locator('#outer').evaluate((outer) => {
    const copy = outer.querySelector('[data-sk-own-pin]')?.getBoundingClientRect();
    const box = outer.getBoundingClientRect();
    return {
      shown: outer.querySelector('[data-sk-own-pin]')?.hasAttribute('data-sk-own-shown') ?? false,
      copyTop: (copy?.top ?? 0) - box.top,
      copyBottom: box.bottom - (copy?.bottom ?? 0),
      copyHeight: copy?.height ?? 0,
      strip: Number.parseFloat(getComputedStyle(outer).getPropertyValue('--sk-scroll-fade-height')),
    };
  });

test('the copy of a row cut by the outer box stands whole above its sign (K230)', async ({
  page,
}) => {
  await open(page);
  await expect(page.locator('#fits')).toHaveAttribute('data-sk-scrolls', 'false');
  await expect(page.locator('#outer')).toHaveAttribute('data-sk-more', 'true');
  await expect(page.locator('#fits')).toHaveAttribute('data-sk-own-seen', 'false');
  const seen = await edges(page);
  expect(seen.shown).toBe(true);
  // Whole: the copy's full height, inside the box, its foot no lower than the sign's top (1 px of rounding).
  expect(seen.copyHeight).toBeGreaterThanOrEqual(44);
  expect(seen.copyTop).toBeGreaterThanOrEqual(0);
  expect(seen.copyBottom).toBeGreaterThanOrEqual(seen.strip - 1.5);
});

test('and it goes once the row itself shows whole above the sign', async ({ page }) => {
  await open(page);
  await page.locator('#outer').evaluate((box) => {
    box.scrollTop = box.scrollHeight;
  });
  await expect(page.locator('#fits')).toHaveAttribute('data-sk-own-seen', 'true');
  expect((await edges(page)).shown).toBe(false);
});
