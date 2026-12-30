/**
 * @file   showcase/barLead.spec.ts
 * @brief  The room for a game's season pill in the game bar (K327) on a real browser.
 *
 * Responsibility: a lead part of the showcase's game bar given `sk-bar-lead` is a row at least 36 px high on a desktop and,
 *                 on a phone, as high as the bar's 44 px buttons; its picture (`sk-bar-lead-icon`) is 1.6 rem square. A lead
 *                 without the class is left as it was (the class is the game's to give).
 * Depends on:     @playwright/test, ./csp, ./screens
 * Source:         new in the kit (K327).
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const measure = (page: import('@playwright/test').Page): Promise<{ lead: number; icon: number }> =>
  page.evaluate(() => {
    const pill = document.querySelector('.sk-game-bar .showcase-pill');
    if (pill === null) throw new Error('no lead part in a game bar');
    pill.classList.add('sk-bar-lead');
    const icon = document.createElement('span');
    icon.className = 'sk-bar-lead-icon';
    pill.prepend(icon);
    return {
      lead: pill.getBoundingClientRect().height,
      icon: icon.getBoundingClientRect().width,
    };
  });

for (const [name, width, height, least] of [
  ['a desktop', 1280, 630, 36],
  ['a phone', 390, 844, 44],
] as const) {
  test(`on ${name} the lead part is at least ${String(least)} px high and its picture 1.6 rem`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await settled(page);
    const seen = await measure(page);
    expect(seen.lead).toBeGreaterThanOrEqual(least - 0.5);
    expect(seen.icon).toBeCloseTo(25.6, 0);
  });
}
