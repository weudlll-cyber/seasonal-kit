/**
 * @file   showcase/axe.spec.ts
 * @brief  axe finds nothing on any showcase screen, at the owner's three windows, in both themes
 *         (v0.67.3, owner decision of 2026-12-22: everything checkable).
 *
 * Responsibility: opens every screen the showcase serves (the bare screens, the fixtures, the large-
 *                 text screens) at 1280x630, 1279x663 and 390x844, light and dark, and expects an
 *                 empty list of axe violations on the whole page.
 * Depends on:     @playwright/test, @axe-core/playwright, ./csp, ./screens
 * Source:         new in the kit.
 */
import { AxeBuilder } from '@axe-core/playwright';

import { test, expect } from './csp.js';
import { settled, THEMES } from './screens.js';

const WINDOWS = [
  [1280, 630],
  [1279, 663],
  [390, 844],
] as const;

// Every `?screen=` the showcase answers to, and the showcase page itself (null).
const SCREENS = [
  null,
  'result',
  'scroll-box',
  'whole-rows',
  'plain',
  'names',
  'least-line',
  'list-rest',
  'content-box',
  'own-pin',
  'own-pin-fits',
  'scroll-box-padded',
  'page-fit',
  'draw',
  'places',
  'full-header',
  'strip',
  'cases-header',
  'figures',
  'shared',
  'long-board',
  'long-list',
  'long-board-docked',
  'long-list-docked',
  'long-board-multi',
  'long-list-multi',
  'long-board-docked-multi',
  'long-list-docked-multi',
  'winners',
  'tall-reveal',
  'short-result',
  'boxed-board',
  'boxed-list',
  'wrapped-board',
  'wrapped-list',
  'panel-free',
  'panel-bounded',
  'test-round',
  'testers-only',
  'bar',
  'card',
  'round',
  'panel',
  'board-result',
] as const;

for (const theme of THEMES) {
  for (const [width, height] of WINDOWS) {
    for (const screen of SCREENS) {
      const name = `${screen ?? 'showcase'} ${String(width)}x${String(height)} ${theme}`;
      test(`axe finds nothing: ${name}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto(`/?theme=${theme}${screen === null ? '' : `&screen=${screen}`}`);
        await settled(page);
        const found = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(
          found.violations.map(
            (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
          ),
        ).toEqual([]);
      });
    }
  }
}
