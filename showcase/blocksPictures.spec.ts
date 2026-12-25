/**
 * @file   showcase/blocksPictures.spec.ts
 * @brief  The base blocks' review pictures (K262): ten pictures at the showcase's scale, each with its proof.
 *
 * Responsibility: takes ten pictures into showcase/screens/ (git-ignored; the folder is emptied before every
 *                 run, so earlier runs never pile up) at a device scale of 1.5: the blocks page in light and dark
 *                 at 1280x630 and 390x844 (four), the open help panel in light and dark at both sizes (four),
 *                 the open confirmation at 390x844 with its buttons under the question, and the typed
 *                 confirmation at 1280x630. Each also asserts what its picture is for (the panel is the play
 *                 area's box, the buttons stand under the question, the typed confirm button is locked until the
 *                 name is typed), so a picture that looks right is also measured. The author opens every one at
 *                 full size; the ten are published on a pictures branch (docs/HOW-TO-CHECK.md), never committed here.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (K262).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { SCREENS, settled, THEMES } from './screens.js';

test.use({ deviceScaleFactor: 1.5 });

const WIDE = { name: '1280x630', width: 1280, height: 630 } as const;
const PHONE = { name: '390x844', width: 390, height: 844 } as const;

async function open(page: Page, size: typeof WIDE | typeof PHONE, query: string): Promise<void> {
  await page.setViewportSize({ width: size.width, height: size.height });
  await page.goto(`/?screen=blocks&${query}`);
  await settled(page);
  // The dock's frames (the website's chat and call, stood in for) have loaded and taken the theme: a picture of a
  // frame that is still loading would show it empty.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('iframe')].every(
      (frame) =>
        frame.contentDocument?.readyState === 'complete' &&
        frame.contentDocument.documentElement.hasAttribute('data-theme'),
    ),
  );
  // The picture is in the theme it is named for (a view with no header once showed light for dark).
  const theme = /theme=(\w+)/.exec(query)?.[1] ?? 'light';
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}

for (const size of [WIDE, PHONE]) {
  for (const theme of THEMES) {
    test(`picture: the blocks page at ${size.name} in ${theme}`, async ({ page }) => {
      await open(page, size, `theme=${theme}`);
      await expect(
        page.getByRole('dialog', { name: 'How to play Guess the Number' }),
      ).toBeVisible();
      await page.screenshot({
        path: `${SCREENS}01-blocks-${size.name}-${theme}.png`,
        fullPage: true,
      });
    });

    test(`picture: the open help panel at ${size.name} in ${theme}`, async ({ page }) => {
      await open(page, size, `only=help&theme=${theme}`);
      const panel = page.getByRole('dialog', { name: 'How to play Guess the Number' });
      await expect(panel).toBeVisible();
      // The panel is the play area's box exactly, and the strip (or the bar) lies outside it.
      const boxes = await page.evaluate(() => {
        const rect = (selector: string): DOMRect | undefined =>
          document.querySelector(selector)?.getBoundingClientRect();
        return {
          area: rect('.sk-docked-main'),
          panel: rect('.sk-help-panel'),
          dock: rect('.sk-chat-dock'),
        };
      });
      for (const key of ['top', 'left', 'width', 'height'] as const) {
        expect(Math.abs((boxes.panel?.[key] ?? -1) - (boxes.area?.[key] ?? -2)), key).toBeLessThan(
          1,
        );
      }
      expect(boxes.dock?.top ?? 0).toBeGreaterThanOrEqual((boxes.panel?.bottom ?? 0) - 1);
      await page.screenshot({ path: `${SCREENS}02-help-${size.name}-${theme}.png` });
    });
  }
}

test('picture: the open confirmation at 390x844 has its buttons under the question', async ({
  page,
}) => {
  await open(page, PHONE, 'only=confirm&theme=light');
  const asking = page.locator('.sk-confirm', { hasText: 'Delete this poll' }).first();
  await expect(asking).toBeVisible();
  const places = await asking.evaluate((el) => {
    const question = el.querySelector('.sk-confirm-question')?.getBoundingClientRect();
    const buttons = [...el.querySelectorAll('.sk-confirm-buttons button')].map((b) =>
      b.getBoundingClientRect(),
    );
    return { questionBottom: question?.bottom ?? Infinity, tops: buttons.map((b) => b.top) };
  });
  expect(places.tops.length).toBeGreaterThanOrEqual(2);
  for (const top of places.tops) expect(top).toBeGreaterThanOrEqual(places.questionBottom - 1);
  // The typed form's buttons are as wide as the plain ones': every "Keep" is the same width, typed or not.
  const keeps = await page
    .locator('.sk-confirm-buttons')
    .getByRole('button', { name: 'Keep' })
    .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)));
  expect(keeps.length).toBeGreaterThanOrEqual(4);
  expect(new Set(keeps).size, `Keep widths ${keeps.join(', ')}`).toBe(1);
  // The page fills the window: its ground reaches the window's foot.
  const foot = await page.evaluate(() => document.documentElement.getBoundingClientRect().bottom);
  expect(foot).toBeGreaterThanOrEqual(844);
  await page.screenshot({ path: `${SCREENS}03-confirm-390x844-light.png`, fullPage: true });
});

test('picture: the typed confirmation at 1280x630 is locked until the name is typed', async ({
  page,
}) => {
  await open(page, WIDE, 'only=confirm&theme=light');
  const typed = page.locator('.sk-confirm', { hasText: 'Anna' });
  await expect(typed).toBeVisible();
  const confirm = typed.getByRole('button', { name: 'Delete account' });
  await expect(confirm).toBeDisabled();
  await page.screenshot({ path: `${SCREENS}04-confirm-typed-1280x630-light.png`, fullPage: true });
  await typed.getByRole('textbox').fill('Anna');
  await expect(confirm).toBeEnabled();
});
