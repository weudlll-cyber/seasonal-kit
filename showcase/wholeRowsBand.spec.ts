/**
 * @file   showcase/wholeRowsBand.spec.ts
 * @brief  A cut that would be a band bigger than the row it hides is not made (v0.66.9).
 *
 * Responsibility: on ./WholeRowsScreen `&column=round` at the phone's window (390 x 844 at 2), the box of Mini Games'
 *                 round (nine rows, a gap of 41 px, a row of 60 px across the foot) is not cut: no band is
 *                 blank under the rows, the strip alone is under the view, and the row across the foot is
 *                 where the browser puts it. The picture is saved for a look at full size.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit; found by Mini Games at kit v0.66.8 (seasonal-target-round).
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

test('the round box is not cut where the band would be bigger than the row it hides', async ({
  page,
}) => {
  await page.goto('/?theme=light&screen=whole-rows&column=round');
  await settled(page);
  const box = page.locator('#round');
  await expect(box).toHaveAttribute('data-sk-scrolls', 'true');
  const numbers = await box.evaluate((el: HTMLElement) => ({
    cut: el.style.getPropertyValue('--sk-scroll-cut'),
    strip: el.offsetHeight - el.clientHeight,
    view: el.clientHeight,
    top: el.scrollTop,
  }));
  // Nothing is cut: no inline cut, and the bottom border is the strip's alone (22 to 25 px).
  expect(numbers.cut).toBe('');
  expect(numbers.strip).toBeLessThan(30);
  expect(numbers.top).toBe(0);
  // The rows stand where they are: the eleventh row crosses the foot, as in any list that is scrolled.
  await box.screenshot({ path: 'showcase/screens/whole-rows-round-390.png' });
});
