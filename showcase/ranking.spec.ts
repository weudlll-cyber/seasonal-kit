/**
 * @file   showcase/ranking.spec.ts
 * @brief  The Ranking block (K323) on a real browser: whole on a plain page, held and scrolled in a fitted frame.
 *
 * Responsibility: on the `list` recording (30 rows, the viewer's the ninth): in a fitted frame the list scrolls inside its box,
 *                 is a named Tab stop and holds the own row at the box edge when scrolled away; on a plain page with no scroll
 *                 box (`unscrolled`) every row is drawn and the own row is marked at its place; the table form keeps its head
 *                 above the rows while they scroll; equal places show the same number. On `?screen=blocks` in light and
 *                 dark axe finds nothing serious or critical in the rankings.
 * Depends on:     @playwright/test, @axe-core/playwright, ./csp, ./screens
 * Source:         new in the kit (K323).
 */
import { AxeBuilder } from '@axe-core/playwright';

import { expect, test } from './csp.js';
import { settled, THEMES } from './screens.js';

const BENCH = '/?screen=bench&recording=';

test('in a fitted frame the list scrolls in its box, a named Tab stop, and holds the own row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${BENCH}ranking-list&frame=fitted`);
  await settled(page);
  const box = page.locator('[data-sk-block="ranking"]');
  const read = await box.evaluate((el) => ({
    scrolls: el.scrollHeight > el.clientHeight + 1,
    stop: el.getAttribute('tabindex'),
    name: el.getAttribute('aria-label'),
  }));
  expect(read).toEqual({ scrolls: true, stop: '0', name: 'Standings' });
  await box.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const held = await page.evaluate(() => {
    const frame = document.querySelector('[data-sk-block="ranking"]')?.getBoundingClientRect();
    const row = document.querySelector('[data-sk-own]')?.getBoundingClientRect();
    return (
      (row?.top ?? -1) >= (frame?.top ?? 0) - 1 && (row?.bottom ?? 9999) <= (frame?.bottom ?? 0) + 1
    );
  });
  expect(held).toBe(true);
});

test('on a plain page without a scroll box every row is drawn and the own row is marked', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${BENCH}ranking-unscrolled&frame=plain`);
  await settled(page);
  const read = await page.evaluate(() => ({
    rows: [...document.querySelectorAll('[data-sk-row]')].filter(
      (r) => r.getBoundingClientRect().height > 0,
    ).length,
    own: document.querySelectorAll('[data-sk-own]').length,
    fit: document.querySelectorAll('[data-sk-fit-scale]').length,
    boxes: document.querySelectorAll('.sk-ranking.sk-scroll-box').length,
  }));
  expect(read).toEqual({ rows: 40, own: 1, fit: 0, boxes: 0 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(630);
});

test('the table keeps its head above the rows while they scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${BENCH}ranking-table&frame=fitted`);
  await settled(page);
  const box = page.locator('[data-sk-block="ranking"]');
  await box.evaluate((el) => {
    el.scrollTop = 200;
  });
  const gap = await page.evaluate(() => {
    const frame = document.querySelector('[data-sk-block="ranking"]')?.getBoundingClientRect();
    const head = document.querySelector('.sk-rank-table thead th')?.getBoundingClientRect();
    return Math.abs((head?.top ?? 9999) - (frame?.top ?? 0));
  });
  expect(gap).toBeLessThanOrEqual(2);
});

test('equal places show the same number', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${BENCH}ranking-ties&frame=plain`);
  await settled(page);
  const places = await page.locator('.sk-rank-place').allTextContents();
  expect(places.slice(0, 6)).toEqual(['1', '1', '3', '4', '4', '6']);
});

for (const theme of THEMES) {
  test(`axe finds nothing serious in the rankings in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 630 });
    await page.goto(`/?screen=blocks&theme=${theme}`);
    await expect(page.getByTestId('blocks-ranking')).toBeVisible();
    await settled(page);
    const axe = await new AxeBuilder({ page })
      .include('[data-testid="blocks-ranking"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(
      axe.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
}
