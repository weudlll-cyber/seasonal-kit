/**
 * @file   showcase/afterFit.spec.ts
 * @brief  An animation of a fitted screen can start from the moment the screen is fitted: `sk-after-fit`
 *         holds it paused until the root has settled (`data-sk-fit-scale`), then it runs (v0.64.1, K184).
 *
 * Depends on: @playwright/test, ./shipped.js
 * Source:     new in the kit.
 */
import { expect, test } from './csp.js';
import { fitScript, shipped } from './shipped.js';

const FIT_CSS = shipped('css/fit.css');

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
window.stop = watchFit(root, true);`,
  });
  await expect(page.locator('#root')).toHaveAttribute('data-sk-fit-scale', /.+/);
  expect(await stateOf(page, 'a')).toBe('running');
  // A fit again does not stop it.
  await page.evaluate(() => {
    (window as unknown as { stop: () => void }).stop();
  });
  expect(await stateOf(page, 'a')).toBe('running');
});
