/**
 * @file   showcase/fitGuarantee.spec.ts
 * @brief  The fit's guarantee, proved once in the kit for every game (K168, v0.60.0).
 *
 * Responsibility: on ./sweep's fitted test screen (`?screen=fitted`, designed for 1280x720, its text
 *                 at the kit's tokens; ./sweep/Fitted.tsx) at the default font:
 *                 - the kit's five check sizes, 12 seeded random landscape windows between 1024x600
 *                   and 2560x1440, 1280x630 and 1279x663 at devicePixelRatio 1.5, and 1280x720 at a
 *                   browser zoom of 125 % (the window of 1024x576 CSS px at 1.25) show no scrollbar
 *                   on the page or the screen, no content over its box by one pixel, no clipped or
 *                   cut content, no text under 14 px, and the docked strip within 100 and 190 px.
 *                   The two phone sizes of the five scroll by design (the phone layout): there only
 *                   the page's scrollbar, cut content and text size are checked;
 *                 - root fonts of 24 and 32 px at 1280x720 are the phone layout and nothing is cut;
 *                 - a window under 1024x600 (800x500) makes the screen scroll as a whole
 *                   (`data-sk-fit="scroll"`), whatever `overflow` the game's box had, with the
 *                   screen reachable to its last part.
 *                 It is long, so it runs in the sweep workflow and nightly, not in a pull request's
 *                 `showcase` job (playwright.config.ts leaves it out unless `SK_FIT_PROOF` is set;
 *                 `pnpm fit-proof` needs it set in the environment, as the workflow does).
 * Depends on:     @playwright/test, ../src/testing, ./screens
 * Source:         new in the kit (owner decision of 2026-12-09, K168).
 */
import type { Page } from '@playwright/test';

import { probe } from '../src/testing/index.js';
import { SWEEP_SIZES } from '../src/testing/screens.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

interface Window {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly scale?: number;
}

// A small seeded generator (mulberry32), so a failing window is the same every night.
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Landscape desktop windows: a portrait one is the phone layout, where a screen may scroll.
function randomWindows(count: number): Window[] {
  const next = seeded(168);
  return Array.from({ length: count }, (_, i) => {
    const width = 1024 + Math.floor(next() * (2560 - 1024 + 1));
    const top = Math.min(1440, width - 1);
    const height = 600 + Math.floor(next() * (top - 600 + 1));
    return { name: `random ${String(i + 1)}: ${String(width)}x${String(height)}`, width, height };
  });
}

const CHECK_SIZES: Window[] = SWEEP_SIZES.map((s) => ({
  name: `check size ${String(s.width)}x${String(s.height)}`,
  ...s,
}));

const DESKTOP_WINDOWS: Window[] = [
  ...CHECK_SIZES,
  ...randomWindows(12),
  { name: '1920x1080 laptop at 150 %', width: 1280, height: 630, scale: 1.5 },
  { name: '1920x1200 screen at 150 %', width: 1279, height: 663, scale: 1.5 },
  // Browser zoom 125 % of a 1280x720 window: 1024x576 CSS px at a pixel ratio of 1.25.
  { name: '1280x720 at browser zoom 125 %', width: 1024, height: 576, scale: 1.25 },
];

async function open(page: Page): Promise<void> {
  await page.goto('/sweep/?screen=fitted');
  await page.getByTestId('fitted').waitFor();
  // The fit, then the box's new size once the bars have grown, then the fit again.
  await settled(page);
  await settled(page);
}

async function setRoot(page: Page, px: number): Promise<void> {
  await page.evaluate((size) => {
    document.documentElement.style.fontSize = `${String(size)}px`;
    document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: size } }));
  }, px);
  await settled(page);
  await settled(page);
}

interface Seen {
  readonly pageOver: number;
  readonly boxOver: number;
  readonly scrollbar: number;
  readonly mark: string | null;
  readonly small: string[];
  readonly strip: number;
  readonly view: string | null;
}

// Every number in CSS px, in the page: the overflow of the page and of the screen's box on both
// axes (0 means none), the scrollbar's width, the fit's mark, text under 14 px, the strip's height.
const measureIn = (page: Page): Promise<Seen> =>
  page.evaluate(() => {
    const page = document.scrollingElement ?? document.documentElement;
    const box = document.querySelector<HTMLElement>('.sweep-box');
    const fitted = document.querySelector('[data-testid="fitted"]');
    const strip = document.querySelector('.sk-chat-dock-row');
    const small: string[] = [];
    for (const el of document.body.querySelectorAll('*')) {
      const own = [...el.childNodes].some(
        (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '',
      );
      if (!own || !el.checkVisibility()) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 14) small.push(`${el.tagName.toLowerCase()} ${String(size)}px`);
    }
    return {
      pageOver: Math.max(
        page.scrollHeight - page.clientHeight,
        page.scrollWidth - page.clientWidth,
      ),
      boxOver:
        box === null
          ? -1
          : Math.max(box.scrollHeight - box.clientHeight, box.scrollWidth - box.clientWidth),
      scrollbar: box === null ? -1 : box.offsetWidth - box.clientWidth - 2 * box.clientLeft,
      mark: fitted?.getAttribute('data-sk-fit') ?? null,
      small,
      strip: strip?.getBoundingClientRect().height ?? 0,
      view: document.documentElement.getAttribute('data-sk-view'),
    };
  });

// What the probe finds wrong with the page as it is: nothing may be cut or outside.
async function nothingCut(page: Page): Promise<void> {
  const found = await probe(page);
  expect({
    hScroll: found.hScroll,
    outside: found.outside,
    cut: found.cut,
    clippedFits: found.clippedFits,
  }).toEqual({ hScroll: false, outside: [], cut: [], clippedFits: [] });
}

test.describe('a screen meant to fit fits, at the default font', () => {
  for (const w of DESKTOP_WINDOWS) {
    test.describe(w.name, () => {
      test.use({ viewport: { width: w.width, height: w.height }, deviceScaleFactor: w.scale ?? 1 });

      test('shows everything in one view', async ({ page }) => {
        await open(page);
        const seen = await measureIn(page);
        const phone = seen.view === 'phone';
        expect(seen.pageOver).toBeLessThanOrEqual(0);
        expect(seen.small).toEqual([]);
        await nothingCut(page);
        if (phone) return;
        // Not one pixel over, no scrollbar, and the strip where the owner keeps it.
        expect(seen.mark).toBe('fit');
        expect(seen.boxOver).toBeLessThanOrEqual(0);
        expect(seen.scrollbar).toBe(0);
        expect(seen.strip).toBeGreaterThanOrEqual(100);
        expect(seen.strip).toBeLessThanOrEqual(190);
        expect((await probe(page)).fitScrolls).toEqual([]);
      });
    });
  }
});

// The app header grows with the page's fit as the game bar does (v0.60.1): body text at the default
// size where the fit is 1 or less, larger (up to the lead token) where it is above 1.
test.describe('the app header and the game bar grow together', () => {
  const fonts = (page: Page): Promise<{ header: number; bar: number }> =>
    page.evaluate(() => ({
      header: parseFloat(
        getComputedStyle(document.querySelector('.sk-header') as Element).fontSize,
      ),
      bar: parseFloat(getComputedStyle(document.querySelector('.sk-game-bar') as Element).fontSize),
    }));

  test.describe('1920x1080', () => {
    test.use({ viewport: { width: 1920, height: 1080 } });

    test('are both scaled', async ({ page }) => {
      await open(page);
      const seen = await fonts(page);
      expect(seen.header).toBeGreaterThan(16.5);
      expect(seen.bar).toBeGreaterThan(14.5);
    });
  });

  test.describe('800x500, where the screen scrolls at scale 1', () => {
    test.use({ viewport: { width: 800, height: 500 } });

    test('keep their sizes', async ({ page }) => {
      await open(page);
      const seen = await fonts(page);
      expect(seen.header).toBe(16);
      expect(seen.bar).toBe(14);
    });
  });
});

test.describe('1280x720 at a larger root font', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  for (const font of [24, 32]) {
    test(`is the phone layout at ${String(font)} px and nothing is cut`, async ({ page }) => {
      await open(page);
      await setRoot(page, font);
      const seen = await measureIn(page);
      expect(seen.view).toBe('phone');
      expect(seen.pageOver).toBeLessThanOrEqual(0);
      // Text is never under the floor, which a larger root font only raises.
      expect(seen.small).toEqual([]);
      await nothingCut(page);
      // A screen still over its box scrolls as a whole, and is marked so.
      if (seen.boxOver > 0) expect(seen.mark).toBe('scroll');
    });
  }
});

test.describe('a window under 1024x600', () => {
  test.use({ viewport: { width: 800, height: 500 } });

  test('scrolls as a whole, whatever overflow the game gave its box, and nothing is cut', async ({
    page,
  }) => {
    await open(page);
    const seen = await measureIn(page);
    expect(seen.mark).toBe('scroll');
    expect(seen.pageOver).toBeLessThanOrEqual(0);
    const box = page.locator('.sweep-box');
    // The game's box says `overflow: hidden`; the kit's rule makes it scroll.
    await expect(box).toHaveCSS('overflow-y', 'auto');
    await expect(box).toHaveClass(/sk-scroll-box/);
    expect(seen.boxOver).toBeGreaterThan(0);
    // Reachable to the end: the last part is whole in the box once it is scrolled to.
    await box.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    const last = page.getByRole('button', { name: 'Join' }).last();
    const [inner, edge] = await Promise.all([
      last.evaluate((el) => el.getBoundingClientRect().bottom),
      box.evaluate((el) => el.getBoundingClientRect().bottom),
    ]);
    expect(inner).toBeLessThanOrEqual(edge + 1);
    // No part of it is below the window.
    expect((await probe(page)).hScroll).toBe(false);
  });
});
