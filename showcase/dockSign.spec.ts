/**
 * @file   showcase/dockSign.spec.ts
 * @brief  Above the dock nothing is cut without being told (v0.64.0).
 *
 * Responsibility: on ./BoxedResults' `wrapped-*` screens (a result in the game's own padded `<main>`
 *                 inside the docked screen) at the owner's three windows: the docked content's box
 *                 scrolls its content and never lets it run past itself; every box that has more
 *                 under its edge is marked for "More below", the result's reveal and placings boxes
 *                 among them; and a result with nothing under its first part does not scroll by the
 *                 few px its wrapper adds.
 * Depends on:     @playwright/test, ./BoxedResults.tsx
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

const WINDOWS = [
  { width: 1280, height: 630 },
  { width: 1279, height: 663 },
  { width: 390, height: 844 },
];

// Each of the kit's boxes above the dock: whether it has more under its edge, and whether it says so.
const boxes = (page: Page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        '.sk-docked-main, .sk-result-reveal, .sk-result-places',
      ),
    ].map((el) => ({
      name: el.classList[0],
      scrolls: /auto|scroll/.test(getComputedStyle(el).overflowY),
      over: el.scrollHeight - el.clientHeight,
      said: el.dataset['skMore'] === 'true',
    })),
  );

for (const screen of ['wrapped-list', 'wrapped-board']) {
  for (const size of WINDOWS) {
    const at = `${screen} at ${String(size.width)}×${String(size.height)}`;
    test(`${at}: every box with more below says so`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto(`/?theme=light&screen=${screen}`);
      await settled(page);
      await expect
        .poll(async () =>
          (await boxes(page)).filter((b) => (b.over > 1 && (!b.scrolls || !b.said)) || false),
        )
        .toEqual([]);
    });
  }
}

for (const size of WINDOWS) {
  test(`a first part alone fits its box at ${String(size.width)}×${String(size.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto('/?theme=light&screen=wrapped-board');
    await settled(page);
    await expect.poll(async () => (await boxes(page))[0]?.over).toBeLessThanOrEqual(1);
  });
}
