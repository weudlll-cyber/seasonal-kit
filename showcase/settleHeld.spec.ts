/**
 * @file   showcase/settleHeld.spec.ts
 * @brief  `settle` on a page whose clock is held (K288, KF-13).
 *
 * Responsibility: the fit runs in an animation frame, which a held clock (`page.clock.pauseAt`) never gives. After a
 *                 resize the fit's mark `data-sk-fit-pending` therefore stays, and `settle` gave up after 5 s with "still
 *                 moving: the fit". With `{ heldClock: true }` the wait advances the held clock a frame at a time until the
 *                 mark clears; without it the wait is as before and its error names the held clock.
 * Depends on: @playwright/test, ../src/testing/screens
 * Source:     new in the kit (v0.68.0, kit fault KF-13).
 */
import { settle } from '../src/testing/screens.js';

import { expect, test } from './csp.js';

async function heldAndResized(page: import('@playwright/test').Page): Promise<void> {
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto('/?theme=light');
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await page.setViewportSize({ width: 1100, height: 600 });
}

test('with heldClock the wait advances the held clock until the fit has ended', async ({
  page,
}) => {
  await heldAndResized(page);
  await settle(page, [], { heldClock: true });
  expect(await page.locator('[data-sk-fit-pending]').count()).toBe(0);
});

test('without it the wait gives up on the fit and names the held clock', async ({ page }) => {
  test.setTimeout(30_000);
  await heldAndResized(page);
  await expect(settle(page)).rejects.toThrow(/the fit.*held/s);
});
