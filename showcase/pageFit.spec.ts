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
      };
    });
  await expect.poll(async () => (await read()).more).toBe('true');
  const top = await read();
  expect([top.fit, top.boxed]).toEqual(['scroll', true]);
  expect(top.sign).toContain('More below');
  expect(top.scrolls).toBeGreaterThan(0);
  await page.mouse.wheel(0, 5000);
  await expect.poll(async () => (await read()).more).toBe('false');
});
