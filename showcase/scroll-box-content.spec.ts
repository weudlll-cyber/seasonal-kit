/**
 * @file   showcase/scroll-box-content.spec.ts
 * @brief  What makes the "More below" sign show, and what hides the text under it, in a real browser (v0.67.2).
 *
 * Responsibility: on ./ScrollScreen's boxes with the real stylesheet: padding, a margin and an empty band below
 *                 the last row are no "more" (K227), a row the edge cuts is; the blur that hides the text under the
 *                 words is `::before`, a layer that reaches past the box's edge and shows only the strip (K226), and
 *                 the words' own element keeps its size.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (v0.67.2).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(page: Page): Promise<void> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/?theme=light&screen=scroll-box');
  await settled(page);
}

test('padding, a margin and an empty band below the last row are no "more" (K227); a cut row is', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/?theme=light&screen=scroll-box-padded');
  await settled(page);
  // #padded scrolls (its content is 22 px over its height) and has only padding and an empty band below its rows.
  await expect(page.locator('#padded')).toHaveAttribute('data-sk-scrolls', 'true');
  await expect(page.locator('#padded')).toHaveAttribute('data-sk-more', 'false');
  await expect(page.locator('#cut')).toHaveAttribute('data-sk-more', 'true');
});

test('the blur layer reaches past the strip and shows only the strip (K226)', async ({ page }) => {
  await open(page);
  const seen = await page.locator('#long').evaluate((box) => {
    const layer = getComputedStyle(box, '::before');
    const words = getComputedStyle(box, '::after');
    const strip = Number.parseFloat(
      getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height'),
    );
    return {
      blur: layer.backdropFilter,
      events: layer.pointerEvents,
      position: layer.position,
      reach: Number.parseFloat(layer.height) - strip,
      wordsBlur: words.backdropFilter,
      wordsHeight: Number.parseFloat(words.height) - strip,
    };
  });
  expect(seen.blur).toContain('blur(24px)');
  expect([seen.events, seen.position]).toEqual(['none', 'fixed']);
  expect(seen.reach).toBe(48);
  expect(seen.wordsBlur).toBe('none');
  expect(Math.abs(seen.wordsHeight)).toBeLessThanOrEqual(1);
});

test('where the sign is gone the layer is too', async ({ page }) => {
  await open(page);
  await page.locator('#long').evaluate((box) => {
    box.scrollTop = box.scrollHeight;
  });
  await expect(page.locator('#long')).toHaveAttribute('data-sk-more', 'false');
  const content = await page
    .locator('#long')
    .evaluate((box) => getComputedStyle(box, '::before').content);
  expect(['none', 'normal', '']).toContain(content);
});
