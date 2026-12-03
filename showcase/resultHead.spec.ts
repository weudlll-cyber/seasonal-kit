/**
 * @file   showcase/resultHead.spec.ts
 * @brief  The result's headline is never cut, and its proof sits beside it only where there is room
 *         (v0.49.1, Seasonal Cases SC-N18).
 *
 * Responsibility: on ./LargeText's `winners` screen ("The winners" with a proof): at 1024x600 and
 *                 320x568 with a 32 px root font the headline shows whole (its text is not clipped
 *                 by the clamp) and the proof is whole, under it, inside the window; at 1280x720
 *                 and 1920x950 with 16 px the proof is beside the headline, as before; axe finds
 *                 nothing in the head at all four (the page's reveal column, which collapses to
 *                 0 px at 1024 px and 32 px, is not this piece's: docs/NIGHT-2026-12-03.md). Without the container rule at the end of css/frames.css the
 *                 first fails: the headline gets 77 px and is cut.
 * Depends on:     @playwright/test, @axe-core/playwright, ./LargeText.tsx
 * Source:         new in the kit.
 */
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { settled } from './screens.js';

async function open(page: Page, [width, height]: readonly [number, number], font: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/?theme=light&screen=winners');
  await page.addStyleTag({ content: `html { font-size: ${String(font)}px; }` });
  await settled(page);
}

// Where the headline and the proof are, and whether the headline's text is cut by its box.
const shape = (page: Page) =>
  page.evaluate(() => {
    const head = document.querySelector('.sk-result-head > h1');
    const proof = document.querySelector('[data-testid="proof"]');
    if (head === null || proof === null) throw new Error('the screen has no headline or proof');
    const h = head.getBoundingClientRect();
    const p = proof.getBoundingClientRect();
    return {
      cut: head.scrollHeight > head.clientHeight + 1 || head.scrollWidth > head.clientWidth + 1,
      lines: Math.round(h.height / Number.parseFloat(getComputedStyle(head).lineHeight)),
      under: p.top >= h.bottom - 1 && p.left < h.right,
      beside: p.left >= h.right - 1,
      proofInside: p.left >= 0 && p.right <= window.innerWidth + 1 && p.height > 0,
      proofWhole: proof.scrollWidth <= proof.clientWidth + 1,
    };
  });

for (const [size, font] of [
  [[1024, 600], 32],
  [[320, 568], 32],
] as const) {
  test(`a short headline is whole, the proof whole under it: ${String(size[0])}x${String(size[1])} at ${String(font)} px`, async ({
    page,
  }) => {
    await open(page, size, font);
    const seen = await shape(page);
    expect(seen).toMatchObject({ cut: false, under: true, proofInside: true, proofWhole: true });
    // "The winners" is not ellipsed: one line or two, never more than the clamp's two.
    expect(seen.lines).toBeLessThanOrEqual(2);
    expect(await page.locator('.sk-result-head > h1').innerText()).toBe('The winners');
    const found = await new AxeBuilder({ page }).include('.sk-result-head').analyze();
    expect(found.violations).toEqual([]);
  });
}

for (const size of [
  [1280, 720],
  [1920, 950],
] as const) {
  test(`the proof stays beside the headline at 16 px: ${String(size[0])}x${String(size[1])}`, async ({
    page,
  }) => {
    await open(page, size, 16);
    const seen = await shape(page);
    expect(seen).toMatchObject({ cut: false, beside: true, proofInside: true });
    const found = await new AxeBuilder({ page }).include('.sk-result-head').analyze();
    expect(found.violations).toEqual([]);
  });
}
