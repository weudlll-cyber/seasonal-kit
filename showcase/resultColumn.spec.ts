/**
 * @file   showcase/resultColumn.spec.ts
 * @brief  The result's reveal never gets 0 px: where the wide layout has no room, head, reveal and
 *         placings stand in one column (v0.49.2, owner decision 2026-12-03).
 *
 * Responsibility: on ./LargeText's `long-board` and `long-list` screens (a long reveal, twenty
 *                 placings): at 1024x600 and 1024x768 with a 32 px root font the reveal is as high
 *                 as its floor (4 rem) at least and as wide as the result, the placings are under it
 *                 with theirs (3 rem), nothing on the page scrolls, both boxes scroll inside
 *                 themselves and are Tab stops; at 1280x720 and 1920x950 with 16 px the reveal is
 *                 beside the placings, as before; axe finds nothing on the whole screen at all four.
 *                 Without the rule at the end of css/frames.css the first fails (the reveal is 0 px
 *                 wide).
 * Depends on:     @playwright/test, @axe-core/playwright, ./LargeText.tsx
 * Source:         new in the kit.
 */
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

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

// The two boxes' places and whether the page itself scrolls.
const shape = (page: Page) =>
  page.evaluate(() => {
    const box = (selector: string) => {
      const el = document.querySelector(selector);
      if (el === null) throw new Error(`the screen has no ${selector}`);
      const r = el.getBoundingClientRect();
      return {
        top: r.top,
        bottom: r.bottom,
        left: r.left,
        right: r.right,
        width: r.width,
        height: r.height,
        scrolls: el.scrollHeight > el.clientHeight + 1,
        stop: el.getAttribute('tabindex') === '0',
      };
    };
    const root = document.documentElement;
    return {
      reveal: box('.sk-result-reveal'),
      places: box('.sk-result-places'),
      pageScrolls:
        root.scrollHeight > window.innerHeight + 1 || root.scrollWidth > window.innerWidth + 1,
      rem: Number.parseFloat(getComputedStyle(root).fontSize),
    };
  });

for (const screen of ['long-board', 'long-list']) {
  for (const size of [
    [1024, 600],
    [1024, 768],
  ] as const) {
    test(`one column at 32 px, each box scrolling: ${screen} ${String(size[0])}x${String(size[1])}`, async ({
      page,
    }) => {
      await open(page, screen, size, 32);
      const seen = await shape(page);
      // The reveal has its floor and the result's width, the placings are under it, with theirs.
      expect(seen.reveal.height).toBeGreaterThanOrEqual(4 * seen.rem - 1);
      expect(seen.reveal.width).toBeGreaterThan(size[0] / 2);
      expect(seen.places.height).toBeGreaterThanOrEqual(3 * seen.rem - 1);
      expect(seen.places.top).toBeGreaterThanOrEqual(seen.reveal.bottom - 1);
      expect(seen.places.left).toBeLessThan(seen.reveal.right);
      // The result is a screen that fits: the page does not scroll, its boxes do.
      expect(seen.pageScrolls).toBe(false);
      expect(seen.reveal).toMatchObject({ scrolls: true, stop: true });
      expect(seen.places).toMatchObject({ scrolls: true, stop: true });
      const found = await new AxeBuilder({ page }).analyze();
      expect(found.violations).toEqual([]);
    });
  }
}

for (const size of [
  [1280, 720],
  [1920, 950],
] as const) {
  test(`side by side at 16 px: ${String(size[0])}x${String(size[1])}`, async ({ page }) => {
    await open(page, 'long-board', size, 16);
    const seen = await shape(page);
    expect(seen.reveal.right).toBeLessThanOrEqual(seen.places.left + 1);
    expect(seen.reveal.width).toBeGreaterThan(seen.rem * 20);
    const found = await new AxeBuilder({ page }).analyze();
    expect(found.violations).toEqual([]);
  });
}
