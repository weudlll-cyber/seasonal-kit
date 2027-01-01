/**
 * @file   showcase/screens.ts
 * @brief  Where the showcase's screens land, and the viewports and themes it is seen in.
 *
 * Responsibility: one list for the spec and the setup: the five viewports of the owner's
 *                 brief (three desktops, two phones), both themes, and showcase/screens/, which
 *                 is git-ignored and emptied before every run. `settled` waits until the web
 *                 fonts are in and the headers have been measured again with them (K79), so a
 *                 spec counts and measures the page as it stays. `seriousAxe` is the one axe reading
 *                 of the blocks' specs (serious and critical findings, as lines).
 * Source:         new in the kit.
 */
import { fileURLToPath } from 'node:url';

import { AxeBuilder } from '@axe-core/playwright';
import { expect, type JSHandle, type Page } from '@playwright/test';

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

// What axe finds as serious or critical under WCAG 2.2 AA, one line each ("rule: targets"); `within`
// limits it to one part of the page. An empty list is the proof the blocks' specs ask for.
export async function seriousAxe(page: Page, within?: string): Promise<string[]> {
  const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']);
  const found = await (within === undefined ? builder : builder.include(within)).analyze();
  return found.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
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

// A showcase screen in a window of `size` ({ width, height } or [width, height]) with the root font
// at `font` px, settled.
export async function openAt(
  page: Page,
  screen: string,
  size: { readonly width: number; readonly height: number } | readonly [number, number],
  font: number,
): Promise<void> {
  const [width, height] = 'width' in size ? [size.width, size.height] : size;
  await page.setViewportSize({ width, height });
  await page.goto(`/?theme=light&screen=${screen}`);
  await page.addStyleTag({ content: `html { font-size: ${String(font)}px; }` });
  await settled(page);
}

// The fit, then the box's new size once the bars have grown, then the fit again.
export async function settledFit(page: Page): Promise<void> {
  await settled(page);
  await settled(page);
}

// A fitted test screen of ./sweep (`?screen=<screen>`), its fit settled; with `font` the root font is
// set as the sweep sets it: the style, and the event a page's own size logic hears.
export async function openFitted(page: Page, screen = 'fitted', font?: number): Promise<void> {
  await page.goto(`/sweep/?screen=${screen}`);
  await page.getByTestId('fitted').waitFor();
  if (font !== undefined) {
    await page.evaluate((px) => {
      document.documentElement.style.fontSize = `${String(px)}px`;
      document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: px } }));
    }, font);
  }
  await settledFit(page);
}

// The nearest ancestor of the first element `selector` names that scrolls (overflow-y auto or
// scroll), as a handle; null where only the page does. A spec passes it on to `page.evaluate`.
export function scrollerOf(page: Page, selector: string): Promise<JSHandle<HTMLElement | null>> {
  return page.evaluateHandle((sel) => {
    let box = document.querySelector<HTMLElement>(sel)?.parentElement ?? null;
    while (
      box !== null &&
      box !== document.body &&
      !/auto|scroll/.test(getComputedStyle(box).overflowY)
    ) {
      box = box.parentElement;
    }
    return box === document.body ? null : box;
  }, selector);
}

// `SK_MEASURE=1`: the specs print what they measured, for a before and after (never in a normal
// run). A spec that has to do work only for the print asks `measuring()` first.
export const measuring = (): boolean => process.env['SK_MEASURE'] === '1';

export function report(what: string, seen: unknown): void {
  if (!measuring()) return;
  process.stdout.write(
    `MEASURE ${what} ${typeof seen === 'string' ? seen : JSON.stringify(seen)}\n`,
  );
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
