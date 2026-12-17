/**
 * @file   showcase/dock-sheet.spec.ts
 * @brief  The open chat sheet on phones, in a real browser: it yields height before the bar does,
 *         and a control half under it is not judged for target size (v0.43.0).
 *
 * Responsibility: on 320 x 568 at 16 and 32 px root font, with the sheet open and a field in the
 *                 bar under a part 8 rem high, the dock ends inside the window, the bar and its
 *                 field are whole, and the sheet keeps its head and a line of a message. On
 *                 390 x 844 a 44 px button half under the open sheet is reported by axe alone and
 *                 not by the sweep's axe or probe; at 20 px with the sheet shut the sweep
 *                 reports it.
 * Depends on:     @playwright/test, @axe-core/playwright, ../src/testing, ./screens
 * Source:         new in the kit (Mini Games' reports on v0.42.1).
 */
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { axeFinder, probe, sweep } from '../src/testing/index.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const openDock = async (page: Page, font: number): Promise<void> => {
  await page.goto('/sweep/?screen=dock');
  await page.addStyleTag({ content: `html { font-size: ${String(font)}px }` });
  await page.getByTestId('chat-bar').click();
  await settled(page);
};

for (const font of [16, 32]) {
  test(`the open sheet leaves the bar and its field whole: ${String(font)} px text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openDock(page, font);
    const box = async (selector: string) => {
      const found = await page.locator(selector).boundingBox();
      if (found === null) throw new Error(`${selector} is not shown`);
      return { top: found.y, bottom: found.y + found.height, height: found.height };
    };
    const dock = await box('.sk-chat-dock');
    const row = await box('.sk-chat-dock-row');
    const bar = await box('.sk-chat-bar');
    const field = await box('.sweep-field');
    const sheet = await box('.sk-chat-dock-body');
    const head = await box('.sk-chat-dock-head');
    expect(dock.bottom).toBeLessThanOrEqual(568);
    for (const part of [bar, field]) {
      expect(part.top).toBeGreaterThanOrEqual(sheet.bottom - 0.5);
      expect(part.bottom).toBeLessThanOrEqual(row.bottom + 0.5);
      expect(part.height).toBeGreaterThanOrEqual(43.5);
    }
    // The head, the gap and a line of a message.
    expect(sheet.height).toBeGreaterThanOrEqual(head.height + font * 1.5);
  });
}

// The button across the open sheet's top edge, above the sheet's Close: 14 px of it
// above Close, which is too little for axe where a control lies over the rest.
async function halfUnderSheet(page: Page): Promise<void> {
  const close = await page.locator('.sk-chat-dock-close').boundingBox();
  await page.getByTestId('covered').evaluate(
    (el, at) => {
      // Out of the content's scrolling box and absolute, not fixed: axe compares a target only
      // with those of the same scrolling box, and a fixed one only with fixed ones.
      document.body.append(el);
      el.style.cssText =
        `position: absolute; left: ${String(at.left)}px; top: ${String(at.top)}px; ` +
        'width: 44px; height: 44px; padding: 0';
    },
    { left: (close?.x ?? 0) + 4, top: (close?.y ?? 0) - 14 },
  );
}

test('a button half under the open sheet is not judged for its target size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDock(page, 16);
  await halfUnderSheet(page);
  // axe alone does report it: the leaving out is what is tested.
  const raw = await new AxeBuilder({ page }).withRules(['target-size']).analyze();
  expect(JSON.stringify(raw.violations)).toContain('covered');
  const found = await axeFinder(AxeBuilder)(page);
  expect(found.filter((line) => line.startsWith('target-size'))).toEqual([]);
  expect((await probe(page)).smallTargets).toEqual([]);
});

test('the same button at 20 px with the sheet shut is reported', async ({ page }) => {
  const small = {
    name: 'dock',
    open: async (p: Page) => {
      await p.goto('/sweep/?screen=dock');
      await p.addStyleTag({
        content: '.sweep-button { width: 20px; height: 20px; min-height: 0; padding: 0 }',
      });
    },
  };
  const run = sweep(page, [small], {
    axe: axeFinder(AxeBuilder),
    sizes: [{ width: 390, height: 844 }],
    fonts: [16],
    themes: ['light'],
  });
  await expect(run).rejects.toThrow(/small control: \[covered\].* 20x20/);
});

// Measuring the sheet leaves no trace: no style attribute where there was none (v0.64.6).
test('the open sheet leaves no style attribute on its head', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDock(page, 16);
  const head = page.locator('.sk-chat-dock-head');
  await expect(head).toBeVisible();
  expect(await head.evaluate((el) => el.getAttribute('style'))).toBeNull();
});
