/**
 * @file   showcase/ownRoom.spec.ts
 * @brief  The placings' least height keeps room for the viewer's own row (K261, owner decision of 2026-12-26).
 *
 * Responsibility: on `?screen=boxed-list` the placings box's floor (`--sk-places-min` on the first part) is three rows
 *                 of the others where there is no own row, and a row more (the own row's height and the rows' gap) where
 *                 the viewer's own row is held at the edge, whether it stands after the first rows (`own=5`) or among
 *                 them (`own=2`).
 * Depends on:     @playwright/test, ./screens, ./BoxedResults.tsx
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

interface Floor {
  readonly min: number;
  // A row's height and the rows' pitch (height and gap), as laid out.
  readonly pitch: number;
  // Where the third of the others ends, from the placings box's top.
  readonly third: number;
}

async function floorOf(page: Page, query: string): Promise<Floor> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(`/?theme=light&screen=boxed-list${query}`);
  await settled(page);
  // The page gives the raw figures; the floor and the rows' places are put together here.
  const read = await page.evaluate(() => {
    const first = document.querySelector<HTMLElement>('.sk-result-first');
    const box = document.querySelector<HTMLElement>('.sk-result-places');
    const rows = box === null ? [] : [...box.querySelectorAll('li:not([data-sk-own])')];
    return {
      min: first?.style.getPropertyValue('--sk-places-min') ?? '',
      top: box?.getBoundingClientRect().top ?? 0,
      rows: rows.map((row) => {
        const { top, bottom } = row.getBoundingClientRect();
        return { top, bottom };
      }),
    };
  });
  const [one, two, three] = read.rows;
  return {
    min: Number.parseFloat(read.min),
    pitch: (two?.top ?? 0) - (one?.top ?? 0),
    third: (three?.bottom ?? 0) - read.top,
  };
}

test('the placings floor is three rows without an own row', async ({ page }) => {
  const none = await floorOf(page, '');
  expect(none.min).toBe(Math.ceil(none.third));
});

for (const own of [5, 2]) {
  test(`the placings floor is a row more with the own row at rank ${String(own)}`, async ({
    page,
  }) => {
    const none = await floorOf(page, '');
    const held = await floorOf(page, `&own=${String(own)}`);
    // One row more: the own row's height and the gap the rows keep, which is the rows' pitch.
    expect(Math.abs(held.min - none.min - none.pitch)).toBeLessThanOrEqual(1);
  });
}
