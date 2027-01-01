/**
 * @file   showcase/ownReach.spec.ts
 * @brief  The probe judges a held own row against what a pointer can reach of the row it covers, not against the part under its plate (K318).
 *
 * Responsibility: on `?screen=reach` (./ReachScreen.tsx), three kit scroll boxes with a dense list of 24 px links at 24 px text, the
 *                 viewer's own row held at the foot with 3 px to it, the rows 6 px apart. Where the row before it is cut by the box
 *                 and lies wholly under the plate, `probe` finds no `smallTargets` for the own link or for it (Bingo's report on
 *                 v0.68.0: 44 findings, all on the own link, for a row a tap never reaches). A row that ends 3 px above the own
 *                 link lies in the band since K365: it is drawn out (`data-sk-own-cut`) and no neighbour. Where the own row holds
 *                 two links 2 px apart, it still finds both: no allowance, no lower size. The boxes are the kit's own, the plate and the mark `data-sk-own-held` the kit's.
 * Depends on:     @playwright/test, ../src/testing
 * Source:         new in the kit (K318).
 */
import type { Page } from '@playwright/test';

import { probe } from '../src/testing/index.js';
import { expect, test } from './csp.js';

// The kit marks the own row held at the foot, and the held numbers follow the scroll by the frames after it.
async function open(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1279, height: 663 });
  await page.goto('/?screen=reach&theme=light');
  await page.evaluate(async () => {
    for (let i = 0; i < 3; i += 1)
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

// What the probe names about the small targets of one box, and where its own row stands.
async function found(page: Page, box: string): Promise<readonly string[]> {
  return (await probe(page)).smallTargets.filter((f) => f.startsWith(`[${box}]`));
}

test('the own row is held at the foot of each box, 3 px inside it, on its plate', async ({
  page,
}) => {
  await open(page);
  for (const name of ['reach-covered', 'reach-near', 'reach-beside']) {
    const held = await page.evaluate((id) => {
      const box = document.getElementById(id) as HTMLElement;
      const row = box.querySelector('[data-sk-own]') as HTMLElement;
      return {
        mark: row.getAttribute('data-sk-own-held'),
        gap: box.getBoundingClientRect().bottom - row.getBoundingClientRect().bottom,
      };
    }, name);
    expect(held.mark, name).toBe('foot');
    expect(held.gap, name).toBeCloseTo(3, 0);
  }
});

test('a row cut by the box and wholly under the plate is no neighbour of the own link', async ({
  page,
}) => {
  await open(page);
  expect(await found(page, 'reach-covered')).toEqual([]);
});

test('a row that ends 3 px above the own link lies in the band, is drawn out and is no neighbour (K365)', async ({
  page,
}) => {
  await open(page);
  // The row before the own row is not seen and a pointer goes through it (`data-sk-own-cut`): the own link has no neighbour.
  expect(await page.locator('#reach-near [data-sk-own-cut]').count()).toBeGreaterThan(0);
  expect(await found(page, 'reach-near')).toEqual([]);
});

test('two links of the own row 2 px apart are still too close', async ({ page }) => {
  await open(page);
  expect(await found(page, 'reach-beside')).toHaveLength(2);
});
