/**
 * @file   showcase/ownRow.spec.ts
 * @brief  The viewer's own row is held only while it is out of sight; at its own place it moves and covers nothing (K276).
 *
 * Responsibility: on `?screen=foot`, in a two-column box that does not scroll the own row (last or first) stands
 *                 flush with the row beside it and the row above or below; in a box that scrolls, the last row is held 3 px
 *                 inside the foot while it lies below, and is flush with the foot where the list ends. It fails on the
 *                 sticky `bottom: var(--sk-own-gap)` the row had at every scroll position.
 * Source:         new in the kit (v0.68.0).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';

const rect = (page: Page, id: string): Promise<{ top: number; bottom: number }> =>
  page.locator(`#${id}`).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom };
  });

test.describe('the own row at its own place (K276)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?screen=foot&theme=light');
  });

  test('the last row of two columns stands level with its neighbour and covers none above', async ({
    page,
  }) => {
    const own = await rect(page, 'cell-3-3');
    const beside = await rect(page, 'cell-3-2');
    const above = await rect(page, 'cell-3-1');
    const box = await rect(page, 'own-last');
    expect(own.top).toBeCloseTo(beside.top, 1);
    expect(own.top).toBeCloseTo(above.bottom, 1);
    expect(own.bottom).toBeCloseTo(box.bottom, 1);
  });

  test('the first row of two columns stands level with its neighbour and covers none below', async ({
    page,
  }) => {
    const own = await rect(page, 'cell-0-0');
    const beside = await rect(page, 'cell-0-1');
    const below = await rect(page, 'cell-0-2');
    const box = await rect(page, 'own-first');
    expect(own.top).toBeCloseTo(box.top, 1);
    expect(own.top).toBeCloseTo(beside.top, 1);
    expect(own.bottom).toBeCloseTo(below.top, 1);
  });

  test('a scrolling box holds the last row inside its foot while it lies below, flush where the list ends', async ({
    page,
    browserName,
  }) => {
    // The hold follows the box's scroll by a scroll-driven animation (css/scroll-box.css): where none runs the row is
    // never lifted, which the first two tests cover. WebKit on Linux runs none, though it answers yes to
    // `CSS.supports` and to `getAnimations` (Browsers run 52200552149); the same build on Windows holds the row.
    test.skip(
      browserName === 'webkit' && process.platform === 'linux',
      'WebKit on Linux runs no scroll-driven animation',
    );
    const box = await rect(page, 'own-end');
    const held = await rect(page, 'end-11');
    expect(box.bottom - held.bottom).toBeCloseTo(3, 1);
    await page.locator('#own-end').evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await expect
      .poll(async () => box.bottom - (await rect(page, 'end-11')).bottom)
      .toBeCloseTo(0, 1);
  });
});

test.describe("the own row's plate (K282)", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?screen=foot&theme=light');
  });

  test("the plate's band and corners show only while the row is held at an edge (K282)", async ({
    page,
    browserName,
  }) => {
    // A row that stands at its own place in the middle of a scrolling list (content lies below, so the box's held
    // numbers say held) is not held: it is a `scroll-state` container and the plate is shown only while it is stuck.
    // Browsers without scroll-state queries keep the held numbers alone, and WebKit on Linux runs no scroll-driven
    // animation.
    test.skip(
      !(await page.evaluate(() => CSS.supports('container-type', 'scroll-state'))) ||
        (browserName === 'webkit' && process.platform === 'linux'),
      'no scroll-state queries in this browser',
    );
    // The band is the row's `::before` (its opacity), the plate the first of the row's box-shadows (K292): a ring of the
    // gap and 1 px while the row is held, none (0 spread) at its own place.
    const band = (id: string): Promise<number> =>
      page
        .locator(`#${id} [data-sk-own]`)
        .evaluate((el) => Number(getComputedStyle(el, '::before').opacity));
    const plate = (id: string): Promise<number> =>
      page.locator(`#${id} [data-sk-own]`).evaluate((el) => {
        const first = /\)\s+(?:-?[\d.]+px\s+){3}(-?[\d.]+)px/.exec(getComputedStyle(el).boxShadow);
        return Number(first?.[1] ?? Number.NaN);
      });
    // At its own place, among the rows, the box not scrolled: no band over the row above, no plate.
    expect(await band('least-columns')).toBeCloseTo(0, 3);
    expect(await plate('least-columns')).toBeCloseTo(0, 3);
    // Held at the foot while it lies below: both are shown (the plate by the kit's mark, once the box has scrolled).
    await expect.poll(() => band('own-end')).toBeCloseTo(1, 2);
    await expect.poll(() => plate('own-end')).toBeCloseTo(4, 1);
    // At the end of the list the row stands at its own place again.
    await page.locator('#own-end').evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await expect.poll(() => band('own-end')).toBeCloseTo(0, 3);
    await expect.poll(() => plate('own-end')).toBeCloseTo(0, 3);
  });
});
