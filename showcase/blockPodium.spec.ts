/**
 * @file   showcase/blockPodium.spec.ts
 * @brief  The podium block (K274) in the browser: what jsdom cannot see.
 *
 * Responsibility: on `?screen=blocks` at 1280x630, light and dark: the first stands in the middle on the highest step
 *                 and the steps are 2.5, 1.75 and 1.25 rem high (the tokens' defaults, Mini Games' podium); one placed is
 *                 one step; a tie shares the first step's height; the viewer's name plate is outlined; a long name is cut
 *                 with an ellipsis on one line and breaks no column; the rows form (forced, and the root's own width
 *                 under 18 rem) stands the placed in a column, the place first; the winners are one scroll box that is a
 *                 named Tab stop with no button; the figure's jump runs once and is off under reduced motion; prizes
 *                 list as many rows as they are given; the steps stand inside a `ResultFrame`, dense and frameless,
 *                 without a sideways scroll.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (K274).
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled, THEMES } from './screens.js';

async function open(page: Page, theme: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`/?screen=blocks&theme=${theme}`);
  await settled(page);
}

const box = (el: Locator): Promise<{ x: number; y: number; width: number; height: number }> =>
  el.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });

for (const theme of THEMES) {
  test.describe(`in ${theme}`, () => {
    test('the first stands in the middle on the highest step, the steps are the tokens’ heights', async ({
      page,
    }) => {
      await open(page, theme);
      const podium = page.getByTestId('case-podium-counts').locator('.sk-podium').nth(2);
      const [first, second, third] = [1, 2, 3].map((n) =>
        podium.locator(`.sk-podium-step[data-sk-step="${String(n)}"]`),
      ) as [Locator, Locator, Locator];
      const at = await Promise.all([first, second, third].map(box));
      const [a, b, c] = at as [(typeof at)[0], (typeof at)[0], (typeof at)[0]];
      expect(b.x).toBeLessThan(a.x);
      expect(a.x).toBeLessThan(c.x);
      const heights = await Promise.all(
        [first, second, third].map((s) => box(s.locator('.sk-podium-base'))),
      );
      expect(heights.map((h) => Math.round(h.height))).toEqual([40, 28, 20]);
    });

    test('one placed is one step and no empty step stands beside it', async ({ page }) => {
      await open(page, theme);
      const podium = page.getByTestId('case-podium-counts').locator('.sk-podium').first();
      await expect(podium.locator('.sk-podium-step')).toHaveCount(1);
    });

    test('a tie for first shares the first step’s height; the next is the server’s number', async ({
      page,
    }) => {
      await open(page, theme);
      const steps = page.getByTestId('case-podium-tie').locator('.sk-podium-base');
      const heights = await Promise.all([0, 1, 2].map((i) => box(steps.nth(i))));
      expect(heights.map((h) => Math.round(h.height))).toEqual([40, 40, 20]);
      await expect(steps.nth(2)).toHaveText('3');
    });
  });
}

for (const theme of THEMES) {
  test.describe(`in ${theme}, the names`, () => {
    test('the viewer’s name plate is outlined, and only theirs', async ({ page }) => {
      await open(page, theme);
      const own = page.getByTestId('case-podium-own').locator('[data-sk-mine] .sk-podium-name');
      await expect(own).toHaveCount(3);
      const outline = await own.first().evaluate((e) => getComputedStyle(e).outlineStyle);
      expect(outline).toBe('solid');
      const others = page
        .getByTestId('case-podium-own')
        .locator('.sk-podium-step:not([data-sk-mine]) .sk-podium-name')
        .first();
      expect(await others.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('none');
    });

    test('a long name is one line cut with an ellipsis, with its full name as the title', async ({
      page,
    }) => {
      await open(page, theme);
      const name = page.getByTestId('case-podium-long').locator('.sk-podium-name').first();
      const cut = await name.evaluate((e) => e.scrollWidth > e.clientWidth);
      expect(cut).toBe(true);
      await expect(name).toHaveAttribute('title', 'Maximilian Alexander von Hohenzollern');
      const column = await box(page.getByTestId('case-podium-long'));
      const podium = await box(page.getByTestId('case-podium-long').locator('.sk-podium'));
      expect(podium.x + podium.width).toBeLessThanOrEqual(column.x + column.width + 1);
    });
  });
}

for (const theme of THEMES) {
  test.describe(`in ${theme}, the other forms`, () => {
    test('the rows form, forced or by a narrow root, stands the placed in a column, the place first', async ({
      page,
    }) => {
      await open(page, theme);
      for (const id of ['case-podium-rows', 'case-podium-by-width']) {
        const rows = page.getByTestId(id).locator('.sk-podium-step');
        const at = await Promise.all([0, 1, 2].map((i) => box(rows.nth(i))));
        expect(at[0]?.y).toBeLessThan(at[1]?.y ?? 0);
        expect(at[1]?.y).toBeLessThan(at[2]?.y ?? 0);
        const row = rows.first();
        const base = await box(row.locator('.sk-podium-base'));
        const name = await box(row.locator('.sk-podium-name'));
        expect(base.x).toBeLessThan(name.x);
      }
    });

    test('the winners are one scroll box that is a named Tab stop, with no button', async ({
      page,
    }) => {
      await open(page, theme);
      const winners = page.getByTestId('case-podium-winners').locator('.sk-scroll-box');
      expect(await winners.evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true);
      await expect(winners).toHaveAttribute('tabindex', '0');
      await expect(winners).toHaveAttribute('role', 'region');
      await expect(page.getByTestId('case-podium-winners').getByRole('button')).toHaveCount(0);
    });

    test('prizes list as many rows as they are given', async ({ page }) => {
      await open(page, theme);
      const counts = await page
        .getByTestId('case-podium-prizes')
        .locator('.sk-podium-prizes')
        .evaluateAll((lists) => lists.map((l) => l.children.length));
      expect(counts).toEqual([3, 6, 12]);
    });

    test('the steps stand in a result frame, dense and frameless, without a sideways scroll', async ({
      page,
    }) => {
      await open(page, theme);
      for (const kind of ['dense', 'frameless']) {
        const frame = page.getByTestId(`case-podium-${kind}`);
        await expect(frame.locator('.sk-podium-step')).toHaveCount(3);
        const over = await frame.evaluate((e) =>
          [...e.querySelectorAll('*')].some(
            (c) => c.getBoundingClientRect().right > e.getBoundingClientRect().right + 1,
          ),
        );
        expect(over, `${kind}: a part past the frame's right edge`).toBe(false);
      }
    });
  });
}

test.describe('the figure’s jump', () => {
  test('runs once where motion is allowed', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, 'light');
    const figure = page.getByTestId('case-podium-counts').locator('.sk-podium-figure').first();
    const style = await figure.evaluate((e) => {
      const s = getComputedStyle(e);
      return { name: s.animationName, count: s.animationIterationCount };
    });
    expect(style).toEqual({ name: 'sk-podium-cheer', count: '1' });
  });

  test('is off under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'light');
    const names = await page
      .locator('[data-testid="blocks-podium"] .sk-podium-figure')
      .evaluateAll((all) => all.map((e) => getComputedStyle(e).animationName));
    expect(names.length).toBeGreaterThan(10);
    expect(new Set(names)).toEqual(new Set(['none']));
  });
});
