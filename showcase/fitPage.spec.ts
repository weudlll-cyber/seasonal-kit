/**
 * @file   showcase/fitPage.spec.ts
 * @brief  A bar beside a screen that grows grows with it, one mounted after the fit too, and nothing
 *         else on the page hears the page's fit (v0.64.0, BACKLOG 158).
 *
 * Depends on: @playwright/test, ./shipped.js, css/ (tokens, fit, bar)
 * Source:     new in the kit.
 */
import { expect, test } from '@playwright/test';

import { fitScript, shipped } from './shipped.js';

const BAR = '<header class="sk-game-bar"><span>Round 2</span></header>';

test('the bars grow with the screen beside them, and nothing else is told', async ({ page }) => {
  await page.setViewportSize({ width: 1279, height: 663 });
  await page.setContent(
    `${BAR}<p id="beside">beside</p>` +
      '<main id="root" style="height: 500px; overflow: hidden"><div style="height: 100px">screen</div></main>',
  );
  // The imports of fit.css and bar.css are of files the page has no server for.
  for (const file of ['tokens', 'fit', 'bar']) {
    await page.addStyleTag({ content: shipped(`css/${file}.css`).replace(/@import[^;]*;/g, '') });
  }
  const size = (selector: string): Promise<number> =>
    page
      .locator(selector)
      .last()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const small = await size('.sk-game-bar');
  await page.addScriptTag({
    type: 'module',
    content: `${fitScript()}\nwindow.fitted = settle(root, root, 0.6, 1.5);`,
  });
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { fitted?: number }).fitted))
    .toBe(1.5);
  expect(await size('.sk-game-bar')).toBeGreaterThan(small);
  // A bar mounted after the fit has the same size.
  await page.evaluate((bar) => {
    document.body.insertAdjacentHTML('beforeend', bar);
  }, BAR);
  expect(await size('.sk-game-bar')).toBeGreaterThan(small);
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.getElementById('beside') as HTMLElement).getPropertyValue(
        '--sk-fit-page',
      ),
    ),
  ).toBe('');
});
