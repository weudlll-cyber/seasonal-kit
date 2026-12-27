/**
 * @file   showcase/blockPictures.spec.ts
 * @brief  The review pictures of the panel, ranking and podium blocks (K274): every block's section of the blocks
 *         screen, at three window sizes, in both themes.
 *
 * Responsibility: takes the section of each block (`data-testid="blocks-<name>"` on `?screen=blocks`) into
 *                 showcase/screens/ (git-ignored; emptied before every run) at 1280x630 with a device scale of 1.5,
 *                 1920x1200 and 390x844, light and dark. The picture of a section shows every case of the block
 *                 (./BlocksPanel, ./BlocksRanking, ./BlocksPodium). Each picture also asserts what it is for: the
 *                 section is in the theme it is named for, nothing scrolls sideways and no case lies outside the
 *                 window's width. The author opens every one at full size; they are published on a pictures
 *                 branch (docs/HOW-TO-CHECK.md), never committed here. What a case does when scrolled or pressed
 *                 is held by its own spec (./blockPanel.spec.ts, ./blockRanking.spec.ts, ./blockPodium.spec.ts).
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (K274); the way of ./blocksPictures.spec.ts.
 */
import { expect, test } from './csp.js';
import { SCREENS, settled, THEMES } from './screens.js';

const SIZES = [
  { name: '1280x630', width: 1280, height: 630, scale: 1.5 },
  { name: '1920x1200', width: 1920, height: 1200, scale: 1 },
  { name: '390x844', width: 390, height: 844, scale: 1 },
] as const;

const BLOCKS = ['panel', 'ranking', 'podium'] as const;

for (const size of SIZES) {
  test.describe(`at ${size.name}`, () => {
    test.use({
      viewport: { width: size.width, height: size.height },
      deviceScaleFactor: size.scale,
    });

    for (const theme of THEMES) {
      for (const block of BLOCKS) {
        test(`picture: the ${block} block in ${theme}`, async ({ page }) => {
          await page.goto(`/?screen=blocks&theme=${theme}`);
          await settled(page);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          const section = page.getByTestId(`blocks-${block}`);
          await section.scrollIntoViewIfNeeded();
          const outside = await section.evaluate(
            (el) =>
              [...el.querySelectorAll('[data-sk-block]')].filter(
                (b) => b.getBoundingClientRect().right > document.documentElement.clientWidth + 1,
              ).length,
          );
          expect(outside, 'blocks lying past the window’s width').toBe(0);
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
            ),
          ).toBe(false);
          await section.screenshot({
            path: `${SCREENS}block-${block}-${size.name}-${theme}.png`,
          });
        });
      }
    }
  });
}
