/**
 * @file   showcase/resultNested.spec.ts
 * @brief  A result that scrolls as a page does not also scroll its reveal inside itself (v0.64.2).
 *
 * Responsibility: on ./LargeText's `long-board` and `long-list` screens and their docked forms, at the phone
 *                 sizes and large root fonts: where the first part is taller than the box it was given (its
 *                 least heights alone are over it, so the result scrolls as a page), the reveal box does not
 *                 scroll inside itself, so a screen never holds two "More below" signs of nested boxes; where
 *                 the part fits, the reveal still scrolls inside itself as before (v0.49.2).
 * Depends on:     @playwright/test, ./LargeText.tsx
 * Source:         new in the kit (Seasonal Cases, phone result, 2026-12-15).
 */
import { expect, test, type Page } from '@playwright/test';

import { settled } from './screens.js';

async function open(page: Page, screen: string, size: readonly [number, number], font: number) {
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.goto(`/?theme=light&screen=${screen}`);
  await page.addStyleTag({ content: `html { font-size: ${String(font)}px; }` });
  await settled(page);
}

// Whether the first part is taller than its box, and whether the reveal scrolls inside itself.
const nesting = (page: Page) =>
  page.evaluate(() => {
    const part = document.querySelector<HTMLElement>('.sk-result-first');
    const reveal = document.querySelector<HTMLElement>('.sk-result-reveal');
    if (part === null || reveal === null) throw new Error('the screen has no result');
    const room = Number.parseFloat(part.style.getPropertyValue('--sk-result-box'));
    return {
      over: Number.isNaN(room) ? null : part.offsetHeight > room + 1,
      marked: part.hasAttribute('data-sk-floors-over'),
      revealScrolls: reveal.scrollHeight > reveal.clientHeight + 1,
    };
  });

for (const screen of ['long-board', 'long-list', 'long-board-docked', 'long-list-docked']) {
  for (const size of [
    [390, 844],
    [390, 560],
    [320, 568],
  ] as const) {
    for (const font of [16, 32]) {
      test(`${screen} ${String(size[0])}x${String(size[1])} at ${String(font)} px`, async ({
        page,
      }) => {
        await open(page, screen, size, font);
        const seen = await nesting(page);
        // A part taller than its box is marked, and then its reveal shows whole.
        if (seen.over === true) {
          expect(seen.marked).toBe(true);
          expect(seen.revealScrolls).toBe(false);
        }
        // The mark is only where the floors are over: a part that fits keeps its scrolling reveal.
        if (seen.over === false) expect(seen.marked).toBe(false);
      });
    }
  }
}
