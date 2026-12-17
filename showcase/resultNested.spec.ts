/**
 * @file   showcase/resultNested.spec.ts
 * @brief  A result that scrolls as a page does not also scroll its reveal inside itself (v0.64.2,
 *         v0.64.4).
 *
 * Responsibility: on ./LargeText's `long-board` and `long-list` screens and their docked forms, at the phone
 *                 sizes and large root fonts: where the box the result stands in scrolls, the reveal box does not
 *                 scroll inside itself, so a screen never holds two "More below" signs of nested boxes; where
 *                 nothing scrolls around it, the reveal keeps its own box (v0.49.2). Where the whole
 *                 reveal stands after the placings (v0.64.5, K138), they start above it, in the first view.
 * Depends on:     @playwright/test, ./LargeText.tsx
 * Source:         new in the kit (Seasonal Cases, phone result, 2026-12-15).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(page: Page, screen: string, size: readonly [number, number], font: number) {
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.goto(`/?theme=light&screen=${screen}`);
  await page.addStyleTag({ content: `html { font-size: ${String(font)}px; }` });
  await settled(page);
}

// Whether the box the result stands in scrolls, and whether the reveal scrolls inside itself.
const nesting = (page: Page) =>
  page.evaluate(() => {
    const part = document.querySelector<HTMLElement>('.sk-result-first');
    const reveal = document.querySelector<HTMLElement>('.sk-result-reveal');
    if (part === null || reveal === null) throw new Error('the screen has no result');
    let box = part.parentElement;
    while (box !== null && box !== document.body) {
      if (/auto|scroll/.test(getComputedStyle(box).overflowY)) break;
      box = box.parentElement;
    }
    const scroller = box === null || box === document.body ? document.documentElement : box;
    return {
      scrolls: scroller.scrollHeight > scroller.clientHeight + 1,
      marked: part.hasAttribute('data-sk-reveal-whole'),
      revealScrolls: reveal.scrollHeight > reveal.clientHeight + 1,
      after: part.getAttribute('data-sk-reveal-whole') === 'after',
      placesTop: part.querySelector('.sk-result-places')?.getBoundingClientRect().top ?? 0,
      revealTop: reveal.getBoundingClientRect().top,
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
        // Never two "More below" of nested boxes: where the result scrolls, its reveal does not.
        if (seen.scrolls) expect(seen.revealScrolls).toBe(false);
        // Where nothing scrolls around it, a reveal keeps its own box.
        else expect(seen.marked).toBe(false);
        if (seen.after) expect(seen.placesTop).toBeLessThan(seen.revealTop);
      });
    }
  }
}
