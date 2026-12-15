/**
 * @file   showcase/dockPhoneReserve.spec.ts
 * @brief  On a phone nothing is kept free for the docked chat strip: the room under the content is
 *         what the chat bar and the call slot take, whatever `--sk-dock-strip-height` a page sets.
 *
 * Responsibility: at 390 x 844 with the strip token at 150 px on `:root` (Bingo's page sets it), the
 *                 content box ends where the dock begins, and the dock ends one margin above the
 *                 window's bottom edge: no room is reserved that the bar and the slot do not use
 *                 (Bingo's report of 2026-12-15, v0.64.2).
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (Seasonal Bingo Royale's measure on v0.64.0).
 */
import { expect, test } from '@playwright/test';

import { settled } from './screens.js';

test('a phone reserves nothing for the strip: the room under the content is the dock', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sweep/?screen=dock');
  await page.addStyleTag({ content: ':root { --sk-dock-strip-height: 150px }' });
  await settled(page);
  const at = await page.evaluate(() => {
    const box = (selector: string): DOMRect =>
      (document.querySelector(selector) ?? document.body).getBoundingClientRect();
    const dock = box('.sk-chat-dock');
    return {
      mainBottom: box('.sk-docked-main').bottom,
      dockTop: dock.top,
      dockBottom: dock.bottom,
      dockHeight: dock.height,
      taken: box('.sk-chat-dock-row').height + box('.sk-call-slot').height,
      margin: parseFloat(
        getComputedStyle(document.querySelector('.sk-chat-dock') ?? document.body).marginBottom,
      ),
    };
  });
  expect(at.mainBottom).toBeCloseTo(at.dockTop, 0);
  expect(at.dockBottom + at.margin).toBeCloseTo(844, 0);
  expect(at.dockHeight).toBeLessThanOrEqual(at.taken + 12);
});

// A page that gives the docked screen less than its dock needs (Mini Games: 37 px against the 108 px of a
// call strip and a chat bar at 320 x 568 and a 32 px root font): the screen is as high as the dock, and the
// bar and its field lie inside it, not over what is below (v0.64.2).
for (const font of [16, 32]) {
  test(`a screen given less than its dock needs still holds the dock: ${String(font)} px text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/sweep/?screen=dock');
    await page.addStyleTag({
      content: `html { font-size: ${String(font)}px } .sk-docked { flex: none !important; height: 37px !important }`,
    });
    await settled(page);
    const at = await page.evaluate(() => {
      const box = (selector: string): DOMRect =>
        (document.querySelector(selector) ?? document.body).getBoundingClientRect();
      return { screen: box('.sk-docked'), dock: box('.sk-chat-dock'), bar: box('.sk-chat-bar') };
    });
    expect(at.screen.height).toBeGreaterThanOrEqual(at.dock.height - 0.5);
    expect(at.dock.bottom).toBeLessThanOrEqual(at.screen.bottom + 0.5);
    expect(at.bar.bottom).toBeLessThanOrEqual(at.dock.bottom + 0.5);
  });
}

// The open sheet in the same squeezed screen keeps its head and one message line, and the bar under it is
// whole: one floor (`--sk-sheet-least`) decides, at every font (v0.64.2, Mini Games' 320 x 568 at 32 px).
for (const font of [16, 32]) {
  test(`the open sheet keeps a message line in a squeezed screen: ${String(font)} px text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/sweep/?screen=dock');
    await page.addStyleTag({
      content: `html { font-size: ${String(font)}px } .sk-docked { flex: none !important; height: 37px !important }`,
    });
    await page.getByTestId('chat-bar').click();
    await settled(page);
    const at = await page.evaluate(() => {
      const box = (selector: string): DOMRect =>
        (document.querySelector(selector) ?? document.body).getBoundingClientRect();
      return {
        screen: box('.sk-docked'),
        dock: box('.sk-chat-dock'),
        sheet: box('.sk-chat-dock-body'),
        head: box('.sk-chat-dock-head'),
        bar: box('.sk-chat-bar'),
        page: document.documentElement.scrollHeight,
      };
    });
    expect(at.sheet.height).toBeGreaterThanOrEqual(at.head.height + font * 1.5);
    expect(at.bar.top).toBeGreaterThanOrEqual(at.sheet.bottom - 0.5);
    expect(at.dock.bottom).toBeLessThanOrEqual(at.screen.bottom + 0.5);
    expect(at.bar.bottom).toBeLessThanOrEqual(at.dock.bottom + 0.5);
  });
}
