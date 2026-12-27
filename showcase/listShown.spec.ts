/**
 * @file   showcase/listShown.spec.ts
 * @brief  A list that shows every row is as high as its rows, the size containment of the list area undone (K277).
 *
 * Responsibility: on `?screen=foot` an area that ends with a list (`.sk-list-area > .sk-list-rest`, size-contained)
 *                 in a screen that scrolls as a whole (`data-sk-fit="scroll"`) or that the fit reads whole
 *                 (`data-sk-reading="whole"`) shows its four rows, and what follows it stands below them. It fails on
 *                 the old rules, which let every row show but kept `contain: size`: the list measured 0 px and its
 *                 rows stood over the line after it.
 * Source:         new in the kit (v0.68.0).
 */
import { expect, test } from '@playwright/test';

for (const id of ['shown-scroll', 'shown-whole']) {
  test(`${id}: the list is as high as its four rows and the line after it stands below`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?screen=foot&theme=light');
    const seen = await page.locator(`#${id}-list`).evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      bottom: el.getBoundingClientRect().bottom,
      contain: getComputedStyle(el).contain,
    }));
    const after = await page
      .locator(`#${id}-after`)
      .evaluate((el) => el.getBoundingClientRect().top);
    expect(seen.height).toBe(96);
    expect(seen.contain).toBe('none');
    expect(after).toBeGreaterThanOrEqual(seen.bottom - 0.5);
  });
}
