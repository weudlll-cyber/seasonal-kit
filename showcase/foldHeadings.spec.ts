/**
 * @file   showcase/foldHeadings.spec.ts
 * @brief  The fold of the docked screen never cuts a part's heading, in a real browser (v0.65.0).
 *
 * Responsibility: on the docked screen at 1279x663, a part added under the fold with its heading across it: the
 *                 strip reaches up to the part, the box keeps its size, and a scroll shows the part.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

// Cases 2026-12-17: the fold stood in the heading of "All cases".
test('a part whose heading the fold would cut waits below it', async ({ page }) => {
  await page.setViewportSize({ width: 1279, height: 663 });
  await page.goto('/?theme=light&screen=shared');
  await settled(page);
  const main = page.locator('.sk-docked-main');
  await main.evaluate((box) => {
    box.replaceChildren();
    const above = document.createElement('div');
    above.style.flex = 'none';
    above.style.height = '2000px';
    box.append(above);
    const fold = box.getBoundingClientRect().height;
    above.style.height = `${String(fold - 40)}px`;
    const part = document.createElement('section');
    part.id = 'part';
    part.style.flex = 'none';
    const heading = document.createElement('h2');
    heading.textContent = 'All cases';
    const list = document.createElement('ul');
    for (let i = 0; i < 12; i += 1) {
      const row = document.createElement('li');
      row.textContent = `case ${String(i)}`;
      list.append(row);
    }
    part.append(heading, list);
    box.append(part);
  });
  await page.waitForTimeout(400);
  const seen = () =>
    main.evaluate((box) => {
      const part = document.getElementById('part')?.getBoundingClientRect();
      const style = getComputedStyle(box);
      const outer = box.getBoundingClientRect();
      const foot = outer.bottom - parseFloat(style.borderBottomWidth);
      return { under: (part?.top ?? 0) - foot, height: outer.height };
    });
  const first = await seen();
  expect(first.under).toBeGreaterThanOrEqual(-1);
  await main.evaluate((box) => {
    box.scrollTop = box.scrollHeight;
  });
  await page.waitForTimeout(400);
  const last = await seen();
  expect(last.under).toBeLessThan(0);
  expect(last.height).toBe(first.height);
});
