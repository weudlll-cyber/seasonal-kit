/**
 * @file   showcase/footFits.spec.ts
 * @brief  The fit's reading of a list's least height and of a box that leaves a root no room (K278, K279).
 *
 * Responsibility: on `?screen=foot`, a list of two columns filled downwards that keeps three rows is three rows high
 *                 (its own row stands on a line read: no room is added for it, K278), and a fitted root that stands
 *                 below the height of the box that clips it is over at every scale, so its scale falls to the floor
 *                 0.6 and does not climb to the ceiling by its width (K279). They fail on the old readings: four rows
 *                 high and 1.5.
 * Source:         new in the kit (v0.68.0).
 */
import { expect, test } from '@playwright/test';

test.describe('the fit’s readings (K278, K279)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?screen=foot&theme=light');
  });

  test('a list of columns filled downwards keeps three rows, the own row on a line read', async ({
    page,
  }) => {
    // Three rows of 24 px and the box's border of 1 px above them.
    await expect
      .poll(() =>
        page.locator('#least-columns').evaluate((el) => el.getBoundingClientRect().height),
      )
      .toBe(73);
  });

  test('a root that the box clipping it leaves no room is fitted to the floor, not the ceiling', async ({
    page,
  }) => {
    await expect(page.locator('#clipped-fit')).toHaveAttribute('data-sk-fit-scale', '0.6');
  });
});
