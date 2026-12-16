/**
 * @file   showcase/resultReveal.spec.ts
 * @brief  The result frame's reveal box is reachable by keyboard where it scrolls, and a plain box
 *         where it does not (v0.48.1, Seasonal Cases SC-N17).
 *
 * Responsibility: on ./LargeText's result screens: at 1024x600 with a 32 px root font the board
 *                 tall reveal's box scrolls, so Tab reaches it, it is a region with a name, and axe
 *                 finds no `scrollable-region-focusable` on the page; at 1280x720 with 16 px and a
 *                 short reveal it has no tabindex, no role and no name. Without the hook on the box
 *                 (src/react/ResultFrame.tsx) the first fails.
 * Depends on:     @playwright/test, @axe-core/playwright, ./LargeText.tsx
 * Source:         new in the kit.
 */
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(
  page: Page,
  screen: string,
  [width, height]: readonly [number, number],
  font: number,
) {
  await page.setViewportSize({ width, height });
  await page.goto(`/?theme=light&screen=${screen}`);
  await page.addStyleTag({ content: `html { font-size: ${String(font)}px; }` });
  await settled(page);
}

test('a scrolling reveal is a named region and a Tab stop, and axe is content', async ({
  page,
}) => {
  await open(page, 'tall-reveal', [1024, 600], 32);
  const reveal = page.locator('.sk-result-reveal');
  const scrolls = await reveal.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
  expect(scrolls).toBe(true);
  await expect(reveal).toHaveAttribute('tabindex', '0');
  await expect(reveal).toHaveAttribute('role', 'region');
  await expect(reveal).toHaveAttribute('aria-label', 'The reveal');
  // Tab from the top of the page reaches the box.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  let reached = false;
  for (let i = 0; i < 20 && !reached; i += 1) {
    await page.keyboard.press('Tab');
    reached = await reveal.evaluate((el) => el === document.activeElement);
  }
  expect(reached).toBe(true);
  const found = await new AxeBuilder({ page }).withRules(['scrollable-region-focusable']).analyze();
  expect(found.violations).toEqual([]);
});

test('a reveal that fits is no Tab stop and has no role or name', async ({ page }) => {
  await open(page, 'short-result', [1280, 720], 16);
  const reveal = page.locator('.sk-result-reveal');
  await expect(reveal).toBeVisible();
  await expect(reveal).not.toHaveAttribute('tabindex', /.*/);
  await expect(reveal).not.toHaveAttribute('role', /.*/);
  await expect(reveal).not.toHaveAttribute('aria-label', /.*/);
});
