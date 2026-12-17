/**
 * @file   showcase/draw.spec.ts
 * @brief  A drawing box takes what the screen leaves, follows the window and keeps its least height (K197).
 *
 * Responsibility: on `?screen=draw` the drawing is exactly the box's size, nothing is over the window and
 *                 no long task or endless redraw happens; a lower window gives a lower box, never under
 *                 the least height, where the screen scrolls instead.
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';

// The box, the drawing in it, the least height in px and how far the screen is over the window.
const readBox = (page: Page) =>
  page.evaluate(() => {
    const draw = document.getElementById('draw') as HTMLElement;
    const svg = draw.querySelector('svg');
    const root = draw.parentElement as HTMLElement;
    return {
      box: [draw.clientWidth, draw.clientHeight],
      drawn: [Number(svg?.getAttribute('width')), Number(svg?.getAttribute('height'))],
      least: Math.round(
        parseFloat(draw.style.getPropertyValue('--sk-draw-least')) *
          parseFloat(getComputedStyle(draw).getPropertyValue('--fit') || '1'),
      ),
      over: root.scrollHeight - root.clientHeight,
      mode: root.getAttribute('data-sk-fit'),
    };
  });

test('the drawing fills the room left, at each window', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto('/?screen=draw');
  await expect(page.getByLabel('drawing')).toBeVisible();
  for (const height of [630, 420, 700]) {
    await page.setViewportSize({ width: 1280, height });
    await expect
      .poll(async () => {
        const r = await readBox(page);
        return r.drawn[0] === r.box[0] && r.drawn[1] === r.box[1] && r.over <= 0;
      })
      .toBe(true);
    const r = await readBox(page);
    expect(r.box[1]).toBeGreaterThanOrEqual(r.least);
  }
});

test('a window too low keeps the least height and scrolls, and the box stays still', async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 150 });
  await page.goto('/?screen=draw');
  await expect.poll(async () => (await readBox(page)).mode).toBe('scroll');
  // The "More below" sign comes a frame after the scrolling and is room of its own.
  await page.waitForTimeout(500);
  const first = await readBox(page);
  expect(first.box[1]).toBeGreaterThanOrEqual(first.least);
  // Nothing moves by itself: the same box after a second, and the drawing is its size.
  await page.waitForTimeout(1000);
  const later = await readBox(page);
  expect(later).toEqual(first);
  expect(later.drawn).toEqual(later.box);
});
