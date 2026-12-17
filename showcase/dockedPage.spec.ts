/**
 * @file   showcase/dockedPage.spec.ts
 * @brief  The page around a docked screen, in a real browser (v0.65.0).
 *
 * Responsibility: with the page's root marked `sk-docked-page`, a header above and the docked screen two
 *                 boxes deep, the page is one window high: the header keeps its height, the docked screen
 *                 ends at the window's foot and the page does not scroll, on a desktop and on a phone.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

for (const size of [
  { width: 1280, height: 630 },
  { width: 390, height: 844 },
]) {
  test(`${String(size.width)}x${String(size.height)}: the docked screen takes what the header leaves`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto('/?theme=light&screen=shared');
    await settled(page);
    await page.evaluate(() => {
      const docked = document.querySelector('.sk-docked') as HTMLElement;
      // Not a `main`: the showcase's page styles one.
      const main = document.createElement('div');
      docked.parentElement?.insertBefore(main, docked);
      main.append(docked);
      const header = document.createElement('header');
      header.id = 'top';
      header.style.height = '60px';
      main.parentElement?.insertBefore(header, main);
      main.parentElement?.classList.add('sk-docked-page');
      document.body.style.margin = '0';
    });
    await settled(page);
    const seen = await page.evaluate(() => {
      const docked = document.querySelector('.sk-docked')?.getBoundingClientRect();
      const html = document.documentElement;
      return {
        header: document.getElementById('top')?.getBoundingClientRect().height,
        foot: window.innerHeight - (docked?.bottom ?? 0),
        scrolls: html.scrollHeight - html.clientHeight,
      };
    });
    expect(seen.header).toBe(60);
    expect(Math.abs(seen.foot)).toBeLessThanOrEqual(1);
    expect(seen.scrolls).toBeLessThanOrEqual(1);
  });
}
