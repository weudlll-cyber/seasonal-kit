/**
 * @file   showcase/stripHeight.spec.ts
 * @brief  What "Choosing the strip height before a plan" rests on (docs/HANDBOOK.md, v0.63.0).
 *
 * Responsibility: what the docked chat strip is set higher or lower, the content above it gives up or
 *                 takes, px for px and at once, so a game knows the room for a height before it plans.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from '@playwright/test';

import { settled } from './screens.js';

for (const height of [720, 950]) {
  test(`the content above takes what the strip gives up, at once, ${String(height)} px high`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height });
    await page.goto('/?theme=light');
    await settled(page);
    const changes = await page.evaluate(() => {
      const main = document.querySelector<HTMLElement>('.sk-docked-main');
      const high = (px: number): number => {
        document.documentElement.style.setProperty('--sk-dock-strip-height', `${String(px)}px`);
        return main?.offsetHeight ?? 0;
      };
      const full = high(120);
      // No frame in between: each read is of the layout the write before it gives.
      return [high(108) - full, high(100) - full, high(190) - full];
    });
    expect(changes).toEqual([12, 20, -70]);
  });
}
