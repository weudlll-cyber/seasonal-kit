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

// Cases 2026-12-17: the fold stood in the heading of "All cases" (15 px of it above the fold): the band is
// smaller than the part's first stretch, so the part waits below the fold (v0.66.10 keeps it).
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
    above.style.height = `${String(fold - 15)}px`;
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

// Mini Games 2026-12-17: moving above "Players" left a blank band; the heading was whole. Since v0.66.10 (owner
// decision of 2026-12-22) the heading stays where the band under it is as high as its first row or higher.
test('a whole heading stays and its row stands partly under the strip where the band is as high as the row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?theme=light&screen=shared');
  await settled(page);
  const main = page.locator('.sk-docked-main');
  await main.evaluate((box) => {
    const above = document.createElement('div');
    above.style.flex = 'none';
    const part = document.createElement('section');
    part.id = 'part';
    part.style.flex = 'none';
    const heading = document.createElement('h2');
    heading.textContent = 'Players';
    const list = document.createElement('ul');
    const row = document.createElement('li');
    row.style.height = '90px';
    list.append(row);
    part.append(heading, list);
    box.replaceChildren(above, part);
    above.style.height = `${String(box.clientHeight)}px`;
  });
  await page.waitForTimeout(400);
  // The part's top 100 px above the fold (the strip is there now): a band of 100 px under a heading of about
  // 28 px and a row of 90 px, below the sixth of the view that v0.66.9 still moved the part for.
  await main.evaluate((box) => {
    const foot = (): number =>
      box.getBoundingClientRect().bottom - parseFloat(getComputedStyle(box).borderBottomWidth);
    const part = document.getElementById('part') as HTMLElement;
    const above = box.firstElementChild as HTMLElement;
    const gap = foot() - 100 - part.getBoundingClientRect().top;
    above.style.height = `${String(above.getBoundingClientRect().height + gap)}px`;
  });
  await page.waitForTimeout(400);
  const under = await main.evaluate((box) => {
    const foot =
      box.getBoundingClientRect().bottom - parseFloat(getComputedStyle(box).borderBottomWidth);
    return (document.getElementById('part')?.getBoundingClientRect().top ?? 0) - foot;
  });
  expect(under).toBeCloseTo(-100, 0);
});

// Cases 2026-12-18 (v0.66.4): a panel with a border and 16 px of padding whose content ends at the fold stood
// with its foot under the strip: the half of the padding above it was too little. Its whole foot shows now.
test('a panel whose content ends at the fold shows its whole foot', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto('/?theme=light&screen=shared');
  await settled(page);
  const main = page.locator('.sk-docked-main');
  await main.evaluate((box) => {
    const page = document.createElement('div');
    page.style.cssText = 'flex: none; padding: 16px 16px 0';
    const panel = document.createElement('div');
    panel.id = 'panel';
    panel.style.cssText =
      'padding: 16px; border: 1px solid #888; border-radius: 12px; background: #fff';
    const inner = document.createElement('div');
    inner.id = 'inner';
    panel.append(inner);
    page.append(panel);
    const below = document.createElement('div');
    below.style.cssText = 'flex: none; height: 900px';
    box.replaceChildren(page, below);
  });
  // The "More below" strip comes once the box scrolls: the fold is where it leaves it.
  await page.waitForTimeout(500);
  await main.evaluate((box) => {
    const inner = document.getElementById('inner') as HTMLElement;
    // The content ends exactly at the fold: the foot (border and padding) is under it.
    const foot =
      box.getBoundingClientRect().bottom - parseFloat(getComputedStyle(box).borderBottomWidth);
    inner.style.height = `${String(Math.floor(foot - inner.getBoundingClientRect().top))}px`;
  });
  await page.waitForTimeout(500);
  const under = await main.evaluate((box) => {
    const foot =
      box.getBoundingClientRect().bottom - parseFloat(getComputedStyle(box).borderBottomWidth);
    return (document.getElementById('panel')?.getBoundingClientRect().bottom ?? 0) - foot;
  });
  expect(under).toBeLessThanOrEqual(0.5);
});
