/**
 * @file   showcase/afterFit.spec.ts
 * @brief  An animation of a fitted screen can start from the moment the screen is fitted: `sk-after-fit`
 *         holds it paused until the root has settled (`data-sk-fit-scale`), then it runs (v0.64.1, K184).
 *
 * Depends on: @playwright/test, node:fs, ./shipped.js
 * Source:     new in the kit.
 */
import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { fitScript } from './shipped.js';

const FIT_CSS = readFileSync(new URL('../css/fit.css', import.meta.url), 'utf8');

const PAGE =
  `<style>${FIT_CSS}
@keyframes sk-test-in { from { opacity: 0 } to { opacity: 1 } }
.enter { animation: sk-test-in 60s linear both }</style>` +
  '<main id="root" style="height: 100vh; overflow: hidden; margin: 0">' +
  '<div id="content" style="height: 200px"><p id="a" class="enter sk-after-fit">a</p>' +
  '<p id="b" class="enter">b</p></div></main>';

const stateOf = (page: import('@playwright/test').Page, id: string): Promise<string | undefined> =>
  page.evaluate((who) => document.getElementById(who)?.getAnimations()[0]?.playState, id);

test('an animation with sk-after-fit waits for the first fit, and runs on from it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.setContent(PAGE);
  // Before the fit: the plain animation runs, the one that waits is paused.
  expect(await stateOf(page, 'b')).toBe('running');
  expect(await stateOf(page, 'a')).toBe('paused');
  await page.addScriptTag({
    type: 'module',
    content: `${fitScript()}
window.stop = watchFit(root, 'mini-games', true);`,
  });
  await expect(page.locator('#root')).toHaveAttribute('data-sk-fit-scale', /.+/);
  expect(await stateOf(page, 'a')).toBe('running');
  // A fit again does not stop it.
  await page.evaluate(() => {
    (window as unknown as { stop: () => void }).stop();
  });
  expect(await stateOf(page, 'a')).toBe('running');
});
