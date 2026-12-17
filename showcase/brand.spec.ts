/**
 * @file   showcase/brand.spec.ts
 * @brief  The header's brand on a very narrow window (K131).
 *
 * Responsibility: at 320x568 the longest game names stand in at most two lines, one size step
 *                 smaller, beside the emblem, in a header no higher than at 360x640 plus one such
 *                 line; the brand stays a 44 px target and nothing is cut; at 360 px the name keeps
 *                 its size; at 32 px root font it is still whole.
 * Depends on:     @playwright/test, ../src/testing, ./screens, ./sweep/main.tsx
 * Source:         new in the kit (v0.44.0, Bingo Royale's finding on v0.42.1).
 */
import type { Page } from '@playwright/test';

import { probe } from '../src/testing/index.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

// The header as it is at this window size and root font.
async function brandAt(page: Page, name: string, size: [number, number], font = 16) {
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.goto(`/sweep/?screen=header&name=${encodeURIComponent(name)}`);
  await page.locator('.sk-header-brand').waitFor();
  await page.addStyleTag({ content: `html { font-size: ${String(font)}px }` });
  await settled(page);
  return page.locator('.sk-header').evaluate((header) => {
    const brand = header.querySelector('.sk-header-brand') as HTMLElement;
    const label = brand.lastElementChild as HTMLElement;
    // The name is the label's own first text; the wordmark under it is hidden on a phone.
    const range = document.createRange();
    range.selectNodeContents(label.firstChild as Node);
    const rects = [...range.getClientRects()];
    return {
      header: header.getBoundingClientRect().height,
      high: brand.getBoundingClientRect().height,
      lines: new Set(rects.map((r) => Math.round(r.top))).size,
      size: Number.parseFloat(getComputedStyle(brand).fontSize),
      emblem: brand.querySelector('img')?.getBoundingClientRect().width ?? 0,
      whole: rects.every((r) => r.left >= 0 && r.right <= document.documentElement.clientWidth),
    };
  });
}

for (const name of ['Seasonal Bingo Royale', 'Seasonal Mini Games']) {
  test(`${name} takes at most two lines at 320 px`, async ({ page }) => {
    const wider = await brandAt(page, name, [360, 640]);
    const narrow = await brandAt(page, name, [320, 568]);
    expect(wider.size).toBe(16);
    expect(narrow.size).toBe(14);
    expect(narrow.lines).toBeLessThanOrEqual(2);
    // One line of the smaller size, with a pixel of rounding.
    expect(narrow.header).toBeLessThanOrEqual(wider.header + 14 * 1.5 + 1);
    expect(narrow.high).toBeGreaterThanOrEqual(44);
    expect(narrow.emblem).toBe(42);
    expect(narrow.whole).toBe(true);
    expect((await probe(page)).cut).toEqual([]);
  });

  test(`${name} is whole at 320 px and 32 px text`, async ({ page }) => {
    const large = await brandAt(page, name, [320, 568], 32);
    expect(large.size).toBe(28);
    expect(large.high).toBeGreaterThanOrEqual(44);
    expect(large.whole).toBe(true);
    const found = await probe(page);
    expect(found.cut).toEqual([]);
    expect(found.hScroll).toBe(false);
  });
}
