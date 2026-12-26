/**
 * @file   showcase/resultBox.spec.ts
 * @brief  The result's first part is as high as the box it scrolls in (v0.52.1, K138).
 *
 * Responsibility: on ./BoxedResults' `boxed-*` screens (a bar above, a padded scrolling box, a chat
 *                 below, the game's own `<main>` around the frame), at every sweep size and at 16 px
 *                 and 32 px, the first part is no taller than what the box has left for it, except
 *                 where its own floors (K138: head, the reveal's 4 rem, three real rows) need more,
 *                 which is the accepted scroll. On its `wrapped-*` screens (the frame wrapped in the
 *                 game's `<main>` inside the docked screen, no direct child of the docked main) that
 *                 limit is not asked: the frame has no box of the kit's to follow, and in the phone
 *                 view it is as high as its content and the page scrolls (K261). On both kinds nothing
 *                 of the part is cut and axe finds nothing. With the old rule put back (`height:
 *                 calc(100dvh - var(--sk-result-top))`, what css/frames.css had before v0.52.1) the
 *                 16 px cases fail: the part ends below its box (the last three tests).
 * Depends on:     @playwright/test, @axe-core/playwright, ./BoxedResults.tsx
 * Source:         new in the kit.
 */
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { SWEEP_SIZES } from '../src/testing/screens.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(
  page: Page,
  screen: string,
  size: { width: number; height: number },
  font: number,
) {
  await page.setViewportSize(size);
  await page.goto(`/?theme=light&screen=${screen}`);
  await page.addStyleTag({ content: `html { font-size: ${String(font)}px; }` });
  await settled(page);
}

// How far the first part ends below what its box has for it (negative: above it), and how tall it
// is with nothing but its own floors holding it up. The box is the nearest ancestor that scrolls.
const measure = (page: Page) =>
  page.evaluate(() => {
    const first = document.querySelector<HTMLElement>('.sk-result-first');
    if (first === null) throw new Error('the screen has no result');
    let box: HTMLElement | null = first.parentElement;
    while (box !== null && !/auto|scroll/.test(getComputedStyle(box).overflowY)) {
      box = box.parentElement;
    }
    const rect = first.getBoundingClientRect();
    const edge =
      box === null
        ? window.innerHeight
        : box.getBoundingClientRect().top +
          box.clientTop +
          box.clientHeight -
          Number.parseFloat(getComputedStyle(box).paddingBottom);
    // A list game's part is as tall as its content, bounded only where the result is narrower than
    // 42 rem (css/frames.css); a board game's always is.
    const result = first.closest<HTMLElement>('.sk-result');
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const bounded =
      result?.getAttribute('data-sk-layout') === 'board' || (result?.clientWidth ?? 0) <= 42 * rem;
    // The large-text rule of css/frames.css lets the first part grow with its content (an accepted
    // scroll): under 16 rem, under 21 rem over 340 px, or under 50 rem over 801 px. Since the phone
    // layout follows the root font (K167) a 32 px root font in a 1280 px window is a phone with it.
    const grows = (wide: number): boolean =>
      wide <= 16 * rem || (wide <= 21 * rem && wide > 340) || (wide <= 50 * rem && wide > 801);
    const was = first.style.height;
    first.style.setProperty('height', '0', 'important');
    const floors = first.getBoundingClientRect().height;
    first.style.height = was;
    return {
      bounded,
      grows: grows(result?.clientWidth ?? 0),
      hasBox: box !== null,
      over: rect.bottom - edge,
      room: edge - rect.top,
      height: rect.height,
      floors,
      cut: first.scrollHeight > first.clientHeight + 1,
    };
  });

// Each screen, and whether its first part follows a box of the kit's (a wrapped frame has none).
for (const [screen, followsBox] of [
  ['boxed-board', true],
  ['boxed-list', true],
  ['wrapped-board', false],
  ['wrapped-list', false],
] as const) {
  for (const size of SWEEP_SIZES) {
    for (const font of [16, 32]) {
      test(`the first part follows its box: ${screen} ${String(size.width)}x${String(size.height)} at ${String(font)} px`, async ({
        page,
      }) => {
        await open(page, screen, size, font);
        const seen = await measure(page);
        // Within its box, or as tall as its own floors need (the accepted scroll).
        // A wrapped frame has no box of the kit's to follow: in the phone view the page scrolls and the
        // part is as high as its content (K261), wider the game's own wrapper scrolls.
        if (followsBox && seen.bounded && !seen.grows) {
          expect(seen.hasBox).toBe(true);
          expect(seen.height).toBeLessThanOrEqual(Math.max(seen.room, seen.floors) + 1);
        }
        expect(seen.cut).toBe(false);
        const found = await new AxeBuilder({ page }).disableRules(['landmark-unique']).analyze();
        expect(found.violations).toEqual([]);
      });
    }
  }
}

// The same screens with the rule as it was: the first part keeps the window's height less the
// bar's allowance and ends below its box. These pass only because the old rule is wrong.
for (const [screen, size] of [
  ['boxed-board', { width: 390, height: 844 }],
  ['boxed-list', { width: 1280, height: 720 }],
  ['wrapped-board', { width: 390, height: 844 }],
] as const) {
  test(`the old rule ends below the box: ${screen} ${String(size.width)}x${String(size.height)} at 16 px`, async ({
    page,
  }) => {
    await open(page, screen, size, 16);
    await page.addStyleTag({
      content: `.sk-result-first, .sk-docked-main .sk-result-first { height: calc(100dvh - var(--sk-result-top)) !important; }`,
    });
    const seen = await measure(page);
    expect(seen.over).toBeGreaterThan(1);
  });
}
