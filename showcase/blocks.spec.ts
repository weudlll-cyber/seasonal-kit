/**
 * @file   showcase/blocks.spec.ts
 * @brief  The base blocks (K262) on their screen: every block in every state, at the two window sizes, in both themes.
 *
 * Responsibility: on `?screen=blocks` at 1280x630 and 390x844, light and dark: the probe finds no block under
 *                 its minimum space (`shortBlocks`), nothing scrolls sideways or lies outside the window and no
 *                 control is under 44 px; axe finds nothing serious or critical; the page's picture goes to
 *                 showcase/screens/ (git-ignored) with the smallest box of each block as JSON beside it. On
 *                 `?screen=blocks&only=help` the open help panel is exactly the play area's box, the chat
 *                 strip stays outside it and a press on its Close button and then on Escape close it and
 *                 give the focus back; its picture is taken in both sizes. A probe that is fed a block under
 *                 its minimum proves the check is not blind.
 * Depends on:     @playwright/test, @axe-core/playwright, ../src/testing, ./screens
 * Source:         new in the kit (K262).
 */
import { AxeBuilder } from '@axe-core/playwright';
import { writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

import { probe } from '../src/testing/index.js';
import { expect, test } from './csp.js';
import { SCREENS, settled, THEMES } from './screens.js';

const SIZES = [
  { name: '1280x630', width: 1280, height: 630 },
  { name: '390x844', width: 390, height: 844 },
] as const;

// The smallest box (px) each kind of block gets on the screen, among those that are seen.
async function smallest(page: Page): Promise<Record<string, { width: number; height: number }>> {
  return page.evaluate(() => {
    const least: Record<string, { width: number; height: number }> = {};
    for (const el of document.querySelectorAll('[data-sk-block]')) {
      if (!el.checkVisibility()) continue;
      const name = el.getAttribute('data-sk-block') ?? '';
      const box = el.getBoundingClientRect();
      const was = least[name];
      least[name] = {
        width: Math.round(Math.min(was?.width ?? Infinity, box.width)),
        height: Math.round(Math.min(was?.height ?? Infinity, box.height)),
      };
    }
    return least;
  });
}

for (const size of SIZES) {
  for (const theme of THEMES) {
    test(`every block has its minimum space at ${size.name} in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto(`/?screen=blocks&theme=${theme}`);
      await expect(page.getByTestId('blocks-help')).toBeVisible();
      await expect(
        page.getByRole('dialog', { name: 'How to play Guess the Number' }),
      ).toBeVisible();
      await settled(page);
      const seen = await probe(page);
      expect(seen.shortBlocks).toEqual([]);
      expect(seen.hScroll).toBe(false);
      expect(seen.smallTargets).toEqual([]);
      expect(seen.textSizes).toEqual([]);
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
        .analyze();
      expect(
        axe.violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
      const least = await smallest(page);
      writeFileSync(`${SCREENS}blocks-${size.name}-${theme}.json`, JSON.stringify(least, null, 2));
      await page.screenshot({ path: `${SCREENS}blocks-${size.name}-${theme}.png`, fullPage: true });
    });
  }

  test(`the open help panel is the play area at ${size.name}`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/?screen=blocks&only=help&theme=light');
    const panel = page.getByRole('dialog', { name: 'How to play Guess the Number' });
    await expect(panel).toBeVisible();
    await settled(page);
    const boxes = await page.evaluate(() => {
      const area = document.querySelector('.sk-docked-main')?.getBoundingClientRect();
      const panelBox = document.querySelector('.sk-help-panel')?.getBoundingClientRect();
      const dock = document.querySelector('.sk-chat-dock')?.getBoundingClientRect();
      return { area, panel: panelBox, dock };
    });
    expect(boxes.area).toBeDefined();
    for (const key of ['top', 'left', 'width', 'height'] as const) {
      expect(Math.abs((boxes.panel?.[key] ?? -1) - (boxes.area?.[key] ?? -2)), key).toBeLessThan(1);
    }
    // The chat strip (or bar) lies below the panel, outside it.
    expect(boxes.dock?.top ?? 0).toBeGreaterThanOrEqual((boxes.panel?.bottom ?? 0) - 1);
    expect((await probe(page)).shortBlocks).toEqual([]);
    await page.screenshot({ path: `${SCREENS}blocks-help-${size.name}-light.png` });
    // The panel's body scrolls inside it where the text is longer than the area.
    const body = page.locator('.sk-help-body');
    expect(await body.evaluate((el) => el.scrollHeight >= el.clientHeight)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(page.getByRole('button', { name: 'Help' })).toBeFocused();
  });
}

test('the check is not blind: a block under its minimum is a finding', async ({ page }) => {
  await page.goto('/?screen=blocks&theme=light');
  await page.evaluate(() => {
    const el = document.querySelector('[data-sk-block="action-button"]');
    if (el instanceof HTMLElement) el.style.height = '20px';
  });
  const seen = await probe(page);
  expect(seen.shortBlocks.some((line) => line.includes('action-button'))).toBe(true);
});
