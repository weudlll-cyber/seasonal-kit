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
    browserName,
  }) => {
    // The fade follows the box's last child by a named view timeline (`timeline-scope`, css/scroll-box.css). WebKit on
    // Linux answers yes to `CSS.supports` and to `getAnimations` and applies none of it (Browsers run 52200552149); the
    // same build of WebKit on Windows shows the shadow. The fault of K275, the box's own room, is judged above in all.
    test.skip(
      browserName === 'webkit' && process.platform === 'linux',
      'WebKit on Linux runs no scroll-driven animation',
    );
    const box = page.locator('#gap-more');
    const seen = await box.evaluate((el) => ({
      scroll: el.scrollHeight,
      client: el.clientHeight,
      opacity: Number(getComputedStyle(el, '::after').opacity),
      height: getComputedStyle(el, '::after').height,
    }));
    expect(seen.scroll).toBeGreaterThan(seen.client);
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

test.describe('the foot shadow lies in its box’s layer (K285)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 630 });
    await page.goto('/?screen=foot&theme=light');
  });

  test('the shadow does not reach a sibling that lies over the box’s foot', async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === 'webkit' && process.platform === 'linux',
      'WebKit on Linux runs no scroll-driven animation',
    );
    const box = page.locator('#under-box');
    const cover = page.locator('#under-cover');
    // The shadow is there (the box scrolls) ...
    await expect
      .poll(() => box.evaluate((el) => Number(getComputedStyle(el, '::after').opacity)))
      .toBeGreaterThan(0.9);
    // ... and the covered part of the picture is the same with the shadow taken away: nothing of it shows over the sibling.
    const withShadow = await cover.screenshot();
    await page.addStyleTag({ content: '#under-box::after { display: none; }' });
    const without = await cover.screenshot();
    expect(withShadow.equals(without)).toBe(true);
  });
});
