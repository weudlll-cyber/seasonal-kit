/**
 * @file   showcase/blockRanking.spec.ts
 * @brief  The ranking block (K274) in the browser: what jsdom cannot see.
 *
 * Responsibility: on `?screen=blocks` at 1280x630 (and 390x844 for the two columns), light and dark: the viewer's
 *                 own row of a long list is held at the box's foot at the top of the list, at its top edge at the end
 *                 and stands among its neighbours in between, and the kit's foot shadow lies on the list; there is one
 *                 own row in every case and no pinned copy anywhere; in the table form the head is held at the top
 *                 and the own row, held at the top, stands below it; two columns fill down first where the box is
 *                 wide and are one column where it is narrow; a long name is cut with an ellipsis and nothing
 *                 clips the root; a ranking inside a panel has no scroll box of its own, the panel's body is the one
 *                 that scrolls and holds the own row; the three medals and the own row's ground follow the tokens in
 *                 both themes; the scrolling root is a named Tab stop.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (K274).
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled, THEMES } from './screens.js';

async function open(page: Page, theme: string, width = 1280, height = 630): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto(`/?screen=blocks&theme=${theme}`);
  await settled(page);
}

const top = (el: Locator): Promise<number> => el.evaluate((e) => e.getBoundingClientRect().top);
const bottom = (el: Locator): Promise<number> =>
  el.evaluate((e) => e.getBoundingClientRect().bottom);
const left = (el: Locator): Promise<number> => el.evaluate((e) => e.getBoundingClientRect().left);
const scrollTo = (box: Locator, to: 'top' | 'end'): Promise<void> =>
  box.evaluate((el, where) => {
    el.scrollTop = where === 'top' ? 0 : el.scrollHeight;
  }, to);

for (const theme of THEMES) {
  test.describe(`in ${theme}`, () => {
    test('the own row of 160 is held at the foot, then at the top edge, and stands in between', async ({
      page,
    }) => {
      await open(page, theme);
      const box = page.getByTestId('case-ranking-long').locator('[data-sk-block="ranking"]');
      const own = box.locator('[data-sk-own]');
      await scrollTo(box, 'top');
      // Held at the box's foot: inside it, one gap from the edge.
      expect(await bottom(own)).toBeLessThanOrEqual((await bottom(box)) + 0.5);
      expect((await bottom(box)) - (await bottom(own))).toBeLessThan(8);
      await scrollTo(box, 'end');
      expect(await top(own)).toBeGreaterThanOrEqual((await top(box)) - 0.5);
      expect((await top(own)) - (await top(box))).toBeLessThan(8);
      const apart = await own.evaluate((el) => {
        const above = el.previousElementSibling;
        above?.scrollIntoView({ block: 'center' });
        return Math.abs(
          el.getBoundingClientRect().top - (above?.getBoundingClientRect().bottom ?? 0),
        );
      });
      expect(apart).toBeLessThan(8);
    });

    test('the foot shadow lies on the list, and one own row is in every case, no copy', async ({
      page,
    }) => {
      await open(page, theme);
      const box = page.getByTestId('case-ranking-long').locator('[data-sk-block="ranking"]');
      expect(
        await box.evaluate((el) => {
          const after = getComputedStyle(el, '::after');
          return [after.content, after.height];
        }),
      ).toEqual(['""', '22px']);
      for (const id of ['long', 'table', 'ties', 'columns', 'panel']) {
        const own = page.getByTestId(`case-ranking-${id}`).locator('[data-sk-own]');
        await expect(own, id).toHaveCount(1);
      }
      expect(await page.locator('[data-sk-own-pin]').count()).toBe(0);
    });

    test('the table holds its head at the top and the own row below it', async ({ page }) => {
      await open(page, theme);
      const box = page.getByTestId('case-ranking-table').locator('[data-sk-block="ranking"]');
      const head = box.locator('thead th').first();
      const own = box.locator('tr[data-sk-own]');
      await scrollTo(box, 'end');
      expect(await top(head)).toBeLessThanOrEqual((await top(box)) + 0.5);
      expect(await top(own)).toBeGreaterThanOrEqual((await bottom(head)) - 0.5);
      await scrollTo(box, 'top');
      expect(await bottom(own)).toBeLessThanOrEqual((await bottom(box)) + 0.5);
    });
  });

  test.describe(`its parts in ${theme}`, () => {
    test('the ranking in a panel has no scroll box of its own, the panel’s body holds the own row', async ({
      page,
    }) => {
      await open(page, theme);
      const panel = page.getByTestId('case-ranking-panel');
      await expect(panel.locator('.sk-scroll-box')).toHaveCount(1);
      const body = panel.locator('.sk-panel-body');
      await expect(body).toHaveClass(/sk-scroll-box/);
      await expect(panel.locator('[data-sk-block="ranking"]')).not.toHaveClass(/sk-scroll-box/);
      const own = panel.locator('[data-sk-own]');
      await scrollTo(body, 'top');
      expect(await bottom(own)).toBeLessThanOrEqual((await bottom(body)) + 0.5);
      await scrollTo(body, 'end');
      expect(await top(own)).toBeGreaterThanOrEqual((await top(body)) - 0.5);
    });
  });

  test.describe(`its marks and names in ${theme}`, () => {
    test('the scrolling root is a named Tab stop', async ({ page }) => {
      await open(page, theme);
      const named = page.getByRole('region', { name: '160 rows' });
      await expect(named).toHaveAttribute('tabindex', '0');
      const ten = page.getByTestId('case-ranking-ten').locator('[data-sk-block="ranking"]');
      expect(await ten.evaluate((el) => el.hasAttribute('tabindex'))).toBe(false);
    });

    test('a long name is cut with an ellipsis and the root is not clipped', async ({ page }) => {
      await open(page, theme);
      const root = page.getByTestId('case-ranking-narrow').locator('[data-sk-block="ranking"]');
      const name = root.locator('.sk-rank-body').first();
      expect(await name.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
      expect(await name.evaluate((el) => getComputedStyle(el).textOverflow)).toBe('ellipsis');
      expect(await root.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    });

    test('the medals and the own row take their colours from the tokens', async ({ page }) => {
      await open(page, theme);
      const marks = page.getByTestId('case-ranking-marks');
      const metals = await marks
        .locator('[data-sk-medal]')
        .evaluateAll((rows) =>
          rows.map(
            (row) =>
              getComputedStyle(row.querySelector('.sk-rank-place') as Element, '::before')
                .backgroundImage,
          ),
        );
      expect(new Set(metals).size).toBe(3);
      const tokens = await page.evaluate(() => {
        const read = (name: string): string => {
          const probe = document.createElement('span');
          probe.style.color = `var(${name})`;
          document.body.append(probe);
          const colour = getComputedStyle(probe).color;
          probe.remove();
          return colour;
        };
        return ['--sk-medal-1', '--sk-medal-2', '--sk-medal-3'].map(read);
      });
      expect(new Set(tokens).size).toBe(3);
      const ground = await page
        .getByTestId('case-ranking-ties')
        .locator('[data-sk-own]')
        .evaluate((row) => [
          getComputedStyle(row).getPropertyValue('--sk-own-ground'),
          getComputedStyle(document.documentElement).getPropertyValue('--sk-rank-own'),
        ]);
      expect(ground[0]).not.toBe('');
      expect(ground[0]).toBe(ground[1]);
    });
  });
}

test('two columns fill down first where the box is wide, and are one column where it is narrow', async ({
  page,
}) => {
  await open(page, 'light');
  const rows = page.getByTestId('case-ranking-columns').locator('[data-sk-row]');
  // Ten rows, five down each column: the sixth row is at the first row's height in the second column.
  expect(await left(rows.nth(4))).toBe(await left(rows.nth(0)));
  expect(await left(rows.nth(5))).toBeGreaterThan(await left(rows.nth(0)));
  expect(await top(rows.nth(5))).toBe(await top(rows.nth(0)));
  expect(await top(rows.nth(1))).toBeGreaterThan(await top(rows.nth(0)));
  await open(page, 'light', 390, 844);
  const narrow = page.getByTestId('case-ranking-columns').locator('[data-sk-row]');
  expect(await left(narrow.nth(5))).toBe(await left(narrow.nth(0)));
  expect(await top(narrow.nth(5))).toBeGreaterThan(await top(narrow.nth(4)));
});
