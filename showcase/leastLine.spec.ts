/**
 * @file   showcase/leastLine.spec.ts
 * @brief  A line that is no row after the counted rows, in a real browser (v0.66.5).
 *
 * Responsibility: on ./LeastLineScreen at 1279 x 663 at a display scale of 1.5: the box keeps three rows
 *                 whole beside the strip its line makes (least height = three rows + the strip), where
 *                 before the strip was left out and the third row lay under it.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test.use({ viewport: { width: 1279, height: 663 }, deviceScaleFactor: 1.5 });

test('the least height of three rows holds the strip a line after them makes', async ({ page }) => {
  await page.goto('/?theme=light&screen=least-line');
  await settled(page);
  const box = page.locator('#placings');
  const look = (): Promise<{ least: number; thirdEnd: number; strip: number; height: number }> =>
    box.evaluate((el) => {
      const view = el.getBoundingClientRect();
      const third = el.querySelectorAll('li')[2]?.getBoundingClientRect();
      return {
        least: Number.parseFloat(el.style.minHeight),
        thirdEnd: (third?.bottom ?? 0) - view.top + el.scrollTop,
        strip: Number.parseFloat(getComputedStyle(el).getPropertyValue('--sk-scroll-fade-height')),
        height: view.height,
      };
    });
  // A font that arrives after the first measure changes the rows; the least height follows it (Firefox on CI
  // read 80 for rows that end at 60 with a strip of 22 once): wait for it, and name what was read if it does not.
  await expect
    .poll(async () => {
      const seen = await look();
      return seen.least >= seen.thirdEnd + seen.strip - 1 ? 'follows' : JSON.stringify(seen);
    })
    .toBe('follows');
  const read = await look();
  // The third row ends above the strip the box's foot holds.
  expect(read.least, JSON.stringify(read)).toBeGreaterThanOrEqual(read.thirdEnd + read.strip - 1);
  expect(read.height).toBeGreaterThanOrEqual(read.least - 1);
  await expect(box).toHaveAttribute('data-sk-more', 'true');
  // The picture to look at.
  await page.screenshot({ path: 'showcase/screens/least-line-1279x663.png' });
});
