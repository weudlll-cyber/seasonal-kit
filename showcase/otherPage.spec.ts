/**
 * @file   showcase/otherPage.spec.ts
 * @brief  A page that is not the game screen scrolls as a whole: nothing held, nothing cut off, the last line reachable (step B, K371).
 *
 * Responsibility: on `?screen=page-result`, `page-lobby`, `page-start` and `page-pause` (./OtherPages), at 1280 x 630 and 1279 x 663 at a
 *                 ratio of 1.5 and at 412 x 915 at 2.625, at a root font of 16 and 32 px, in light and dark:
 *                 - the window scrolls (the page is higher than the window; the short pause page is not, in a tall window) and the
 *                   page's root is marked `sk-other-page`;
 *                 - no box inside the page scrolls of its own (no element but the window has a scrollable overflow that is used),
 *                   and none is a kit scroll box;
 *                 - no row is held: no row is `position: sticky` and none is marked held or cut;
 *                 - nothing is cut off: no text box lies outside its own box's right edge and no part is wider than the window;
 *                 - the order of the sample pages: the result shows the winners above the full standings, the lobby the
 *                   settings above the players (owner's choice of 2027-01-01);
 *                 - the last line is reached by scrolling the window to its end: it stands fully in the window, above the chat's strip.
 * Depends on:     @playwright/test, ./csp, ./screens (`settled`), ../src/testing/captureWindow (`setRootFont`)
 * Source:         new in the kit (K371): the decision of 2026-12-30 (pages other than the game screen scroll as a whole).
 */
import type { Page } from '@playwright/test';

import { setRootFont } from '../src/testing/captureWindow.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const WINDOWS = [
  { name: '1280x630', width: 1280, height: 630, scale: 1.5 },
  { name: '1279x663', width: 1279, height: 663, scale: 1.5 },
  { name: '412x915', width: 412, height: 915, scale: 2.625 },
] as const;
const FONTS = [16, 32] as const;
const THEMES = ['light', 'dark'] as const;
const PAGES = ['page-result', 'page-lobby', 'page-start', 'page-pause'] as const;

interface Read {
  readonly pageHigher: boolean;
  readonly marked: boolean;
  readonly scrollers: string[];
  readonly boxes: number;
  readonly held: number;
  readonly sticky: string[];
  readonly wide: string[];
  readonly past: boolean;
}

// Every measure is a box or a computed style of the page as it stands.
function read(page: Page): Promise<Read> {
  return page.evaluate(() => {
    const all = [...document.querySelectorAll<HTMLElement>('body *')];
    const scrollers = all
      .filter((el) => {
        const s = getComputedStyle(el);
        const used = s.overflowY === 'auto' || s.overflowY === 'scroll';
        return used && el.scrollHeight > el.clientHeight + 1;
      })
      .map((el) => el.className || el.tagName);
    const sticky = all
      .filter(
        (el) => getComputedStyle(el).position === 'sticky' && el.closest('.sk-chat-dock') === null,
      )
      .map((el) => el.className || el.tagName);
    const wide = all
      .filter((el) => el.closest('.sk-chat-dock') === null && el.getBoundingClientRect().width > 1)
      .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
      .map((el) => el.className || el.tagName);
    return {
      pageHigher: document.documentElement.scrollHeight > window.innerHeight + 1,
      marked: document.getElementById('root')?.classList.contains('sk-other-page') ?? false,
      scrollers,
      boxes: document.querySelectorAll('.sk-scroll-box').length,
      held: document.querySelectorAll('[data-sk-own-held], [data-sk-own-cut]').length,
      sticky,
      wide,
      past: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });
}

// The last line's box after the window is scrolled to its end, and the strip's top.
function ends(page: Page): Promise<{ bottom: number; top: number; viewport: number }> {
  return page.evaluate(async () => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const last = (
      document.querySelector('[data-testid="last-line"]') as HTMLElement
    ).getBoundingClientRect();
    const dock = document.querySelector('.sk-chat-dock')?.getBoundingClientRect();
    return { bottom: last.bottom, top: last.top, viewport: dock?.top ?? window.innerHeight };
  });
}

// The order the owner chose on 2027-01-01: the winners before the full standings, the settings before the players.
const ORDER = [
  { name: 'page-result', first: 'Winners', then: 'Final standings' },
  { name: 'page-lobby', first: 'Settings', then: 'Players' },
] as const;

test.describe('a page that is not the game screen', () => {
  for (const o of ORDER) {
    test(`${o.name} shows ${o.first} above ${o.then}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 630 });
      await page.goto(`/?screen=${o.name}&theme=dark`);
      await page.locator('[data-testid="last-line"]').waitFor();
      await settled(page);
      const top = (title: string): Promise<number> =>
        page
          .getByRole('heading', { name: title, exact: true })
          .evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
      expect(await top(o.first)).toBeLessThan(await top(o.then));
    });
  }

  for (const w of WINDOWS) {
    for (const font of FONTS) {
      for (const theme of THEMES) {
        test(`scrolls as a whole at ${w.name} at ${String(w.scale)}, ${String(font)} px, ${theme}`, async ({
          page,
        }) => {
          await page.setViewportSize({ width: w.width, height: w.height });
          for (const name of PAGES) {
            await page.goto(`/?screen=${name}&theme=${theme}`);
            await page.locator('[data-testid="last-line"]').waitFor();
            await setRootFont(page, font);
            await settled(page);
            const r = await read(page);
            // The pause page is short: a tall window shows it whole, and it is then not higher than the window.
            expect(r, name).toEqual({
              pageHigher: name === 'page-pause' ? r.pageHigher : true,
              marked: true,
              scrollers: [],
              boxes: 0,
              held: 0,
              sticky: [],
              wide: [],
              past: false,
            });
            const end = await ends(page);
            expect(end.top, name).toBeGreaterThanOrEqual(0);
            expect(end.bottom, name).toBeLessThanOrEqual(end.viewport + 1);
          }
        });
      }
    }
  }
});
