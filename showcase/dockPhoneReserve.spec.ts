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

import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

// The boxes of some selectors, by the name given to each (a selector that is not drawn reads the body).
interface Rect {
  top: number;
  bottom: number;
  height: number;
}
const rectsOf = <Name extends string>(
  page: Page,
  selectors: Record<Name, string>,
): Promise<Record<Name, Rect>> =>
  page.evaluate(
    (named) =>
      Object.fromEntries(
        Object.entries(named as Record<string, string>).map(([name, selector]) => [
          name,
          (document.querySelector(selector) ?? document.body)
            .getBoundingClientRect()
            .toJSON() as Rect,
        ]),
      ) as Record<Name, Rect>,
    selectors,
  );

// A screen given less than its dock needs: 37 px high, at the font asked for.
const squeezed = (font: number): string =>
  `html { font-size: ${String(font)}px } .sk-docked { flex: none !important; height: 37px !important }`;

test('a phone reserves nothing for the strip: the room under the content is the dock', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sweep/?screen=dock');
  await page.addStyleTag({ content: ':root { --sk-dock-strip-height: 150px }' });
  await settled(page);
  const at = await rectsOf(page, {
    main: '.sk-docked-main',
    dock: '.sk-chat-dock',
    row: '.sk-chat-dock-row',
    slot: '.sk-call-slot',
  });
  const margin = await page.evaluate(() =>
    parseFloat(
      getComputedStyle(document.querySelector('.sk-chat-dock') ?? document.body).marginBottom,
    ),
  );
  expect(at.main.bottom).toBeCloseTo(at.dock.top, 0);
  expect(at.dock.bottom + margin).toBeCloseTo(844, 0);
  expect(at.dock.height).toBeLessThanOrEqual(at.row.height + at.slot.height + 12);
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
    await page.addStyleTag({ content: squeezed(font) });
    await settled(page);
    const at = await rectsOf(page, {
      screen: '.sk-docked',
      dock: '.sk-chat-dock',
      bar: '.sk-chat-bar',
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
    await page.addStyleTag({ content: squeezed(font) });
    await page.getByTestId('chat-bar').click();
    await settled(page);
    const at = await rectsOf(page, {
      screen: '.sk-docked',
      dock: '.sk-chat-dock',
      sheet: '.sk-chat-dock-body',
      head: '.sk-chat-dock-head',
      bar: '.sk-chat-bar',
    });
    expect(at.sheet.height).toBeGreaterThanOrEqual(at.head.height + font * 1.5);
    expect(at.bar.top).toBeGreaterThanOrEqual(at.sheet.bottom - 0.5);
    expect(at.dock.bottom).toBeLessThanOrEqual(at.screen.bottom + 0.5);
    expect(at.bar.bottom).toBeLessThanOrEqual(at.dock.bottom + 0.5);
  });
}
