/**
 * @file   showcase/buttonForms.spec.ts
 * @brief  The forms of the kit's buttons and banner that the addendum of the v0.70.0 rework added (K338 to K340).
 *
 * Responsibility: `ActionButton submit` in a form: Enter in the field presses it once and the page does not reload; an
 *                 empty required field stops it and the action does not run (K338).
 *                 `Banner announce={false} className` on the blocks screen is a banner with no live role that
 *                 carries the project's class after the kit's (K339).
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

test('a static banner has no live role and carries the project’s class (K339)', async ({
  page,
}) => {
  await page.goto('/?screen=blocks');
  await settled(page);
  const banner = page.locator('.showcase-banner-own');
  await expect(banner).toHaveCount(1);
  await expect(banner).toHaveClass('sk-banner sk-banner--warning showcase-banner-own');
  await expect(banner).not.toHaveAttribute('role', /./);
  await expect(page.locator('[data-sk-block="banner"][role]')).toHaveCount(4);
});

test('the actions of a table row are kit buttons: a plain edit, a danger delete (K340)', async ({
  page,
}) => {
  await page.goto('/?screen=blocks');
  await settled(page);
  const row = page.getByTestId('blocks-row-actions');
  await expect(row.getByRole('button', { name: 'Edit' })).toHaveClass(/\bsk-btn\b(?!--)/);
  await expect(row.getByRole('button', { name: 'Edit' })).not.toHaveClass(/sk-btn--danger/);
  await expect(row.getByRole('button', { name: 'Delete' })).toHaveClass(/sk-btn--danger/);
});

test('a confirmation with a field stays locked until the field is long enough (K341)', async ({
  page,
}) => {
  await page.goto('/?screen=blocks');
  await settled(page);
  const asking = page
    .getByTestId('blocks-confirm')
    .getByRole('group', { name: /Suspend this account/ });
  const confirm = asking.getByRole('button', { name: 'Suspend' });
  await expect(confirm).toBeDisabled();
  await expect(asking.getByRole('button', { name: 'Cancel' })).toBeVisible();
  await asking.getByLabel('Reason (goes into the audit log)').fill('spam');
  await expect(confirm).toBeDisabled();
  await asking.getByLabel('Reason (goes into the audit log)').fill('spam again');
  await expect(confirm).toBeEnabled();
});
