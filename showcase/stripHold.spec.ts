/**
 * @file   showcase/stripHold.spec.ts
 * @brief  A box never changes its height because of the "More below" strip, in a real browser (v0.66.11, K207).
 *
 * Responsibility: on ./ScrollScreen's short box released to its content's height, a row moved past its edge by a
 *                 transform (Bingo's standings: a row that slides up) leaves the box without the strip and as high as
 *                 it was; a box whose room is short for its content (the long one) keeps its height with the sign
 *                 and without it.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (owner decision of 2026-12-22; Bingo at 390 x 844: 1123 against 1101 px).
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test('a row moved past a content-high box by a transform brings no strip and no height', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?theme=light&screen=scroll-box');
  await settled(page);
  const box = page.locator('#short');
  await box.evaluate((el) => {
    el.style.height = 'auto';
  });
  await page.waitForTimeout(300);
  const before = await box.evaluate((el) => el.getBoundingClientRect().height);
  await box.evaluate((el) => {
    // The last row slides 30 px down: the box's scroll height grows, its layout does not.
    const rows = [...el.querySelectorAll<HTMLElement>('li, p, div')];
    const last = rows[rows.length - 1] as HTMLElement;
    last.style.transform = 'translateY(30px)';
    el.append(document.createElement('span'));
  });
  await page.waitForTimeout(400);
  await expect(box).toHaveAttribute('data-sk-scrolls', 'false');
  const after = await box.evaluate((el) => el.getBoundingClientRect().height);
  expect(after).toBe(before);
});

test("the same holds in a column flex parent (Bingo's standings panel), where its width is not released", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?theme=light&screen=scroll-box');
  await settled(page);
  const box = page.locator('#short');
  await box.evaluate((el) => {
    const wrap = document.createElement('section');
    wrap.style.cssText = 'display:flex;flex-direction:column';
    el.replaceWith(wrap);
    wrap.append(el);
    el.style.height = 'auto';
  });
  await page.waitForTimeout(300);
  const before = await box.evaluate((el) => el.getBoundingClientRect().height);
  await box.evaluate((el) => {
    const rows = [...el.querySelectorAll<HTMLElement>('li, p, div')];
    (rows[rows.length - 1] as HTMLElement).style.transform = 'translateY(30px)';
    el.append(document.createElement('span'));
  });
  await page.waitForTimeout(400);
  await expect(box).toHaveAttribute('data-sk-scrolls', 'false');
  expect(await box.evaluate((el) => el.getBoundingClientRect().height)).toBe(before);
});

test('a box whose room is short for its content keeps its height with the sign and without it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?theme=light&screen=scroll-box');
  await settled(page);
  const box = page.locator('#long');
  await expect(box).toHaveAttribute('data-sk-scrolls', 'true');
  const heights = await box.evaluate((el) => {
    const outer = (): number => el.getBoundingClientRect().height;
    const shown = outer();
    el.setAttribute('data-sk-more', 'false');
    const hidden = outer();
    el.setAttribute('data-sk-more', 'true');
    return [shown, hidden];
  });
  expect(heights[1]).toBe(heights[0]);
});
