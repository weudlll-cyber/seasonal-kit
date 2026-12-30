/**
 * @file   showcase/panel.spec.ts
 * @brief  The Panel block (K322) on a real browser: its body scrolls only where its slot is low, and needs no fit.
 *
 * Responsibility: on the `list` recording (40 rows, the viewer's the ninth, `leastRows` 3): on a plain page the body is as
 *                 high as its rows, shows every one, is no Tab stop and the page scrolls; in a fitted frame the body scrolls
 *                 inside the panel, is a Tab stop and a named region, the head and the foot stay in the panel's box and
 *                 the foot's buttons are in reach (44 px). The panel's own measures are no `--fit`: its box is the same on
 *                 a plain page at any root font. On `?screen=blocks` in light and dark axe finds nothing serious or critical
 *                 in the panels.
 * Depends on:     @playwright/test, @axe-core/playwright, ./csp, ./screens
 * Source:         new in the kit (K322).
 */
import { AxeBuilder } from '@axe-core/playwright';

import { expect, test } from './csp.js';
import { settled, THEMES } from './screens.js';

const LIST = '/?screen=bench&recording=panel-list';

test('on a plain page the body is as high as its rows and the page scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${LIST}&frame=plain`);
  await settled(page);
  const body = page.locator('.sk-panel-body');
  const read = await body.evaluate((el) => ({
    scrolls: el.scrollHeight > el.clientHeight + 1,
    stop: el.getAttribute('tabindex'),
    role: el.getAttribute('role'),
    rows: [...el.querySelectorAll('li')].filter((li) => li.getBoundingClientRect().height > 0)
      .length,
  }));
  expect(read).toEqual({ scrolls: false, stop: null, role: null, rows: 40 });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(630);
  expect(await page.locator('[data-sk-fit-scale]').count()).toBe(0);
});

test('in a fitted frame the body scrolls inside the panel, a named Tab stop, and the foot stays', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${LIST}&frame=fitted`);
  await settled(page);
  const body = page.locator('.sk-panel-body');
  const read = await body.evaluate((el) => ({
    scrolls: el.scrollHeight > el.clientHeight + 1,
    stop: el.getAttribute('tabindex'),
    role: el.getAttribute('role'),
    name: el.getAttribute('aria-label'),
  }));
  expect(read).toEqual({ scrolls: true, stop: '0', role: 'region', name: 'Standings' });
  const boxes = await page.evaluate(() => {
    const box = (s: string): DOMRect | undefined =>
      document.querySelector(s)?.getBoundingClientRect();
    return {
      panel: box('.sk-panel-block'),
      head: box('.sk-panel-head'),
      foot: box('.sk-panel-foot'),
      button: box('.sk-panel-foot .sk-btn'),
    };
  });
  const { panel, head, foot, button } = boxes;
  expect(head?.top ?? -1).toBeGreaterThanOrEqual((panel?.top ?? 0) - 1);
  expect(foot?.bottom ?? 9999).toBeLessThanOrEqual((panel?.bottom ?? 0) + 1);
  expect(button?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(await page.locator('.sk-panel-foot .sk-btn').isVisible()).toBe(true);
});

test('the viewer own row is held at the box edge while the list is scrolled away from it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${LIST}&frame=fitted`);
  await settled(page);
  const body = page.locator('.sk-panel-body');
  await body.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const own = page.locator('[data-sk-own]');
  await expect(own).toBeVisible();
  const inside = await page.evaluate(() => {
    const box = document.querySelector('.sk-panel-body')?.getBoundingClientRect();
    const row = document.querySelector('[data-sk-own]')?.getBoundingClientRect();
    return (
      (row?.top ?? -1) >= (box?.top ?? 0) - 1 && (row?.bottom ?? 9999) <= (box?.bottom ?? 0) + 1
    );
  });
  expect(inside).toBe(true);
});

for (const theme of THEMES) {
  test(`axe finds nothing serious in the panels in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 630 });
    await page.goto(`/?screen=blocks&theme=${theme}`);
    await expect(page.getByTestId('blocks-panel')).toBeVisible();
    await settled(page);
    const axe = await new AxeBuilder({ page })
      .include('[data-testid="blocks-panel"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    expect(
      axe.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
}
