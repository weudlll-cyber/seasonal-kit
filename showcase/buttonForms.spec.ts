/**
 * @file   showcase/buttonForms.spec.ts
 * @brief  The forms of the kit's buttons and banner that the addendum of the v0.70.0 rework added (K338 to K340).
 *
 * Responsibility: `ActionButton submit` in a form: Enter in the field presses it once and the page does not reload; an
 *                 empty required field stops it and the action does not run (K338).
 * Depends on:     @playwright/test, ./csp, ./screens
 * Source:         new in the kit (K338 to K340; the website's adoption of base blocks, PR 190).
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test('the submit form: Enter in the field runs the action once, an empty required field stops it (K338)', async ({
  page,
}) => {
  await page.goto('/?screen=blocks');
  await settled(page);
  const form = page.getByTestId('blocks-submit-form');
  const count = page.getByTestId('blocks-submit-count');
  const field = form.getByRole('textbox', { name: 'Name' });
  await field.focus();
  await page.keyboard.press('Enter');
  await expect(count).toHaveText('0');
  await field.fill('Ada');
  const reloaded = page.evaluate(() => performance.timeOrigin);
  await page.keyboard.press('Enter');
  await expect(count).toHaveText('1');
  await form.getByRole('button', { name: 'Send' }).click();
  await expect(count).toHaveText('2');
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(await reloaded);
});
