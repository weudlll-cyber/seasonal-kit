/**
 * @file   showcase/wholeRowsRoom.spec.ts
 * @brief  The room a cut would leave, in a real browser (v0.64.4, reworked in v0.65.0).
 *
 * Responsibility: on ./WholeRowsScreen's columns, no room stands blank: a row that misses by a little gets it
 *                 from the gaps around the list (&column=gaps), else no row is stretched (&column=1, v0.66.11);
 *                 the box ends under its last whole row and its sign, and what follows stands there.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */

import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function look(page: Page, column: string) {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`/?theme=light&screen=whole-rows&column=${column}`);
  await settled(page);
  await expect(page.locator('#above')).toHaveAttribute('data-sk-scrolls', 'true');
  await page.waitForTimeout(400);
  return page.locator('#above').evaluate((box) => {
    const rows = [...box.querySelectorAll('li')].map((r) => r.getBoundingClientRect());
    const foot =
      box.getBoundingClientRect().bottom - parseFloat(getComputedStyle(box).borderBottomWidth);
    const whole = rows.filter((r) => r.bottom <= foot + 1);
    const after = document.getElementById('after')?.getBoundingClientRect();
    return {
      lines: new Set(whole.map((r) => Math.round(r.top))).size,
      cutRows: rows.filter((r) => r.top < foot - 1 && r.bottom > foot + 1).length,
      underRow: foot - Math.max(...whole.map((r) => r.bottom)),
      underBox: (after?.top ?? 0) - box.getBoundingClientRect().bottom,
      underAfter: window.innerHeight - (after?.bottom ?? 0),
    };
  });
}

// Cases 2026-12-17: the second row of cards missed by 10 px and 100 px stood empty at the column's end.
test('the gaps around the list give a row the room it misses', async ({ page }) => {
  const seen = await look(page, 'gaps');
  expect([seen.lines, seen.cutRows]).toEqual([2, 0]);
  expect(Math.abs(seen.underRow)).toBeLessThanOrEqual(3);
  // What the halved gaps do not use up is cut, a px or two.
  expect(Math.abs(seen.underAfter)).toBeLessThanOrEqual(3);
});

// Bingo 2026-12-22 (v0.66.11): rows of 24 px stood 67 px high with the room spread over them. A row keeps its own
// height; the room stays below the rows or goes to what follows.
test('where no row fits, no row is stretched', async ({ page }) => {
  const seen = await look(page, '1');
  expect([seen.lines, seen.cutRows]).toEqual([3, 0]);
  const stretched = await page
    .locator('#above li')
    .evaluateAll((rows) => rows.filter((r) => (r as HTMLElement).style.minHeight !== '').length);
  expect(stretched).toBe(0);
});
