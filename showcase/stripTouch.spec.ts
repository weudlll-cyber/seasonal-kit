/**
 * @file   showcase/stripTouch.spec.ts
 * @brief  A swipe that starts on a box's strip scrolls the box with the finger (v0.66.9, BACKLOG 182).
 *
 * Responsibility: on ./WholeRowsScreen at the phone's window (390 x 844 at a display scale of 2, touch), a vertical
 *                 swipe that starts on the strip (the box's bottom border, where Chromium gives a touch to
 *                 nobody) moves the box exactly as far as the finger went, as far as the same swipe on the
 *                 rows does; the box stands where the finger leaves it (nothing moves after the touch ends);
 *                 a sideways swipe moves nothing.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit; found by Bingo at kit v0.66.8.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
// The touch events are sent through the Chrome DevTools protocol, and only Chromium has the dead border.
test.skip(({ browserName }) => browserName !== 'chromium', 'Chromium only');

// A swipe of real touch events (the browser's own gesture code reads them): `dx`, `dy` in total, in 12 steps,
// then a still moment before the finger leaves, so the browser has no speed to carry on with.
async function swipe(
  page: Page,
  from: { x: number; y: number },
  by: { dx: number; dy: number },
): Promise<void> {
  const client = await page.context().newCDPSession(page);
  const send = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    touchPoints: Array<{ x: number; y: number }>,
  ): Promise<unknown> => client.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [from]);
  for (let step = 1; step <= 12; step += 1) {
    await send('touchMove', [{ x: from.x + (by.dx * step) / 12, y: from.y + (by.dy * step) / 12 }]);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(150);
  await send('touchEnd', []);
  await client.detach();
}

const scrollTop = (page: Page): Promise<number> =>
  page.locator('#above').evaluate((box) => box.scrollTop);

test.describe('a swipe on the strip', () => {
  test('moves the box as far as the finger, as one on the rows does, and leaves it there', async ({
    page,
  }) => {
    await page.goto('/?theme=light&screen=whole-rows&column=1');
    await settled(page);
    const at = await page.locator('#above').boundingBox();
    if (at === null) throw new Error('no box');
    const edge = await page.locator('#above').evaluate((box) => box.clientTop + box.clientHeight);
    // The strip is the border under the view: it has to have a height here, or the test says nothing.
    expect(at.height - edge).toBeGreaterThan(8);
    const moved: number[] = [];
    for (const y of [at.y + at.height / 2, at.y + edge + 4]) {
      await page.locator('#above').evaluate((box) => {
        box.scrollTop = 0;
      });
      await page.waitForTimeout(300);
      await swipe(page, { x: at.x + at.width / 2, y }, { dx: 0, dy: -150 });
      moved.push(await scrollTop(page));
    }
    expect(moved[0]).toBeGreaterThan(100);
    expect(moved[1]).toBe(moved[0]);
    await page.waitForTimeout(700);
    expect(await scrollTop(page)).toBe(moved[1]);
  });

  test('goes back up with a swipe down, and stops at the top', async ({ page }) => {
    await page.goto('/?theme=light&screen=whole-rows&column=1');
    await settled(page);
    const at = await page.locator('#above').boundingBox();
    if (at === null) throw new Error('no box');
    const edge = await page.locator('#above').evaluate((box) => box.clientTop + box.clientHeight);
    await page.locator('#above').evaluate((box) => {
      box.scrollTop = 200;
    });
    await page.waitForTimeout(300);
    const strip = { x: at.x + at.width / 2, y: at.y + edge + 4 };
    await swipe(page, strip, { dx: 0, dy: 120 });
    // 120 px of the finger, less the 15 px of the browser's touch slop that the rows lose too.
    expect(await scrollTop(page)).toBe(95);
    await swipe(page, strip, { dx: 0, dy: 300 });
    expect(await scrollTop(page)).toBe(0);
  });

  test('moves nothing when it goes sideways', async ({ page }) => {
    await page.goto('/?theme=light&screen=whole-rows&column=1');
    await settled(page);
    const at = await page.locator('#above').boundingBox();
    if (at === null) throw new Error('no box');
    const edge = await page.locator('#above').evaluate((box) => box.clientTop + box.clientHeight);
    await swipe(page, { x: at.x + at.width / 2, y: at.y + edge + 4 }, { dx: -120, dy: -10 });
    expect(await scrollTop(page)).toBe(0);
  });
});

test.describe('a swipe on the strip, and a page that scrolls as a whole', () => {
  test('leaves the page where it is', async ({ page }) => {
    await page.goto('/?theme=light&screen=whole-rows&column=1');
    await settled(page);
    await page.evaluate(() => {
      const spacer = document.createElement('div');
      spacer.style.height = '3000px';
      document.body.append(spacer);
      document.documentElement.style.overflowY = 'auto';
    });
    const at = await page.locator('#above').boundingBox();
    if (at === null) throw new Error('no box');
    const edge = await page.locator('#above').evaluate((box) => box.clientTop + box.clientHeight);
    await swipe(page, { x: at.x + at.width / 2, y: at.y + edge + 4 }, { dx: 0, dy: -150 });
    expect(await scrollTop(page)).toBeGreaterThan(100);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
});
