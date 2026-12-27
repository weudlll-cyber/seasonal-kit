/**
 * @file   showcase/blockPanel.spec.ts
 * @brief  The panel block (K274) in the browser: what jsdom cannot see.
 *
 * Responsibility: on `?screen=blocks` at 1280x630, in light and dark: a body of text that scrolls draws no foot
 *                 shadow and a body that is a list does (K271); the foot stays where it is while the body is
 *                 scrolled to its end (held, never scrolled away) and lies inside the panel; the viewer's own row of
 *                 the list is held at the box's foot at the top and in view at its own place; the scrolling body is
 *                 a Tab stop and a region named by its title, a body that fits is neither; the aside stands beside
 *                 the title in a wide panel and under it in a narrow one (the container query, never the window);
 *                 the four tones frame in the kit's season colours.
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

const footBand = (el: Element): { content: string; height: string } => {
  const after = getComputedStyle(el, '::after');
  return { content: after.content, height: after.height };
};

const top = (el: Locator): Promise<number> => el.evaluate((e) => e.getBoundingClientRect().top);
const bottom = (el: Locator): Promise<number> =>
  el.evaluate((e) => e.getBoundingClientRect().bottom);

for (const theme of THEMES) {
  test.describe(`in ${theme}`, () => {
    test('a text body has no foot shadow and a list body has, both scroll', async ({ page }) => {
      await open(page, theme);
      const text = page.getByTestId('case-panel-text').locator('.sk-panel-body');
      const list = page.getByTestId('case-panel-list').locator('.sk-panel-body');
      for (const body of [text, list]) {
        expect(await body.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
      }
      expect(await text.evaluate(footBand)).toEqual({ content: 'none', height: 'auto' });
      expect(await list.evaluate(footBand)).toEqual({ content: '""', height: '22px' });
    });

    test('the foot is held while the body scrolls to its end, inside the panel', async ({
      page,
    }) => {
      await open(page, theme);
      for (const id of ['case-panel-text', 'case-panel-list']) {
        const panel = page.getByTestId(id).locator('[data-sk-block="panel"]');
        const body = panel.locator('.sk-panel-body');
        const foot = panel.locator('.sk-panel-foot');
        const before = await top(foot);
        await body.evaluate((el) => {
          el.scrollTop = el.scrollHeight;
        });
        expect(await top(foot), id).toBe(before);
        expect(await bottom(foot), id).toBeLessThanOrEqual((await bottom(panel)) + 0.5);
        expect(await bottom(body), id).toBeLessThanOrEqual((await top(foot)) + 0.5);
      }
    });

    test('the own row of a list body is held at the foot, then stands at its place', async ({
      page,
    }) => {
      await open(page, theme);
      const body = page.getByTestId('case-panel-list').locator('.sk-panel-body');
      const own = body.locator('[data-sk-own]');
      expect(await bottom(own)).toBeLessThanOrEqual((await bottom(body)) + 0.5);
      expect(await top(own)).toBeGreaterThanOrEqual((await top(body)) - 0.5);
      // Scrolled to the row's own place it stands among the rows, between its neighbours.
      // (a held row cannot be scrolled to: its neighbour above is brought to the middle instead).
      const before = await own.evaluate((el) => {
        const above = el.previousElementSibling;
        above?.scrollIntoView({ block: 'center' });
        return above?.getBoundingClientRect().bottom ?? 0;
      });
      expect(Math.abs((await top(own)) - before)).toBeLessThan(6);
    });
  });

  test.describe(`its parts in ${theme}`, () => {
    test('a body that scrolls is a named Tab stop, one that fits is neither', async ({ page }) => {
      await open(page, theme);
      const named = page.getByRole('region', { name: 'Players (a list that scrolls)' });
      await expect(named).toHaveAttribute('tabindex', '0');
      await expect(page.getByRole('region', { name: 'Rules (a text that scrolls)' })).toHaveCount(
        1,
      );
      const fitting = page.getByTestId('case-panel-looks').locator('.sk-panel-body').first();
      expect(await fitting.evaluate((el) => el.hasAttribute('tabindex'))).toBe(false);
      expect(await fitting.evaluate((el) => el.getAttribute('role'))).toBeNull();
    });

    test('the aside is beside the title in a wide panel and under it in a narrow one', async ({
      page,
    }) => {
      await open(page, theme);
      const place = async (panel: Locator): Promise<{ titleBottom: number; asideTop: number }> => ({
        titleBottom: await bottom(panel.locator('.sk-panel-title')),
        asideTop: await top(panel.locator('.sk-panel-aside')),
      });
      const wide = await place(
        page.getByTestId('case-panel-looks').locator('[data-sk-block="panel"]').first(),
      );
      expect(wide.asideTop).toBeLessThan(wide.titleBottom);
      const narrow = await place(
        page.getByTestId('case-panel-narrow').locator('[data-sk-block="panel"]').first(),
      );
      expect(narrow.asideTop).toBeGreaterThanOrEqual(narrow.titleBottom - 0.5);
    });

    test('the four tones frame in the kit’s season colours', async ({ page }) => {
      await open(page, theme);
      const frames = await page
        .getByTestId('case-panel-tones')
        .locator('[data-sk-block="panel"]')
        .evaluateAll((panels) =>
          panels.map((p) => [
            p.getAttribute('data-sk-tone'),
            getComputedStyle(p).borderTopColor,
            getComputedStyle(document.documentElement).getPropertyValue(
              `--sk-color-${p.getAttribute('data-sk-tone') ?? ''}`,
            ),
          ]),
        );
      expect(frames.map((f) => f[0])).toEqual(['spring', 'summer', 'autumn', 'winter']);
      // Each frame colour is one of the four and the four differ.
      expect(new Set(frames.map((f) => f[1])).size).toBe(4);
      expect(frames.every((f) => (f[2] ?? '').startsWith('#'))).toBe(true);
    });
  });
}
