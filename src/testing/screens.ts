/**
 * @file   src/testing/screens.ts
 * @brief  The sizes the games' screens are seen at, the theme switch and the screenshots of a look
 *         in a browser test.
 *
 * Responsibility: `SWEEP_SIZES` is the default list of ./sweep (K128): windows, three desktop
 *                 and two phone, from the largest 1920x950 over the tightest desktop corner
 *                 1024x600 to the smallest phone 320x568. `setTheme(page, theme)` puts the page in a theme the way a
 *                 person does, by the header's `theme-toggle`, and where that is hidden (a
 *                 round's focus mode) or absent sets `data-theme` on <html>, which is what the
 *                 tokens follow; it returns once nothing that ends is moving and the fit is done
 *                 (`settle`, on ./sweepMotion since v0.39.1, which also waits for a late start, and since v0.68.0
 *                 for the fit's own mark `data-sk-fit-pending`, K281, and gives up after 5 s with an error), so a picture or a measurement never catches a fade;
 *                 both take the motion a game declares as meant, and `{ heldClock: true }` where the game holds the page's clock
 *                 (`page.clock.pauseAt`): the wait then advances it a frame at a time while the fit is on its way (K288). `captureLook(page, dir, name, show?)` saves
 *                 `<name>-desktop-light.jpg` … `<name>-phone-dark.jpg` (`show` is scrolled to the
 *                 middle first) and puts the window size and theme back. Types only come from
 *                 Playwright: nothing of it is imported when this runs.
 * Depends on:     node:path, ./sweepMotion; @playwright/test (types)
 * Source:         seasonal-bingo-royale e2e/screens.ts at 8d20904 (`DESKTOP`, `PHONE`,
 *                 `captureLook`, the wait for running animations) and seasonal-mini-games
 *                 e2e/screens.ts at 9e3c6f3 (the toggle-hidden fallback). Generalised: the
 *                 folder is a parameter.
 */
import path from 'node:path';

import type { Locator, Page } from '@playwright/test';

import { motionEnded, stillMoving, type IntendedMotion } from './sweepMotion.js';

export type Theme = 'light' | 'dark';

export interface Size {
  readonly width: number;
  readonly height: number;
  // The device pixel ratio the window has (a display scale of 150 % is 1.5); 1 where not given. Only
  // the compare tool's pictures use it (./compareCapture, since v0.60.2).
  readonly scale?: number;
}

export const DESKTOP: Size = { width: 1280, height: 800 };
export const PHONE: Size = { width: 390, height: 844 };

// The window size owner decisions name (K128): the default sweep's desktop, beside the phone.
export const OWNER_WINDOW: Size = { width: 1280, height: 720 };

// The sizes the default walk repeats in dark, for contrast: layout is the same in both themes (K128).
export const DARK_WINDOWS: readonly Size[] = [OWNER_WINDOW, PHONE];

// A size as the sweep and the compare tool name it: "1280x720", and "1280x630@1.5" where the pixel ratio is not 1, so
// two windows that differ only in their ratio are two names and two files (K308: six scales of one window).
export const sizeName = (size: Size): string => {
  const ratio = size.scale === undefined || size.scale === 1 ? '' : `@${String(size.scale)}`;
  return `${String(size.width)}x${String(size.height)}${ratio}`;
};

// Window sizes, not screen sizes (K128): the largest window, the size owner decisions name, the
// tightest desktop corner, a common phone and the smallest phone.
export const SWEEP_SIZES: readonly Size[] = [
  { width: 1920, height: 950 },
  OWNER_WINDOW,
  { width: 1024, height: 600 },
  PHONE,
  { width: 320, height: 568 },
];

const themeNow = (page: Page): Promise<string | null> =>
  page.evaluate(() => document.documentElement.getAttribute('data-theme'));

// Waits until no animation or transition that ends is moving (./sweepMotion); throws where that
// does not come within its limit.
export async function settle(
  page: Page,
  meant: readonly IntendedMotion[] = [],
  options: SettleOptions = {},
): Promise<void> {
  const moving = await motionEnded(page, meant, { heldClock: options.heldClock === true });
  if (typeof moving === 'string') throw new Error(stillMoving(moving));
}

// `heldClock`: the caller holds the page's clock (`page.clock.pauseAt`), so no frame comes by itself and the fit, which
// runs in one, would never end: the wait advances the held clock one frame at a time while the fit is on its way, within
// its limit (K288). Without it the wait is as before.
export interface SettleOptions {
  readonly heldClock?: boolean;
}

// The theme alone, without a wait: ./sweep waits once, after it has set up the whole look.
export async function applyTheme(page: Page, theme: Theme): Promise<void> {
  if ((await themeNow(page)) !== theme) {
    const toggle = page.getByTestId('theme-toggle').first();
    if (await toggle.isVisible()) await toggle.click();
    // No toggle to press, or it set another theme: the attribute is what the tokens follow.
    if ((await themeNow(page)) !== theme) {
      await page.evaluate((wanted) => {
        document.documentElement.setAttribute('data-theme', wanted);
      }, theme);
    }
  }
}

export async function setTheme(
  page: Page,
  theme: Theme,
  meant: readonly IntendedMotion[] = [],
  options: SettleOptions = {},
): Promise<void> {
  await applyTheme(page, theme);
  await settle(page, meant, options);
}

export async function captureLook(
  page: Page,
  dir: string,
  name: string,
  show?: Locator,
): Promise<void> {
  const size = page.viewportSize() ?? DESKTOP;
  const before: Theme = (await themeNow(page)) === 'dark' ? 'dark' : 'light';
  for (const [label, look] of [
    ['desktop', DESKTOP],
    ['phone', PHONE],
  ] as const) {
    await page.setViewportSize(look);
    for (const theme of ['light', 'dark'] as const) {
      await setTheme(page, theme);
      await show?.evaluate((el) => {
        el.scrollIntoView({ block: 'center' });
      });
      await page.screenshot({
        path: path.join(dir, `${name}-${label}-${theme}.jpg`),
        quality: 75,
      });
    }
  }
  await page.setViewportSize(size);
  await setTheme(page, before);
}
