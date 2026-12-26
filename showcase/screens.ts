/**
 * @file   showcase/screens.ts
 * @brief  Where the showcase's screens land, and the viewports and themes it is seen in.
 *
 * Responsibility: one list for the spec and the setup: the five viewports of the owner's
 *                 brief (three desktops, two phones), both themes, and showcase/screens/, which
 *                 is git-ignored and emptied before every run. `settled` waits until the web
 *                 fonts are in and the headers have been measured again with them (K79), so a
 *                 spec counts and measures the page as it stays.
 * Source:         new in the kit.
 */
import { fileURLToPath } from 'node:url';

import { expect, type Page } from '@playwright/test';

export const SCREENS = fileURLToPath(new URL('screens/', import.meta.url));

export const VIEWPORTS = [
  { name: 'desktop-1280x720', width: 1280, height: 720 },
  { name: 'desktop-1536x768', width: 1536, height: 768 },
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
  { name: 'phone-375x667', width: 375, height: 667 },
  { name: 'phone-390x844', width: 390, height: 844 },
] as const;

export const THEMES = ['light', 'dark'] as const;

// Fonts loaded, then two frames: the render that follows them and its paint.
export async function settled(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((done) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          done();
        });
      });
    });
  });
}

// The text floor in px as the page resolves it (`--sk-floor-text`, which follows the reader's root
// font), read through a probe element as the page's own text would be.
export function floorPx(page: Page): Promise<number> {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.fontSize = 'var(--sk-floor-text)';
    document.body.append(probe);
    const px = Number.parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    return px;
  });
}

// A reading of the page once it holds still. A fitted screen can still change the bars' scale after
// `settled` (a second fitting follows the first by up to 300 ms), so what is compared with a later
// reading is read only once it has stopped moving.
export async function steady<T>(page: Page, read: () => Promise<T>): Promise<T> {
  let last = await read();
  await expect
    .poll(async () => {
      await page.waitForTimeout(400);
      const now = await read();
      const same = JSON.stringify(now) === JSON.stringify(last);
      last = now;
      return same;
    })
    .toBe(true);
  return last;
}

// The start card in the dock, then the result in it.
export const SCREENS_SHOWN = ['start', 'result'] as const;
