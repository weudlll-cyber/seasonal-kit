/**
 * @file   showcase/scroll-box-var.spec.ts
 * @brief  The strip's height is one variable a game reads anywhere (v0.60.6, K170).
 *
 * Responsibility: on ./ScrollScreen's long box with the real stylesheet: `--sk-scroll-fade-height` is
 *                 defined on the root, so the root and a parent of the box read the same length the box
 *                 has as its bottom border (it was set on the box itself, where a parent read 0px), and
 *                 that length is the words' need, 1.375rem (showcase/scroll-box.spec.ts).
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (Cases' finding after v0.60.5: it copied the formula for a floor).
 */
import { expect, test } from '@playwright/test';

import { settled } from './screens.js';

test('the root and a parent of the box read the strip’s height, the box’s own border', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/?theme=light&screen=scroll-box');
  await settled(page);
  const seen = await page.locator('#long').evaluate((box) => {
    const read = (el: Element): number =>
      Number.parseFloat(getComputedStyle(el).getPropertyValue('--sk-scroll-fade-height'));
    return {
      root: read(document.documentElement),
      parent: read(box.parentElement ?? box),
      border: Number.parseFloat(getComputedStyle(box).borderBottomWidth),
    };
  });
  expect(seen.root).toBeGreaterThan(20);
  expect(seen.parent).toBe(seen.root);
  expect(seen.border).toBe(seen.root);
});
