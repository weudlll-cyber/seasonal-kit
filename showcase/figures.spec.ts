/**
 * @file   showcase/figures.spec.ts
 * @brief  The player figure's screen in a browser, both themes (K153).
 *
 * Responsibility: on ./FigureScreen (`?screen=figures`): every family row shows each of its
 *                 options once, every figure image loads, the busts are 24, 32 and 48 px high and
 *                 the whole figures 64 and 128 px (3:4 wide), axe finds nothing serious or
 *                 critical, and the page does not scroll sideways. Pictures in light and dark at
 *                 desktop-1280x720 and phone-390x844 go to showcase/screens/ (git-ignored) for
 *                 the owner.
 * Depends on:     @playwright/test, @axe-core/playwright, ./screens
 * Source:         new in the kit.
 */
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { SCREENS, settled, THEMES, VIEWPORTS } from './screens.js';

const SHOWN = VIEWPORTS.filter((v) => v.name === 'desktop-1280x720' || v.name === 'phone-390x844');

// The page, its fonts and every figure image decoded.
async function open(page: Page, theme: string): Promise<void> {
  await page.goto(`/?theme=${theme}&screen=figures`);
  await settled(page);
  await page.evaluate(() =>
    Promise.all(
      [...document.images].map((img) => (img.complete ? Promise.resolve() : img.decode())),
    ),
  );
}

for (const theme of THEMES) {
  for (const viewport of SHOWN) {
    test(`figures: loaded, axe-clean, no sideways scroll, ${viewport.name}, ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await open(page, theme);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const broken = await page.evaluate(
        () => [...document.images].filter((img) => img.naturalWidth === 0).length,
      );
      expect(broken).toBe(0);
      const found = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      expect(
        found.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
      ).toEqual([]);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(wide).toBeLessThanOrEqual(viewport.width);
      await page.screenshot({
        path: `${SCREENS}figures-${viewport.name}-${theme}.png`,
        fullPage: true,
      });
    });
  }
}

test('figures: every option once, and the sizes of bust and full', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, 'light');
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="family-"]')].map((ul): [string, number] => [
      ul.getAttribute('data-testid') ?? '',
      ul.querySelectorAll('img').length,
    ]),
  );
  const counts = Object.fromEntries(rows);
  expect(counts).toEqual({
    'family-body': 2,
    'family-bottom': 5,
    'family-pattern': 5,
    'family-topColour': 16,
    'family-skin': 8,
    'family-head': 2,
    'family-expression': 4,
    'family-hair': 10,
    'family-hairColour': 11,
    'family-beard': 5,
    'family-glasses': 4,
    'family-headwear': 6,
    'family-wheelchair': 2,
    'family-item': 24,
  });
  for (const [id, height, width] of [
    ['bust-24', 24, 24],
    ['bust-32', 32, 32],
    ['bust-48', 48, 48],
    ['full-64', 64, 48],
    ['full-128', 128, 96],
  ] as const) {
    const boxes = await page.locator(`[data-testid="${id}"] img`).evaluateAll((imgs) =>
      imgs.map((img) => {
        const box = img.getBoundingClientRect();
        return [Math.round(box.height), Math.round(box.width)];
      }),
    );
    expect(boxes).toHaveLength(12);
    for (const box of boxes) expect(box).toEqual([height, width]);
  }
  // Every random figure is named for a screen reader.
  await expect(page.getByRole('img', { name: "Player 1000's figure" })).toHaveCount(6);
});
