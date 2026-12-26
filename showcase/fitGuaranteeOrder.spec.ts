/**
 * @file   showcase/fitGuaranteeOrder.spec.ts
 * @brief  The fit after any window change equals a fresh load's fit (v0.64.2, Mini Games' Mind result at 1024x600).
 *
 * Responsibility: on ./sweep's fitted test screen (a screen that does not fill its box and one that does),
 *                 the window is changed through a sequence of sizes (down, up, zigzag, the owner's windows)
 *                 and the screen's scale, its `data-sk-fit` mark and its floor mark are read at each size;
 *                 each is what the same screen has when it is loaded at that size directly (the scale to a
 *                 hundredth: where the size a screen takes is not smooth in the scale, the search from the last
 *                 scale and the one from 1 may end a step apart). Runs with
 *                 ./fitGuarantee.spec.ts: only where `SK_FIT_PROOF` is set (../playwright.config.ts).
 * Depends on:     @playwright/test, ./screens, ./csp
 * Source:         new in the kit (Seasonal Mini Games night of 2026-12-15, "Left to the kit").
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

type Size = readonly [number, number];

const SIZES: Record<string, Size> = {
  big: [1920, 950],
  mid: [1280, 720],
  low: [1024, 600],
  owner: [1280, 630],
  other: [1279, 663],
  small: [900, 560],
};

const ORDERS: ReadonlyArray<readonly string[]> = [
  ['big', 'mid', 'low'],
  ['low', 'mid', 'big'],
  ['big', 'low', 'mid', 'small', 'big'],
  ['owner', 'other', 'low', 'owner'],
  ['mid', 'small', 'big', 'low', 'other'],
];

const SCREENS = [
  { name: 'a screen that does not fill its box', query: '' },
  { name: 'a screen that fills its box', query: '&fill' },
] as const;

async function resizeTo(page: Page, [width, height]: Size): Promise<void> {
  await page.setViewportSize({ width, height });
  await settled(page);
  await settled(page);
}

// What the fit says of the screen now: its scale, its mark and whether it is at its floor.
const fitOf = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-testid="fitted"]');
    return {
      scale: root?.getAttribute('data-sk-fit-scale') ?? null,
      mark: root?.getAttribute('data-sk-fit') ?? null,
      floor: root?.hasAttribute('data-sk-fit-floor') ?? null,
    };
  });

async function fresh(page: Page, query: string, size: Size) {
  await page.setViewportSize({ width: size[0], height: size[1] });
  await page.goto(`/sweep/?screen=fitted${query}`);
  await page.getByTestId('fitted').waitFor();
  await settled(page);
  await settled(page);
  return fitOf(page);
}

for (const screen of SCREENS) {
  test.describe(screen.name, () => {
    for (const order of ORDERS) {
      test(`after ${order.join(' > ')} each size has a fresh load's fit`, async ({
        page,
        browser,
      }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(`/sweep/?screen=fitted${screen.query}`);
        await page.getByTestId('fitted').waitFor();
        const direct = await browser.newPage();
        for (const name of order) {
          const size = SIZES[name] as Size;
          await resizeTo(page, size);
          const now = await fitOf(page);
          const loaded = await fresh(direct, screen.query, size);
          // The size a screen takes is not quite smooth in the scale (layout rounds), so the search from the
          // last scale and the one from 1 may end a hundredth apart; the mark and the floor never differ.
          expect({ size: name, ...now, scale: 0 }).toEqual({ size: name, ...loaded, scale: 0 });
          expect(Math.abs(Number(now.scale) - Number(loaded.scale)), name).toBeLessThanOrEqual(
            0.0101,
          );
        }
        await direct.close();
      });
    }
  });
}
