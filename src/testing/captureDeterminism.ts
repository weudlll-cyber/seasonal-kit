/**
 * @file   src/testing/captureDeterminism.ts
 * @brief  What `capture` fixes so two takes of one state are the same picture: the clock, the random
 *         numbers, the outside data, the colour scheme and the raster (test tools, step 2).
 *
 * Responsibility: `TAKE_INSTANT` is the instant the page's clock stands at (`instantAfter` moves it for a
 *                 screen that advances on time); `seedScript(seed)` is the script that replaces
 *                 `Math.random` with a seeded generator before any page script runs (as an init script, and
 *                 once in the open page, for a screen that fills it with `setContent`); `RASTER_ARGS` are the
 *                 browser launch flags that fix colour profile, text smoothing and hinting, for the
 *                 Playwright project that takes pictures (a launch flag cannot be set from a page);
 *                 `Fixtures` is the hook a project fills for data from outside (prices, a member list):
 *                 it runs on the page before each screen opens, usually with `page.route`.
 *                 `rebuildLayout(page)` builds the page's layout again from nothing before a picture, scroll
 *                 and focus kept, so a first paint that differs from a full layout cannot differ between takes;
 *                 `prepare(page, ...)` applies the clock, the seed, the fixtures and the colour scheme
 *                 given to the browser (`emulateMedia`), in that order, before the screen opens.
 * Depends on:     @playwright/test (types)
 * Source:         the fixed instant and its offset are `COMPARE_INSTANT` and `instantAfter` of the former
 *                 `compareCapture.ts` (K140, v0.52.1, v0.60.6); the rest is new (test tools, step 2).
 */
import type { Page } from '@playwright/test';

import type { Theme } from './screens.js';

// The instant the page's clock stands at in every picture, the same in every take.
export const TAKE_INSTANT = '2026-01-15T12:00:00.000Z';

// The instant `advanceMs` after `TAKE_INSTANT`, for a screen that advances on time (a ceremony).
export const instantAfter = (advanceMs: number): Date =>
  new Date(Date.parse(TAKE_INSTANT) + advanceMs);

// The seed `Math.random` starts from in every screen, unless a take names another.
export const TAKE_SEED = 20260115;

// Browser launch flags for the project that takes pictures: sRGB, no subpixel text, no hinting, no GPU
// raster, so a picture does not depend on the machine's display or font settings.
export const RASTER_ARGS: readonly string[] = [
  '--force-color-profile=srgb',
  '--disable-lcd-text',
  '--font-render-hinting=none',
  '--disable-gpu',
  '--disable-font-subpixel-positioning',
];

// Data from outside the page that a screen shows (prices, a list of members): the project answers it
// the same every time, before the screen opens.
export type Fixtures = (page: Page) => Promise<unknown>;

// Mulberry32 as a script that runs in the page before its own: the same numbers in the same order.
export const seedScript = (seed: number): string =>
  `(() => { let s = ${String(seed >>> 0)} >>> 0; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;

// The page's layout built again from nothing, with what a person sees kept: the window's scroll, the scroll of
// every box, the focused element. Why: a page's first paint of its text can differ from the paint after a
// full layout (the same layout to three decimals, text at a fractional position painted half a pixel apart),
// and which of the two a load ends in is a race (about 1 load in 80 on the showcase's start screen at 1280x720
// in dark). Rebuilt once before the picture, every load ends in the one state a full layout gives.
export async function rebuildLayout(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const boxes = [...document.querySelectorAll('*')]
      .filter((el) => el.scrollTop !== 0 || el.scrollLeft !== 0)
      .map((el) => ({ el, top: el.scrollTop, left: el.scrollLeft }));
    const [x, y, active] = [scrollX, scrollY, document.activeElement];
    const was = document.body.style.display;
    document.body.style.display = 'none';
    document.body.getBoundingClientRect(); // reading a size forces the layout while the body is hidden
    document.body.style.display = was;
    for (const { el, top, left } of boxes) {
      el.scrollTop = top;
      el.scrollLeft = left;
    }
    scrollTo(x, y);
    if (active instanceof HTMLElement && active !== document.body) {
      active.focus({ preventScroll: true });
    }
    // Two frames: the layout, then its paint.
    await new Promise<void>((done) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          done();
        });
      });
    });
  });
}

export interface Fixed {
  readonly seed: number;
  readonly fixtures?: Fixtures | undefined;
  readonly scheme: Theme;
  // Where the clock stands; `TAKE_INSTANT` unless the screen advances on time.
  readonly at?: Date;
}

// The seed each page already carries: an init script stays for every page that page opens later, so it
// is added once per seed.
const seeded = new WeakMap<Page, number>();

// Done on a page before a screen opens.
export async function prepare(page: Page, fixed: Fixed): Promise<void> {
  await page.clock.setFixedTime(fixed.at ?? new Date(TAKE_INSTANT));
  if (seeded.get(page) !== fixed.seed) {
    await page.addInitScript(seedScript(fixed.seed));
    seeded.set(page, fixed.seed);
  }
  // A screen that fills the open page (`setContent`) starts no new page: the seed starts again in this one.
  await page.evaluate(seedScript(fixed.seed));
  await fixed.fixtures?.(page);
  await page.emulateMedia({ colorScheme: fixed.scheme });
}
