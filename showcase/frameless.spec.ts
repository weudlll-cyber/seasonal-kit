/**
 * @file   showcase/frameless.spec.ts
 * @brief  The frameless result: no card, and the first three places still whole (v0.54.0, K144).
 *
 * Responsibility: on ./BoxedResults' `boxed-*` and `wrapped-*` screens with `&frameless=1`, at three
 *                 desktop sizes and a phone, in both themes: the first part, and "more" if any, have
 *                 no border, no ground and no radius; the first part is as high as it is with the
 *                 frame (K138, `useResultBox`); the first three places lie wholly inside the
 *                 placings box and the window; nothing of the part is cut.
 * Depends on:     @playwright/test, ./BoxedResults.tsx
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

const SIZES = [
  { width: 1366, height: 768 },
  { width: 1280, height: 720 },
  { width: 1920, height: 950 },
  { width: 390, height: 844 },
] as const;

interface Where {
  readonly screen: string;
  readonly size: { readonly width: number; readonly height: number };
  readonly theme: string;
}

async function open(page: Page, at: Where, frameless: boolean): Promise<void> {
  await page.setViewportSize(at.size);
  await page.goto(`/?theme=${at.theme}&screen=${at.screen}${frameless ? '&frameless=1' : ''}`);
  await settled(page);
}

// The first part's look and height, and where the first three places lie against their box.
const measure = (page: Page) =>
  page.evaluate(() => {
    const first = document.querySelector<HTMLElement>('.sk-result-first');
    const places = document.querySelector<HTMLElement>('.sk-result-places');
    if (first === null || places === null) throw new Error('the screen has no result');
    const style = getComputedStyle(first);
    const box = places.getBoundingClientRect();
    const rows = [...places.querySelectorAll('li')].slice(0, 3);
    return {
      border: style.borderTopWidth,
      ground: style.backgroundColor,
      radius: style.borderTopLeftRadius,
      paddingInline: style.paddingLeft,
      height: first.getBoundingClientRect().height,
      cut: first.scrollHeight > first.clientHeight + 1,
      wholeRows: rows.filter((li) => {
        const r = li.getBoundingClientRect();
        return (
          r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5 && r.bottom <= window.innerHeight
        );
      }).length,
    };
  });

for (const theme of ['light', 'dark']) {
  for (const screen of ['boxed-board', 'boxed-list', 'wrapped-list']) {
    for (const size of SIZES) {
      test(`frameless: ${screen} ${String(size.width)}x${String(size.height)}, ${theme}`, async ({
        page,
      }) => {
        await open(page, { screen, size, theme }, false);
        const framed = await measure(page);
        expect(framed.border).toBe('1px');
        await open(page, { screen, size, theme }, true);
        const bare = await measure(page);
        expect([bare.border, bare.radius, bare.paddingInline]).toEqual(['0px', '0px', '0px']);
        expect(bare.ground).toMatch(/rgba\(0, 0, 0, 0\)$/);
        // Never taller than with the frame (a board's part keeps the box's height, K138; a list's
        // text has more width and wraps no more).
        expect(bare.height).toBeLessThanOrEqual(framed.height + 1);
        expect(bare.cut).toBe(false);
        // The first three places are as whole as with the frame (a scroll is the accepted floor).
        expect(bare.wholeRows).toBe(framed.wholeRows);
      });
    }
  }
}
