/**
 * @file   showcase/listRest.spec.ts
 * @brief  An area that ends with a scrolling list, in a real browser (v0.66.2).
 *
 * Responsibility: on ./ListRestScreen: the screen does not shrink for the rows below, the list takes the
 *                 rest of the window and says there is more, and in a low window it keeps two whole rows.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled, steady } from './screens.js';

for (const height of [700, 260]) {
  test(`the list takes what is left of a ${String(height)} px window`, async ({ page }) => {
    await page.setViewportSize({ width: 900, height });
    await page.goto('/?theme=light&screen=list-rest');
    await settled(page);
    const list = page.locator('#rest');
    const read = await steady(page, () =>
      list.evaluate((box) => {
        const view = box.getBoundingClientRect();
        const rows = [...box.querySelectorAll('li')].filter(
          (row) => row.getBoundingClientRect().bottom <= view.bottom + 1,
        );
        return {
          foot: Math.round(window.innerHeight - view.bottom),
          scale: Number(
            document.querySelector('[data-sk-fit-scale]')?.getAttribute('data-sk-fit-scale'),
          ),
          scrolls: box.scrollHeight > box.clientHeight,
          whole: rows.length,
          screen: document.querySelector('[data-sk-fit]')?.getAttribute('data-sk-fit'),
        };
      }),
    );
    expect(read.scrolls).toBe(true);
    expect(read.screen).toBe('fit');
    expect(read.foot).toBeLessThanOrEqual(2);
    expect(read.whole).toBeGreaterThanOrEqual(2);
    // The 40 rows ask for nothing: a window with room for the title, the heading and two rows is not shrunk.
    expect(read.scale).toBeGreaterThanOrEqual(1);
    await expect(list).toHaveAttribute('data-sk-more', 'true');
  });
}
