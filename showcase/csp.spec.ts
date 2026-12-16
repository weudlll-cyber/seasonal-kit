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
import { expect, test } from './csp.js';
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
