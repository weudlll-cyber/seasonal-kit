/**
 * @file   showcase/focusRing.spec.ts
 * @brief  A scroll box the kit made a Tab stop has the kit's focus ring on keyboard focus, none on a click (K291).
 *
 * Responsibility: on `?screen=foot`, the scrolling box `#own-end` (a `useScrollTabStop` box) is reached by the Tab key
 *                 and then has a 1 px ring of `--sk-focus-ring` inside its edge (`outline-offset: -1px`); focused by a
 *                 click it has no outline at all. A game draws no ring of its own for it (ADOPT-v0.68.0.md).
 * Source:         new in the kit (v0.68.0); the rule is the owner decision of 2026-12-06 that Bingo's own ring recorded.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';

const outline = (page: Page): Promise<Record<string, string>> =>
  page.locator('#own-end').evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      style: style.outlineStyle,
      width: style.outlineWidth,
      offset: style.outlineOffset,
      color: style.outlineColor,
      // `--sk-focus-ring` as the browser resolves it to a colour.
      ring: ((probe) => {
        probe.style.color = 'var(--sk-focus-ring)';
        document.body.append(probe);
        const resolved = getComputedStyle(probe).color;
        probe.remove();
        return resolved;
      })(document.createElement('span')),
    };
  });

test.describe('the ring of a kit scroll box (K291)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/?screen=foot&theme=light');
  });

  test('has a 1 px ring inside its edge on keyboard focus', async ({ page }) => {
    await expect(page.locator('#own-end')).toHaveAttribute('data-sk-scroll-stop', '');
    // The Tab key from the top of the page until the box has the focus.
    for (let i = 0; i < 80; i += 1) {
      await page.keyboard.press('Tab');
      if (await page.locator('#own-end').evaluate((el) => el === document.activeElement)) break;
    }
    await expect(page.locator('#own-end')).toBeFocused();
    const ring = await outline(page);
    expect([ring['style'], ring['width'], ring['offset']]).toEqual(['solid', '1px', '-1px']);
    expect(ring['color']).toBe(ring['ring']);
  });

  test('has no ring when a click focused it', async ({ page }) => {
    await page.locator('#own-end').click({ position: { x: 20, y: 20 } });
    await expect(page.locator('#own-end')).toBeFocused();
    expect((await outline(page))['style']).toBe('none');
  });
});
