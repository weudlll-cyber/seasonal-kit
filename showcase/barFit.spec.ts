/**
 * @file   showcase/barFit.spec.ts
 * @brief  The game bar keeps one row and publishes its foot, in a real browser (BACKLOG 151, 152).
 *
 * Responsibility: on ./LargeText's bar screen: at full width it is as it was; made as narrow as
 *                 beside a side panel its buttons drop their words and stay on one row; `--sk-bar-bottom`
 *                 is the bar's foot in both.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test('a bar too narrow for its words keeps one row, and says where it ends', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto('/?theme=light&screen=bar');
  await settled(page);
  const bar = page.getByTestId('game-bar').first();
  const read = () =>
    bar.evaluate((el) => {
      const buttons = [...el.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
      const root = getComputedStyle(document.documentElement);
      return {
        rows: new Set(buttons.map((b) => Math.round(b.top / 20))).size,
        compact: el.hasAttribute('data-sk-compact'),
        foot: parseFloat(root.getPropertyValue('--sk-bar-bottom')),
        bottom: el.getBoundingClientRect().bottom,
      };
    });
  const wide = await read();
  expect(wide.compact).toBe(false);
  expect(Math.abs(wide.foot - wide.bottom)).toBeLessThanOrEqual(1);
  // Room for the facts and the buttons' icons, not for their words.
  await bar.evaluate((el) => {
    el.style.width = '700px';
  });
  await expect.poll(async () => (await read()).compact).toBe(true);
  const narrow = await read();
  expect(narrow.rows).toBe(1);
  expect(Math.abs(narrow.foot - narrow.bottom)).toBeLessThanOrEqual(1);
});
