/**
 * @file   showcase/showcase.spec.ts
 * @brief  The showcase in every viewport and theme: a screenshot each, and no serious or
 *         critical axe violation; the app header's folded menu and dev menu opened on phones.
 *
 * Responsibility: for 5 viewports × 2 themes × 2 docked screens (the start card, the result page),
 *                 the page loads with that theme on <html>, a full-page screenshot lands in
 *                 showcase/screens/<screen>-<viewport>-<theme>.png (git-ignored, the previous
 *                 run's deleted by ./global-setup.ts), and axe with the WCAG 2.0–2.2 A and AA
 *                 rules finds nothing serious or critical. The phone viewports also show the
 *                 kit's phone layout (the chat bar instead of the strip). On each phone viewport
 *                 and theme the header's menu is opened, then the dev sign-in menu inside the
 *                 third header, each checked by axe, the screen `header-menu-…`.
 * Depends on:     @playwright/test, @axe-core/playwright, ./screens
 * Source:         seasonal-mini-games e2e/access.spec.ts and e2e/screens.ts at 866df03 (the axe
 *                 tags, the serious-or-critical filter, the light and dark screens).
 */
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { SCREENS, SCREENS_SHOWN, settled, THEMES, VIEWPORTS } from './screens.js';

// Serious or critical axe violations of the page as it is now, as "rule: targets". axe ships
// WCAG 2.5.8's `target-size` (24 px) switched off by default. The `wcag22aa` tag already
// selects it; the option keeps it on whatever the tags become (since v0.11.0, DECISIONS K33),
// so a pointer target under 24 px fails here (the probe test below proves it runs).
async function seriousViolations(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .options({ rules: { 'target-size': { enabled: true } } })
    .analyze();
  return result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

// The kit's focus ring (DECISIONS K29), for the owner to look at: Tab from the page's start
// into the first app header, a screen of that header with its ring, and axe on the page.
for (const at of [VIEWPORTS[0], VIEWPORTS[4]]) {
  for (const theme of THEMES) {
    test(`focus ring at ${at.name} in ${theme}`, async ({ page, browserName }) => {
      await page.setViewportSize({ width: at.width, height: at.height });
      await page.goto(`/?theme=${theme}`);
      const header = page.getByTestId('app-header').first();
      const brand = header.locator('.sk-header-brand');
      // The showcase's own back link and toggle come first; Tab on to the header's brand. WebKit's Tab
      // skips links (Safari's own setting, off by default), so there a key press puts the page in keyboard
      // use and the brand is focused by script: its ring is the same one.
      if (browserName === 'webkit') {
        await page.keyboard.press('Tab');
        await brand.focus();
      }
      for (
        let i = 0;
        i < 6 && !(await brand.evaluate((el) => el === document.activeElement));
        i++
      ) {
        await page.keyboard.press('Tab');
      }
      await expect(brand).toBeFocused();
      const outline = await brand.evaluate((el) => getComputedStyle(el).outlineStyle);
      expect(outline).toBe('solid');
      await header.screenshot({ path: `${SCREENS}focus-ring-${at.name}-${theme}.png` });
      expect(await seriousViolations(page), `focus ring at ${at.name}`).toEqual([]);
    });
  }
}

// The check of 24 px targets is really on: two 10 px buttons side by side are reported (one
// alone, with room around it, would pass by WCAG 2.5.8's spacing exception).
test('axe reports a pointer target under 24 px', async ({ page }) => {
  await page.goto('/?theme=light');
  await page.evaluate(() => {
    const pair = document.createElement('div');
    pair.style.cssText = 'display:flex;gap:0;';
    for (const label of ['a', 'b']) {
      const tiny = document.createElement('button');
      tiny.textContent = label;
      tiny.style.cssText = 'width:10px;height:10px;padding:0;border:0;font-size:8px;';
      pair.append(tiny);
    }
    document.querySelector('main')?.prepend(pair);
  });
  const found = await seriousViolations(page);
  expect(found.some((v) => v.startsWith('target-size:'))).toBe(true);
});

// 320 px, the narrowest width WCAG 1.4.10 asks for: nothing on the page scrolls sideways.
test('no sideways scrolling at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/?theme=light');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(wide).toBeLessThanOrEqual(320);
});

for (const viewport of VIEWPORTS) {
  for (const theme of THEMES) {
    for (const shown of SCREENS_SHOWN) {
      test(`${shown} at ${viewport.name} in ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(`/?theme=${theme}${shown === 'start' ? '' : `&screen=${shown}`}`);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const phone = viewport.width < 900;
        await expect(page.getByTestId('chat-dock')).toHaveAttribute(
          'data-sk-view',
          phone ? 'phone' : 'desktop',
        );
        // The picture is of a fit that has come to rest: the bars' size follows the fit, which is still moving while
        // the fonts load (two runs of the same code gave two pictures at 1920 x 1080).
        await settled(page);
        await page.screenshot({
          path: `${SCREENS}${shown}-${viewport.name}-${theme}.png`,
          fullPage: true,
        });
        expect(await seriousViolations(page), `axe at ${viewport.name} in ${theme}`).toEqual([]);
      });
    }
    if (viewport.width >= 960) continue;
    test(`header menu at ${viewport.name} in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(`/?theme=${theme}`);
      const menus = page.getByTestId('menu-button');
      await menus.first().click();
      await expect(menus.first()).toHaveAttribute('aria-expanded', 'true');
      expect(await seriousViolations(page), `menu at ${viewport.name}`).toEqual([]);
      // The third header's menu holds the dev tools.
      await menus.first().click();
      await menus.nth(2).click();
      await page.getByTestId('dev-menu').click();
      await expect(page.getByTestId('dev-menu-panel').first()).toBeVisible();
      await page.screenshot({
        path: `${SCREENS}header-menu-${viewport.name}-${theme}.png`,
        fullPage: true,
      });
      expect(await seriousViolations(page), `dev menu at ${viewport.name}`).toEqual([]);
    });
  }
}
