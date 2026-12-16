/**
 * @file   showcase/wholeRowsRoom.spec.ts
 * @brief  A cut box ends under its sign: no blank room below it (v0.64.4, Cases BACKLOG 151).
 *
 * Responsibility: on ./WholeRowsScreen's column (&column=1), the box the helper cuts ends under its last whole
 *                 row, and what follows it stands there.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from '@playwright/test';

import { settled } from './screens.js';

// Cases BACKLOG 151: the room a cut left stood blank between "More below" and what follows.
test('a cut box ends under its sign, and what follows stands there', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto('/?theme=light&screen=whole-rows&column=1');
  await settled(page);
  await expect(page.locator('#above')).toHaveAttribute('data-sk-scrolls', 'true');
  await expect
    .poll(() => page.locator('#above').getAttribute('style'))
    .toContain('--sk-scroll-cut');
  const seen = await page.locator('#above').evaluate((box) => {
    const rows = [...box.querySelectorAll('li')];
    const foot =
      box.getBoundingClientRect().bottom - parseFloat(getComputedStyle(box).borderBottomWidth);
    const last = Math.max(
      ...rows.map((r) => r.getBoundingClientRect().bottom).filter((b) => b <= foot + 1),
    );
    const after = document.getElementById('after')?.getBoundingClientRect().top ?? 0;
    return {
      cut: parseFloat(box.style.getPropertyValue('--sk-scroll-cut')),
      underRow: foot - last,
      underBox: after - box.getBoundingClientRect().bottom,
    };
  });
  expect(seen.cut).toBeGreaterThan(20);
  expect(Math.abs(seen.underRow)).toBeLessThanOrEqual(1);
  // The column's own gap, and nothing else.
  expect(Math.abs(seen.underBox - 4)).toBeLessThanOrEqual(1);
});
