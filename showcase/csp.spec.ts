/**
 * @file   showcase/csp.spec.ts
 * @brief  The specs really run under the website's policy (v0.64.6).
 *
 * Responsibility: the built showcase is served with the policy, and on a spec's own page a style
 *                 attribute written by script is refused and reported, the CSSOM's writes are not.
 *                 Without this a guard that no longer applied would pass in silence.
 * Depends on:     @playwright/test, ./csp, ./policy
 * Source:         new in the kit.
 */
import { counted, expect, test } from './csp.js';
import { CSP } from './policy.js';

test('the showcase is served with the website’s policy', async ({ page }) => {
  const answer = await page.goto('/');
  expect(answer?.headers()['content-security-policy']).toBe(CSP);
});

test('a written style attribute is refused and reported', async ({ page, violations }) => {
  await page.setContent('<p>text</p>');
  const colour = await page.locator('p').evaluate((p) => {
    p.style.color = 'rgb(1, 2, 3)';
    p.style.cssText = `${p.style.cssText} margin: 0;`;
    const byCssom = getComputedStyle(p).color;
    p.setAttribute('style', 'color: rgb(4, 5, 6)');
    return [byCssom, getComputedStyle(p).color];
  });
  expect(colour[0]).toBe('rgb(1, 2, 3)');
  expect(colour[1]).not.toBe('rgb(4, 5, 6)');
  await expect.poll(() => violations.length).toBeGreaterThan(0);
  violations.length = 0;
});

// While a picture is being taken, only the refusal of a style sheet or a style is left out (Playwright's
// own sheet, WebKit): every other message is counted in a picture as it is outside one.
test.describe('the console during a picture', () => {
  const webkit =
    "Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src directive of the Content Security Policy.";
  const chromium =
    'Refused to apply inline style because it violates the following Content Security Policy directive: "style-src \'self\'".';
  const script =
    'Refused to execute inline script because it violates the following Content Security Policy directive: "script-src \'self\'".';
  const image =
    'Refused to load the image because it violates the following Content Security Policy directive: "img-src \'self\'".';

  test('a refusal of a style sheet or a style is left out in a picture, and counted outside one', () => {
    for (const text of [webkit, chromium]) {
      expect(counted(text, true)).toBe(false);
      expect(counted(text, false)).toBe(true);
    }
  });

  test('a refusal of anything else is counted in a picture as it is outside one', () => {
    for (const text of [script, image]) {
      expect(counted(text, true)).toBe(true);
      expect(counted(text, false)).toBe(true);
    }
  });

  test('a message that is no policy refusal is no violation, in a picture or not', () => {
    for (const shooting of [true, false]) {
      expect(counted('Uncaught TypeError: x is not a function', shooting)).toBe(false);
    }
  });
});
