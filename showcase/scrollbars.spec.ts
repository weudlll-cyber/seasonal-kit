/**
 * @file   showcase/scrollbars.spec.ts
 * @brief  A scrollbar inside a kit scroll box shows only when it is needed (v0.53.0, K141).
 *
 * Responsibility: at every sweep size and in both themes, on ./ScrollScreen's `.sk-scroll-box` and
 *                 on the result's reveal and placings boxes: at rest the scrollbar's colours are
 *                 transparent; with the pointer over the box, with keyboard focus inside it and
 *                 while it is being scrolled (`data-sk-scrolling`, gone again after a moment) they
 *                 are the muted text colour on the second surface; moving the pointer away hides it
 *                 again. On a touch device (coarse pointer, no hover) nothing changes: the
 *                 browser's own scrollbar colours stay. The scrollbar is read from the computed
 *                 `scrollbar-color` (the headless browser draws no scrollbar to look at); the
 *                 contrast of thumb and track is tests/contrast.test.ts.
 * Depends on:     @playwright/test, ../src/testing/screens, ./screens
 * Source:         new in the kit.
 */
import type { Locator, Page } from '@playwright/test';

import { SWEEP_SIZES } from '../src/testing/screens.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const BOXES = ['#long', '.sk-result-reveal', '.sk-result-places'] as const;
const IDLE = 'rgba(0, 0, 0, 0) rgba(0, 0, 0, 0)';

const colours = (box: Locator): Promise<string> =>
  box.evaluate((el) => getComputedStyle(el).getPropertyValue('scrollbar-color'));

// The two colours the scrollbar shows in: the muted text colour on the second surface, resolved.
async function shown(page: Page): Promise<string> {
  return page.evaluate(() => {
    const probe = document.createElement('i');
    document.body.append(probe);
    const resolve = (token: string): string => {
      probe.style.color = `var(${token})`;
      return getComputedStyle(probe).color;
    };
    const both = `${resolve('--sk-color-text-muted')} ${resolve('--sk-color-surface-2')}`;
    probe.remove();
    return both;
  });
}

// The pointer goes to a corner of the window that none of the boxes is in.
async function away(page: Page, selectors: readonly string[]): Promise<void> {
  const size = page.viewportSize() ?? { width: 800, height: 600 };
  const corners = [
    [1, 1],
    [size.width - 2, 1],
    [1, size.height - 2],
    [size.width - 2, size.height - 2],
  ] as const;
  const rects = await page.evaluate(
    (list) =>
      list.flatMap((s) =>
        [...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect().toJSON() as DOMRect),
      ),
    [...selectors],
  );
  const free = corners.find(([x, y]) =>
    rects.every((r) => x < r.left || x > r.right || y < r.top || y > r.bottom),
  );
  await page.mouse.move(...(free ?? corners[0]));
}

async function open(page: Page, screen: string, theme: string): Promise<void> {
  await page.goto(`/?theme=${theme}&screen=${screen}`);
  await settled(page);
  await away(page, BOXES);
}

for (const theme of ['light', 'dark']) {
  for (const size of SWEEP_SIZES) {
    test(`a ScrollBox shows its scrollbar only when needed: ${String(size.width)}x${String(size.height)}, ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await open(page, 'scroll-box', theme);
      const box = page.locator('#long');
      const on = await shown(page);
      expect(await colours(box)).toBe(IDLE);
      // The pointer over it.
      await box.hover();
      expect(await colours(box)).toBe(on);
      await away(page, BOXES);
      expect(await colours(box)).toBe(IDLE);
      // Keyboard focus inside it.
      await box.evaluate((el) => {
        el.tabIndex = 0;
        el.focus();
      });
      expect(await colours(box)).toBe(on);
      await box.evaluate((el) => {
        el.blur();
      });
      expect(await colours(box)).toBe(IDLE);
      // Being scrolled: the mark is there for a moment, then gone, and the scrollbar with it.
      await box.evaluate((el) => {
        el.scrollTop = 30;
      });
      await expect(box).toHaveAttribute('data-sk-scrolling', 'true');
      expect(await colours(box)).toBe(on);
      await expect(box).not.toHaveAttribute('data-sk-scrolling', 'true');
      expect(await colours(box)).toBe(IDLE);
    });

    test(`the result's boxes follow the same rule: ${String(size.width)}x${String(size.height)}, ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await open(page, 'boxed-board', theme);
      const on = await shown(page);
      for (const selector of BOXES.slice(1)) {
        const box = page.locator(selector).first();
        expect(await colours(box)).toBe(IDLE);
        await box.hover({ force: true });
        expect(await colours(box)).toBe(on);
        await away(page, BOXES);
        expect(await colours(box)).toBe(IDLE);
        await box.evaluate((el) => {
          el.scrollTop = 1;
          el.dispatchEvent(new Event('scroll'));
        });
        // These boxes are marked by useScrollTabStop, which listens to the scroll.
        await expect(box).toHaveAttribute('data-sk-scrolling', 'true');
        await expect(box).not.toHaveAttribute('data-sk-scrolling', 'true');
      }
    });
  }
}

test.describe('on a touch device', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('nothing changes: the browser’s own scrollbar colours stay', async ({ page }) => {
    await page.goto('/?theme=light&screen=scroll-box');
    await settled(page);
    expect(
      await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches),
    ).toBe(false);
    expect(await colours(page.locator('#long'))).toBe('auto');
  });
});
