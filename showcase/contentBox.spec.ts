/**
 * @file   showcase/contentBox.spec.ts
 * @brief  A box as high as its content stands at its fit, not at the floor, in a real browser (v0.66.3).
 *
 * Responsibility: on ./ContentBoxScreen in a phone's window: the screen's scale is not under 1, the floor mark
 *                 is not set, and the screen is not marked as scrolling.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled, steady } from './screens.js';

test('a screen with no height of its own is not held at the floor', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?theme=light&screen=content-box');
  await settled(page);
  const read = await steady(page, () =>
    page.evaluate(() => {
      const root = document.querySelector('[data-sk-fit-scale]');
      return {
        scale: Number(root?.getAttribute('data-sk-fit-scale')),
        floor: root?.hasAttribute('data-sk-fit-floor'),
        fit: root?.getAttribute('data-sk-fit'),
      };
    }),
  );
  expect([read.floor, read.fit]).toEqual([false, 'fit']);
  expect(read.scale).toBeGreaterThanOrEqual(1);
});
