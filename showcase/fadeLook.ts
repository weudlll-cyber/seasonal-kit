/**
 * @file   showcase/fadeLook.ts
 * @brief  What the sign's fade does to an element, read in the page (v0.67.5, K246): the helpers of the fade specs.
 *
 * Responsibility: opens a showcase screen at the size the fade specs use, says whether the browser has scroll-driven
 *                 animations, and reads, for each element that matches a selector, its animation, its opacity and where
 *                 the text mask cuts it (`--sk-sign-cut`, in px from its top, and as a page y).
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (v0.67.5).
 */
import type { Locator, Page } from '@playwright/test';

import { settled } from './screens.js';

export async function open(page: Page, screen = 'scroll-box'): Promise<void> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto(`/?theme=light&screen=${screen}`);
  await settled(page);
}

// Whether this browser has scroll-driven animations: Firefox 157 has not, Chromium and WebKit have. Where it has not, the
// rule is not applied (@supports) and every row stays whole, as before v0.67.4.
export const drives = (page: Page): Promise<boolean> =>
  page.evaluate(() => CSS.supports('animation-timeline', 'view()'));

// What the browser shows of each element that matches `selector` inside `box`: its animation, its opacity and the
// height of what is clear from the element's top (the mask's cut, `--sk-sign-cut`, in px; the element's height where
// nothing cuts), and the page y of the cut.
export interface Look {
  readonly name: string;
  readonly opacity: number;
  readonly cut: number;
  readonly at: number;
  readonly height: number;
}

export const looks = (box: Locator, selector: string): Promise<Look[]> =>
  box.evaluate((el, query) => {
    const px = (raw: string, height: number): number => {
      const parts = /^calc\((-?[\d.]+)%\s*([+-])\s*([\d.]+)px\)$/.exec(raw);
      if (parts) {
        const sign = parts[2] === '-' ? -1 : 1;
        return (Number(parts[1]) / 100) * height + sign * Number(parts[3]);
      }
      return raw.endsWith('%') ? (Number.parseFloat(raw) / 100) * height : Number.parseFloat(raw);
    };
    return [...el.querySelectorAll(query)].map((node) => {
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      const cut = px(style.getPropertyValue('--sk-sign-cut').trim(), rect.height);
      return {
        name: style.animationName,
        opacity: Number.parseFloat(style.opacity),
        cut,
        at: rect.top + cut,
        height: rect.height,
      };
    });
  }, selector);

/** The port ends this far above the box's foot: the strip (22 px) and a margin of 12. */
export const FOOT = 34;
/** A cut at or under this leaves nothing clear (the fade is 20 px). */
export const GONE = -19.9;

/** The page y where the port ends in a box of 120 px (the fade specs' list), as the cut of a row there stands. */
export async function portEdge(box: Locator): Promise<number> {
  const rect = await box.boundingBox();
  if (rect === null) throw new Error('the box is not on the page');
  return rect.y + rect.height - FOOT;
}

/** The page y of an element's top. */
export async function topOf(element: Locator): Promise<number> {
  const rect = await element.boundingBox();
  if (rect === null) throw new Error('the element is not on the page');
  return rect.y;
}
