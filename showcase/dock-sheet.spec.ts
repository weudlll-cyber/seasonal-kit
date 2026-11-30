/**
 * @file   showcase/dock-sheet.spec.ts
 * @brief  The open chat sheet on phones, in a real browser: it yields height before the bar does,
 *         and a control half under it is not judged for target size (v0.43.0).
 *
 * Responsibility: on 320 x 568 at 16 and 32 px root font, with the sheet open and a field in the
 *                 bar under a part 8 rem high, the dock ends inside the window, the bar and its
 *                 field are whole, and the sheet keeps its head and a line of a message.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (Mini Games' reports on v0.42.1).
 */
import { expect, test, type Page } from '@playwright/test';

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
