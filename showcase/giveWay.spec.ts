/**
 * @file   showcase/giveWay.spec.ts
 * @brief  A part marked `data-sk-gives-way` is dropped before the fit scales below 1, in a real browser (v0.66.11, K207).
 *
 * Responsibility: on ./sweep's fitted test screen, a marked part added to the fitted root stays where the screen fits
 *                 at scale 1 with it and is dropped, with the scale the screen has without it, where it does not.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (owner decision of 2026-12-22).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto('/sweep/?screen=fitted');
  await page.getByTestId('fitted').waitFor();
  await settled(page);
  await settled(page);
}

// The fit's scale and whether the marked part was dropped, after a refit.
async function read(page: Page): Promise<{ scale: number; dropped: boolean; shown: boolean }> {
  await page.evaluate(() => {
    document.dispatchEvent(new Event('sk-refit'));
  });
  await settled(page);
  await settled(page);
  return page.evaluate(() => {
    const part = document.getElementById('gives-way') as HTMLElement;
    return {
      scale: Number.parseFloat(
        document.querySelector('[data-testid="fitted"]')?.getAttribute('data-sk-fit-scale') ?? '0',
      ),
      dropped: part.hasAttribute('data-sk-gave-way'),
      shown: getComputedStyle(part).display !== 'none',
    };
  });
}

// A marked part of the given height at the end of the fitted root's content.
function addPart(page: Page, height: number): Promise<void> {
  return page.evaluate((px) => {
    const part = document.createElement('div');
    part.id = 'gives-way';
    part.setAttribute('data-sk-gives-way', '');
    part.style.height = `${String(px)}px`;
    part.textContent = 'A board that gives way';
    document.querySelector('[data-testid="fitted"]')?.append(part);
  }, height);
}

test('a marked part stays where the screen fits at 1 with it', async ({ page }) => {
  await open(page, 1920, 1200);
  await addPart(page, 40);
  const seen = await read(page);
  expect(seen.dropped).toBe(false);
  expect(seen.shown).toBe(true);
  expect(seen.scale).toBeGreaterThanOrEqual(1);
});

test('a marked part is dropped where the screen does not fit at 1 with it, and the scale is the one without it', async ({
  page,
}) => {
  await open(page, 1280, 630);
  const without = await page.evaluate(() =>
    Number.parseFloat(
      document.querySelector('[data-testid="fitted"]')?.getAttribute('data-sk-fit-scale') ?? '0',
    ),
  );
  await addPart(page, 500);
  const seen = await read(page);
  expect(seen.dropped).toBe(true);
  expect(seen.shown).toBe(false);
  expect(seen.scale).toBe(without);
});
