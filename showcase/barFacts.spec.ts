/**
 * @file   showcase/barFacts.spec.ts
 * @brief  Two facts side by side in the game bar on a phone keep a clear gap (v0.64.2).
 *
 * Responsibility: at 390 x 844 in the phone view, "29 cases left" and "Your case 30" in one `.sk-game-bar`
 *                 stand at least 12 px apart (Cases' report: 4 px, they read as one fact).
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (Seasonal Cases' measure on v0.64.0).
 */
import { expect, test } from '@playwright/test';

import { settled } from './screens.js';

test('two facts in the phone game bar are 12 px apart or more', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sweep/?screen=fitted');
  await settled(page);
  const gap = await page.evaluate(() => {
    document.documentElement.setAttribute('data-sk-view', 'phone');
    const bar = document.createElement('header');
    bar.className = 'sk-game-bar';
    bar.innerHTML = '<span>29 cases left</span><span>Your case 30</span>';
    document.body.prepend(bar);
    const [one, two] = [...bar.children].map((e) => e.getBoundingClientRect());
    return (two?.left ?? 0) - (one?.right ?? 0);
  });
  expect(gap).toBeGreaterThanOrEqual(12);
});
