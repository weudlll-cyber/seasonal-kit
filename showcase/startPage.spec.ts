/**
 * @file   showcase/startPage.spec.ts
 * @brief  The start card on a page is compact: never wider than the page, and only as high as its content (K380, the games' step B).
 *
 * Responsibility: on `?screen=page-start-card` (./OtherPages: the kit's `StartCard` alone on a page, with the chat's strip under it):
 *                 - at the phone windows 320 x 568, 390 x 844 and 412 x 915, at a root font of 16 and 32 px, in light and dark,
 *                   the card lies inside the window (its box and the page's width), so a large root font does not make the card
 *                   wider than a 390 px window (Cases' finding: 412 px at 32 px);
 *                 - at a root font of 16 px, the card alone does not make the page scroll: at the phone windows and at 1280 x 630
 *                   and 1279 x 663 the page is as high as the window or lower, and its last line stands above the strip (Cases'
 *                   start page scrolled 55 px at 390 x 844 and about 200 px at 1280 x 630);
 *                 - the card is at most half the window's height at 16 px, so a game's page has room for more than its card;
 *                 - the card takes only the height its content needs: its box is as high as its children and their gaps, no more.
 * Depends on:     @playwright/test, ./csp, ./screens (`settled`), ./threeWindows (`FONTS`, `THEMES`), ../src/testing/captureWindow (`setRootFont`)
 * Source:         new in the kit (K380): the games' step B, finding 1 (Cases PR 73, Mini Games PR 134).
 */
import type { Page } from '@playwright/test';

import { setRootFont } from '../src/testing/captureWindow.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';
import { FONTS, THEMES } from './threeWindows.js';

const PHONES = [
  { width: 320, height: 568, scale: 2 },
  { width: 390, height: 844, scale: 3 },
  { width: 412, height: 915, scale: 2.625 },
] as const;

const DESKTOPS = [
  { width: 1280, height: 630, scale: 1.5 },
  { width: 1279, height: 663, scale: 1.5 },
] as const;

async function open(page: Page, theme: string, font: number): Promise<void> {
  await page.goto(`/?screen=page-start-card&theme=${theme}`);
  await page.locator('[data-testid="last-line"]').waitFor();
  await setRootFont(page, font);
  await settled(page);
}

// The card's box, the page's own width and height, the strip's top and the last line's foot (after the window is scrolled to its end).
function read(page: Page): Promise<{
  left: number;
  right: number;
  window: number;
  pageWide: number;
  pageHigh: number;
  high: number;
  strip: number;
  last: number;
  content: number;
}> {
  return page.evaluate(async () => {
    const card = document.querySelector('[data-testid="start-card"]') as HTMLElement;
    const box = card.getBoundingClientRect();
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const last = (
      document.querySelector('[data-testid="last-line"]') as HTMLElement
    ).getBoundingClientRect();
    const dock = document.querySelector('.sk-chat-dock')?.getBoundingClientRect();
    const style = getComputedStyle(card);
    const gap = Number.parseFloat(style.rowGap) || 0;
    const kids = [...card.children].map((el) => el.getBoundingClientRect().height);
    return {
      left: box.left,
      right: box.right,
      window: window.innerWidth,
      pageWide: document.documentElement.scrollWidth,
      pageHigh: document.documentElement.scrollHeight,
      high: window.innerHeight,
      strip: dock?.top ?? window.innerHeight,
      last: last.bottom,
      content:
        kids.reduce((sum, h) => sum + h, 0) +
        gap * Math.max(0, kids.length - 1) +
        Number.parseFloat(style.paddingTop) +
        Number.parseFloat(style.paddingBottom) +
        Number.parseFloat(style.borderTopWidth) +
        Number.parseFloat(style.borderBottomWidth),
    };
  });
}

test.describe('the start card on a page is never wider than the page', () => {
  for (const w of PHONES) {
    for (const font of FONTS) {
      for (const theme of THEMES) {
        test(`at ${String(w.width)} x ${String(w.height)}, ${String(font)} px, ${theme}`, async ({
          page,
        }) => {
          await page.setViewportSize({ width: w.width, height: w.height });
          await open(page, theme, font);
          const r = await read(page);
          expect(r.left, 'the card starts inside the window').toBeGreaterThanOrEqual(0);
          expect(r.right, 'the card ends inside the window').toBeLessThanOrEqual(r.window);
          expect(r.pageWide, 'the page does not scroll sideways').toBeLessThanOrEqual(r.window);
        });
      }
    }
  }
});

test.describe('the start card alone does not make the page scroll, at 16 px', () => {
  for (const w of [...PHONES, ...DESKTOPS]) {
    test(`at ${String(w.width)} x ${String(w.height)}`, async ({ page }) => {
      await page.setViewportSize({ width: w.width, height: w.height });
      await open(page, 'light', 16);
      const r = await read(page);
      expect(r.pageHigh, 'the page is not higher than the window').toBeLessThanOrEqual(r.high);
      expect(r.last, 'the last line is above the strip').toBeLessThanOrEqual(r.strip + 1);
    });
  }
});

// A start page holds more than its card (the game's brand above it, a board or a list below): the card itself is at most half the
// window's height at 16 px, so a page of a game has the other half (Cases' start page scrolled 55 px at 390 x 844, about 200 px at 1280 x 630).
const SHARE = 0.5;

test.describe('the start card is compact, at 16 px', () => {
  for (const w of [...PHONES, ...DESKTOPS]) {
    test(`at ${String(w.width)} x ${String(w.height)} it is at most half the window`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: w.width, height: w.height });
      await open(page, 'light', 16);
      const high = await page
        .getByTestId('start-card')
        .evaluate((el) => el.getBoundingClientRect().height);
      expect(high).toBeLessThanOrEqual(w.height * SHARE);
    });
  }
});

test.describe('the card takes only the height its content needs', () => {
  for (const font of FONTS) {
    test(`at 390 x 844, ${String(font)} px`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, 'light', font);
      const r = await page.evaluate(() => {
        const card = document.querySelector('[data-testid="start-card"]') as HTMLElement;
        return { box: card.getBoundingClientRect().height, scroll: card.scrollHeight };
      });
      // No room is reserved beyond the children: the box is as high as what it holds.
      expect(r.box).toBeGreaterThanOrEqual(r.scroll - 1);
      expect(r.box).toBeLessThanOrEqual((await read(page)).content + 1);
    });
  }
});
