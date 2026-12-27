/**
 * @file   showcase/resultNarrow.spec.ts
 * @brief  A result's "more" part keeps its width at a 32 px root on a 320 px window (BACKLOG 163).
 *
 * Responsibility: on the showcase's result: the part's padding takes at most 16 px of the card's width from the list.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test('the "more" part leaves its list the card’s width where the result is narrow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?theme=light&screen=result');
  await page.addStyleTag({ content: 'html { font-size: 32px }' });
  await settled(page);
  const more = page.locator('.sk-result-more').first();
  const lost = await more.evaluate((el) => {
    const style = getComputedStyle(el);
    return parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  });
  expect(lost).toBeLessThanOrEqual(16);
});
