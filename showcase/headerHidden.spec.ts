/**
 * @file   showcase/headerHidden.spec.ts
 * @brief  The header-hidden mode (K326) on a real browser: the kit's header is not drawn while the mark is on.
 *
 * Responsibility: on the showcase page, which holds kit headers, every `sk-header` is drawn; with `data-sk-header-hidden`
 *                 on <html> (what `useFocusMode(true, true)` sets) none is, and nothing of it takes room; the mark off, they
 *                 are all back. The focus mark alone (`data-sk-focus`) hides none: a game that uses the focus mode with the
 *                 kit's header keeps it.
 * Depends on:     @playwright/test, ./csp, ./screens
 * Source:         new in the kit (K326).
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const drawn = (page: import('@playwright/test').Page): Promise<number> =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('.sk-header')].filter(
        (h) => h.getBoundingClientRect().height > 0,
      ).length,
  );

test('the kit header is not drawn while the header-hidden mark is on, and back when it is off', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto('/');
  await settled(page);
  const all = await page.locator('.sk-header').count();
  expect(all).toBeGreaterThan(0);
  expect(await drawn(page)).toBe(all);
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-sk-focus', '');
  });
  expect(await drawn(page)).toBe(all);
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-sk-header-hidden', '');
  });
  expect(await drawn(page)).toBe(0);
  await page.evaluate(() => {
    document.documentElement.removeAttribute('data-sk-header-hidden');
  });
  expect(await drawn(page)).toBe(all);
});
