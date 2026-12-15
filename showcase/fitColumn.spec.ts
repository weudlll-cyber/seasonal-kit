/**
 * @file   showcase/fitColumn.spec.ts
 * @brief  A screen of a flexible stage with a bar below it is fitted as large as the stage alone: what
 *         the stage takes of the free room is no content (v0.64.0; Cases' organiser beside its players).
 *
 * Depends on: @playwright/test, ./shipped.js
 * Source:     the parts of seasonal-cases apps/web/src/stage (Stage.tsx, stage.css) at cbe44b8.
 */
import { expect, test } from '@playwright/test';

import { fitScript } from './shipped.js';

// As high as its content: a height of its own would be taken for the layout's (./fitMeasure).
const BAR = '<nav style="flex: none; padding: 16px">Begin</nav>';

// A heading, a stage that takes the rest, with its picture placed in it, and under it what the role has.
const screen = (under: string): string =>
  '<main id="root" style="display: flex; flex-direction: column; gap: 8px; height: calc(100vh - 140px); ' +
  'overflow-y: auto; margin: 0"><h1 style="margin: 0; flex: none">The stage</h1>' +
  '<div style="position: relative; flex: 1; min-height: 12.5rem; overflow: hidden">' +
  '<div style="position: absolute; inset: 0"><span style="position: absolute; top: 60%">case</span></div>' +
  `</div>${under}</main>`;

for (const [width, height] of [
  [1280, 630],
  [1279, 663],
  [390, 844],
] as const) {
  test(`${String(width)}: a stage over a bar is as large as a stage alone`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const under of [BAR, '']) {
      await page.setContent(screen(under));
      await page.addScriptTag({
        type: 'module',
        content: `${fitScript()}\nwindow.fitted = settle(root, root, 0.6);`,
      });
      await expect
        .poll(() => page.evaluate(() => (window as unknown as { fitted?: number }).fitted))
        .toBe(1);
    }
  });
}
