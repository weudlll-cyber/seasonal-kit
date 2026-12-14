/**
 * @file   showcase/fitResize.spec.ts
 * @brief  A fit is not stale after a window resize: a game that renders its new layout a task after
 *         the resize, as React does, is fitted to what it then shows (v0.64.0, BACKLOG 161).
 *
 * Depends on: @playwright/test, ./shipped.js
 * Source:     new in the kit.
 */
import { expect, test } from '@playwright/test';

import { fitScript } from './shipped.js';

// A screen as high as the window, whose game drops to a compact layout a moment after a resize.
const PAGE =
  '<main id="root" style="height: 100vh; overflow: hidden; margin: 0">' +
  '<div id="content" style="height: 500px">screen</div></main>';

test('content a game renders after the resize is fitted again', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 663 });
  await page.setContent(PAGE);
  await page.addScriptTag({
    type: 'module',
    content: `${fitScript()}
window.stop = watchFit(root, 'mini-games', true, { grow: false });
window.addEventListener('resize', () => setTimeout(() => { content.style.height = '200px'; content.textContent = 'compact'; }, 50));`,
  });
  const scale = (): Promise<string | null> =>
    page.locator('#root').getAttribute('data-sk-fit-scale');
  await expect.poll(scale).toBe('1');
  await page.setViewportSize({ width: 1280, height: 400 });
  // The compact layout fits the lower window at scale 1.
  await expect(page.locator('#content')).toHaveText('compact');
  await expect.poll(scale).toBe('1');
});
