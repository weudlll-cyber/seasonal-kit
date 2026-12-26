/**
 * @file   showcase/pageFit.spec.ts
 * @brief  A fit on the page itself, in a real browser (BACKLOG 150).
 *
 * Responsibility: under 1024 x 600 the page scrolls, says "More below" and takes its sign off at the end.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test('a screen fitted on the page scrolls with the kit’s sign', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 420 });
  await page.goto('/?theme=light&screen=page-fit');
  await settled(page);
  const read = () =>
    page.evaluate(() => {
      const html = document.documentElement;
      return {
        fit: document.querySelector('[data-sk-fit]')?.getAttribute('data-sk-fit'),
        boxed: html.classList.contains('sk-scroll-box'),
        more: html.getAttribute('data-sk-more'),
        sign: getComputedStyle(html, '::after').content,
        scrolls: html.scrollHeight - html.clientHeight,
        top: html.scrollTop,
      };
    });
  await expect.poll(async () => (await read()).more).toBe('true');
  const top = await read();
  expect([top.fit, top.boxed]).toEqual(['scroll', true]);
  expect(top.sign).toContain('More below');
  expect(top.scrolls).toBeGreaterThan(0);
  // Firefox's first wheel step of 5000 stops 22 px (the sign's own height) short of the end: a person turns
  // the wheel again, and so does the spec, until the sign goes or the steps are used up.
  for (let step = 0; step < 5 && (await read()).more === 'true'; step += 1) {
    const before = (await read()).top;
    await page.mouse.wheel(0, 5000);
    // The step has come when the page moved, or the sign went.
    await expect
      .poll(async () => {
        const now = await read();
        return now.top !== before || now.more === 'false';
      })
      .toBe(true);
  }
  await expect.poll(async () => (await read()).more).toBe('false');
});
