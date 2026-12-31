/**
 * @file   showcase/fitCheckMark.spec.ts
 * @brief  A page whose text keeps changing is at rest for the testing tools; one whose size changes is not until fitted (K331).
 *
 * Responsibility: a text that changes every 250 ms (a clock, a bot that keeps guessing) asks the fit for a check each
 *                 time. A check is no fitting on its way, so the root never carries `data-sk-fit-pending` for it and
 *                 `settle` returns within a second (before K331 the mark was raised and cleared at every tick and
 *                 `settle` gave up after 5 s). Where a size does change (the window is resized while the text ticks)
 *                 the fitting is the mark's and `settle` returns only after it: the scale is the one a quiet page has.
 * Depends on: @playwright/test, ../src/testing/screens
 * Source:     new in the kit (K331; Mini Games, Guess The Number result at 1280 x 720 once a bot has guessed).
 */
import { settle } from '../src/testing/screens.js';

import { expect, test } from './csp.js';

import type { Page } from '@playwright/test';

// A hidden, absolutely placed counter in the fitted root: its text changes, no size of the screen does.
async function startTicking(page: Page): Promise<void> {
  await page.evaluate(() => {
    const root = document.querySelector('[data-sk-fit-scale]');
    if (root === null) throw new Error('no fitted root');
    const counter = document.createElement('span');
    counter.style.cssText = 'position:absolute;visibility:hidden;width:3ch;overflow:hidden';
    root.append(counter);
    let n = 0;
    setInterval(() => {
      n += 1;
      counter.textContent = String(n % 10);
    }, 250);
    const seen = { marks: 0 };
    (window as unknown as { seen: typeof seen }).seen = seen;
    new MutationObserver((list) => {
      for (const m of list)
        if (root.hasAttribute('data-sk-fit-pending') && m.oldValue === null) seen.marks += 1;
    }).observe(root, {
      attributes: true,
      attributeFilter: ['data-sk-fit-pending'],
      attributeOldValue: true,
    });
  });
}

const scaleOf = (page: Page): Promise<string | null> =>
  page.evaluate(
    () => document.querySelector('[data-sk-fit-scale]')?.getAttribute('data-sk-fit-scale') ?? null,
  );

test('text that changes every 250 ms with no new size is settled within a second and never marks the fit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?theme=light');
  await settle(page);
  await startTicking(page);
  // Adding the counter is itself a change of the page: marks are counted from after it has been fitted.
  await page.waitForTimeout(800);
  await settle(page);
  await page.evaluate(() => {
    (window as unknown as { seen: { marks: number } }).seen.marks = 0;
  });
  const began = Date.now();
  await settle(page);
  expect(Date.now() - began).toBeLessThan(1000);
  await page.waitForTimeout(1200);
  const marks = await page.evaluate(
    () => (window as unknown as { seen: { marks: number } }).seen.marks,
  );
  expect(marks).toBe(0);
});

test('one whose size changes is not settled until it is fitted', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?theme=light');
  await settle(page);
  await startTicking(page);
  await page.setViewportSize({ width: 1100, height: 560 });
  await settle(page);
  expect(await page.locator('[data-sk-fit-pending]').count()).toBe(0);
  const ticking = await scaleOf(page);
  // The scale a quiet page has at that size.
  await page.goto('/?theme=light');
  await settle(page);
  expect(ticking).toBe(await scaleOf(page));
});
