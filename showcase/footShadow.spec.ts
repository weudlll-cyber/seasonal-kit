/**
 * @file   showcase/footShadow.spec.ts
 * @brief  The foot shadow takes no room in its box, a row gap included (K275).
 *
 * Responsibility: on `?screen=foot` a flex column with a 6 px row gap whose rows fill it to the pixel does not scroll
 *                 and shows no shadow; the same box with more rows scrolls and shows the shadow at the top of its
 *                 scroll, and the shadow lies at the box's foot, across its width. It fails on the sticky last child
 *                 the shadow was before (its scroll height was one row gap over the box's height).
 * Source:         new in the kit (v0.68.0).
 */
import { expect, test } from './csp.js';

test.describe('the foot shadow takes no room (K275)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 630 });
    await page.goto('/?screen=foot&theme=light');
  });

  test('a box with a row gap whose content fits does not scroll and shows no shadow', async ({
    page,
  }) => {
    const box = page.locator('#gap-fits');
    const seen = await box.evaluate((el) => ({
      scroll: el.scrollHeight,
      client: el.clientHeight,
      opacity: getComputedStyle(el, '::after').opacity,
    }));
    expect(seen.scroll).toBe(seen.client);
    // Firefox reports a held-back animation as 4.5e-8, not 0.
    expect(Number(seen.opacity)).toBeCloseTo(0, 5);
  });

  test('the same box with more rows scrolls, and the shadow shows at its foot', async ({
    page,
  }) => {
    const box = page.locator('#gap-more');
    const seen = await box.evaluate((el) => ({
      scroll: el.scrollHeight,
      client: el.clientHeight,
      opacity: Number(getComputedStyle(el, '::after').opacity),
      height: getComputedStyle(el, '::after').height,
    }));
    expect(seen.scroll).toBeGreaterThan(seen.client);
    // The fade follows the box's last child by a named view timeline (`timeline-scope`, css/scroll-box.css): a browser
    // without scroll-driven animations or without the scope shows no shadow at all.
    // (WebKit on Linux answers yes to `CSS.supports` and runs none: what is asked is whether an animation has a
    // scroll timeline.)
    test.skip(
      !(await page.evaluate(() =>
        document
          .getAnimations()
          .some((a) => a.timeline !== null && Reflect.has(a.timeline, 'source')),
      )),
      'no animation on a scroll timeline in this browser',
    );
    expect(seen.opacity).toBeGreaterThan(0.9);
    expect(seen.height).toBe('22px');
    // Where the content ends the shadow is gone.
    await box.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await expect
      .poll(() => box.evaluate((el) => Number(getComputedStyle(el, '::after').opacity)))
      .toBeCloseTo(0, 5);
  });
});
