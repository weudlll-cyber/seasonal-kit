/**
 * @file   showcase/scroll-box-content.spec.ts
 * @brief  What makes the "More below" sign show, and what hides the text under it, in a real browser (v0.67.2).
 *
 * Responsibility: on ./ScrollScreen's boxes with the real stylesheet: padding, a margin and an empty band below
 *                 the last row are no "more" (K227), a row the edge cuts is; the blur that hides the text under the
 *                 words is `::before`, a layer that reaches past the box's edge and shows only the strip (K226), and
 *                 the words' own element keeps its size.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (v0.67.2).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { compareImages } from '../src/testing/compareImages.js';
import { settled } from './screens.js';

async function open(page: Page): Promise<void> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/?theme=light&screen=scroll-box');
  await settled(page);
}

test('padding, a margin and an empty band below the last row are no "more" (K227); a cut row is', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/?theme=light&screen=scroll-box-padded');
  await settled(page);
  // #padded scrolls (its content is 22 px over its height) and has only padding and an empty band below its rows.
  await expect(page.locator('#padded')).toHaveAttribute('data-sk-scrolls', 'true');
  await expect(page.locator('#padded')).toHaveAttribute('data-sk-more', 'false');
  await expect(page.locator('#cut')).toHaveAttribute('data-sk-more', 'true');
});

test('the blur layer reaches past the strip and shows only the strip (K226)', async ({ page }) => {
  await open(page);
  const seen = await page.locator('#long').evaluate((box) => {
    const layer = getComputedStyle(box, '::before');
    const words = getComputedStyle(box, '::after');
    const strip = Number.parseFloat(
      getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height'),
    );
    return {
      blur: layer.backdropFilter,
      mask: layer.maskImage,
      events: layer.pointerEvents,
      position: layer.position,
      reach: Number.parseFloat(layer.height) - strip,
      wordsBlur: words.backdropFilter,
      wordsHeight: Number.parseFloat(words.height) - strip,
    };
  });
  expect(seen.blur).toContain('blur(12px)');
  // Clear 14 px into the layer, whole 12 px later, where the strip's top is (K235): a half row is wiped, not ghosted.
  expect(seen.mask).toContain('rgba(0, 0, 0, 0) 14px, rgb(0, 0, 0) 26px');
  expect([seen.events, seen.position]).toEqual(['none', 'fixed']);
  // 24 px above the strip and 8 px below the box's edge (K234).
  expect(seen.reach).toBe(32);
  expect(seen.wordsBlur).toBe('none');
  expect(Math.abs(seen.wordsHeight)).toBeLessThanOrEqual(1);
});

test('where the sign is gone the layer is too', async ({ page }) => {
  await open(page);
  await page.locator('#long').evaluate((box) => {
    box.scrollTop = box.scrollHeight;
  });
  await expect(page.locator('#long')).toHaveAttribute('data-sk-more', 'false');
  const content = await page
    .locator('#long')
    .evaluate((box) => getComputedStyle(box, '::before').content);
  expect(['none', 'normal', '']).toContain(content);
});

// WCAG contrast of two computed `rgb(…)` colours.
const channel = (v: number): number =>
  v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
const luminance = (css: string): number => {
  const [r = 0, g = 0, b = 0] = (css.match(/[\d.]+/g) ?? []).map(Number);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
const ratio = (a: string, b: string): number => {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('a dark ground keeps its text 4.5:1 and its marks 3:1 in the light theme (K232)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/?theme=light&screen=scroll-box-padded');
  await settled(page);
  const read = await page.evaluate(() => {
    const style = (sel: string): CSSStyleDeclaration =>
      getComputedStyle(document.querySelector(sel) as HTMLElement);
    return {
      ground: style('#night').backgroundColor,
      text: style('#night p').color,
      muted: style('#night-muted').color,
      mark: style('#night-mark').borderTopColor,
    };
  });
  expect(ratio(read.text, read.ground)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(read.muted, read.ground)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(read.mark, read.ground)).toBeGreaterThanOrEqual(3);
});

test('a row with a stacking of its own is hidden under the sign like any other (K226)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/?theme=light&screen=scroll-box-padded');
  await settled(page);
  // The left of each sign strip, where the cut row's text stands and the words do not.
  const strip = async (id: string): Promise<Buffer> => {
    const box = await page.locator(id).boundingBox();
    if (box === null) throw new Error(`${id} is not drawn`);
    return page.screenshot({
      clip: { x: box.x + 2, y: box.y + box.height - 22, width: 80, height: 22 },
    });
  };
  const [plain, lifted] = [await strip('#cut'), await strip('#lifted')];
  expect(compareImages(plain, lifted).changed).toBe(false);
});
