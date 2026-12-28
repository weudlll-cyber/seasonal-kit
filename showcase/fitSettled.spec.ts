/**
 * @file   showcase/fitSettled.spec.ts
 * @brief  The testing tools wait for the fit: a look straight after a resize sees the screen fitted (K281).
 *
 * Responsibility: a fitted screen whose size follows `--fit` is resized; the fit marks its root `data-sk-fit-pending`
 *                 from the call for a fitting until the last has run (the page's own observer counts the marks), and
 *                 `motionEnded` with no quiet moment (as the probe asks for it) returns with the fit done, so the scale
 *                 it reads then is the settled one. The proof that the wait itself fails without the signal is in
 *                 ../src/testing/sweepMotion.test.ts (a real browser answers a look so fast that the old wait won).
 * Depends on: @playwright/test, ./shipped.js, ../src/testing/sweepMotion.js
 * Source:     new in the kit (v0.68.0).
 */

import { motionEnded } from '../src/testing/sweepMotion.js';
import { expect, test } from './csp.js';
import { fitScript } from './shipped.js';

// A screen as high as the window whose content is 500 px at scale 1 and follows the scale.
const PAGE =
  '<main id="root" style="height: 100vh; overflow: hidden; margin: 0">' +
  '<div id="content" style="height: calc(500px * var(--fit, 1))">screen</div></main>';

test('a look after a resize waits for the fit, with no quiet moment asked', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 663 });
  await page.setContent(PAGE);
  await page.addScriptTag({
    type: 'module',
    content: `${fitScript()}
window.stop = watchFit(root, true, { grow: false });
window.marked = 0;
new MutationObserver((list) => {
  for (const m of list) if (root.hasAttribute('data-sk-fit-pending') && m.oldValue === null) window.marked += 1;
}).observe(root, { attributes: true, attributeFilter: ['data-sk-fit-pending'], attributeOldValue: true });`,
  });
  const scale = (): Promise<string | null> =>
    page.locator('#root').getAttribute('data-sk-fit-scale');
  await expect.poll(scale).toBe('1');
  await page.setViewportSize({ width: 1280, height: 400 });
  expect(await motionEnded(page, [], { limit: 5000, quiet: 0 })).toBeNull();
  // 400 px of room for 500 px of content: the fit has run, at 0.8, and its mark is gone.
  expect(await scale()).toBe('0.8');
  // The fit marked its root at least once for the resize (it was heard, and a fitting was asked for).
  expect(
    await page.evaluate(() => (window as unknown as { marked: number }).marked),
  ).toBeGreaterThan(0);
  expect(await page.locator('[data-sk-fit-pending]').count()).toBe(0);
});
