/**
 * @file   showcase/pageFit.spec.ts
 * @brief  A fit on the page itself, in a real browser (BACKLOG 150).
 *
 * Responsibility: under 1024 x 600 a screen fitted on the page keeps its natural size, marked
 *                 `data-sk-fit="scroll"`, and the page scrolls to its end.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test('a screen fitted on the page scrolls as a page', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 420 });
  await page.goto('/?theme=light&screen=page-fit');
  await settled(page);
  const read = () =>
    page.evaluate(() => {
      const html = document.documentElement;
      return {
        fit: document.querySelector('[data-sk-fit]')?.getAttribute('data-sk-fit'),
        scrolls: html.scrollHeight - html.clientHeight,
        left: html.scrollHeight - html.clientHeight - html.scrollTop,
      };
    });
  const top = await read();
  expect(top.fit).toBe('scroll');
  expect(top.scrolls).toBeGreaterThan(0);
  // Firefox's first wheel step of 5000 may stop short of the end: a person turns the wheel again, and so does
  // the spec, until the end is reached or the steps are used up.
  for (let step = 0; step < 5 && (await read()).left > 1; step += 1) {
    await page.mouse.wheel(0, 5000);
    await page.waitForTimeout(500);
  }
  expect((await read()).left).toBeLessThanOrEqual(1);
});
