/**
 * @file   showcase/scroll-box.spec.ts
 * @brief  The kit's "More below" sign in a real browser (v0.47.0, K135).
 *
 * Responsibility: on ./ScrollScreen's boxes with the real stylesheet and tokens: a long list shows
 *                 the sign and a short one does not; the sign is a sticky, full-width fade (since
 *                 v0.54.0, K143: clear to the page's colour, no band, no border, words 4.5:1 or more
 *                 in both themes) at the bottom edge, empty for a screen reader, and takes no room (the box scrolls
 *                 as far with it as without it); at the end of the list it goes; and the probe and
 *                 the sweep's floors give the same counts with the sign as without it, because they
 *                 know it covers no row.
 * Depends on:     @playwright/test, ../src/testing/probe, ./screens
 * Source:         seasonal-bingo-royale e2e/scrollSign.spec.ts at 829864a, for the kit's sign.
 */
import { expect, test, type Page } from '@playwright/test';

import { probe, wholeCount } from '../src/testing/probe.js';
import { settled } from './screens.js';

async function open(page: Page): Promise<void> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/?theme=light&screen=scroll-box');
  await settled(page);
}

// The long box's sign as the style gives it, and the box's own size.
const sign = (page: Page) =>
  page.locator('#long').evaluate((box) => {
    const s = getComputedStyle(box, '::after');
    return {
      content: s.content,
      position: s.position,
      bottom: s.bottom,
      width: Number.parseFloat(s.width),
      client: box.clientWidth,
      ground: s.backgroundColor,
      fade: s.backgroundImage,
      border: s.borderTopWidth,
      colour: s.color,
      events: s.pointerEvents,
      scrollHeight: box.scrollHeight,
    };
  });

test('a long list shows the sign, a short one does not', async ({ page }) => {
  await open(page);
  await expect(page.locator('#long')).toHaveAttribute('data-sk-more', 'true');
  await expect(page.locator('#short')).toHaveAttribute('data-sk-more', 'false');
  expect((await sign(page)).content).toContain('More below');
  const short = await page
    .locator('#short')
    .evaluate((box) => getComputedStyle(box, '::after').content);
  expect(['none', 'normal', '']).toContain(short);
  // For a screen reader the box says it; the sign itself has an empty alternative.
  await expect(page.locator('#long')).toHaveAttribute('aria-describedby', /.+/);
  await expect(page.locator('#short')).not.toHaveAttribute('aria-describedby', /.+/);
});

test('the sign is a full-width fade, no band, at the bottom edge and takes no room', async ({
  page,
}) => {
  await open(page);
  const withSign = await sign(page);
  expect([withSign.position, withSign.bottom, withSign.events]).toEqual(['sticky', '0px', 'none']);
  expect(withSign.width).toBe(withSign.client);
  // A fade from clear to the page's colour: no ground of its own, no border (K143).
  expect(withSign.fade).toMatch(/^linear-gradient\(.*(rgba\(0, 0, 0, 0\)|transparent)/);
  expect(withSign.ground).toMatch(/rgba\(0, 0, 0, 0\)$/);
  expect(withSign.border).toBe('0px');
  // The same content height without it.
  await page.locator('#long').evaluate((box) => {
    box.setAttribute('data-sk-more', 'false');
  });
  expect((await sign(page)).scrollHeight).toBe(withSign.scrollHeight);
});

test('at the end of the list the sign goes', async ({ page }) => {
  await open(page);
  await page.locator('#long').evaluate((box) => {
    box.scrollTop = box.scrollHeight;
  });
  await expect(page.locator('#long')).toHaveAttribute('data-sk-more', 'false');
  expect((await sign(page)).content).not.toContain('More below');
});

test('the probe and the floors give the same counts with the sign and without it', async ({
  page,
}) => {
  await open(page);
  // Five rows of the long list stand in its 120 px; the sign's strip lies over the last one.
  const withSign = { rows: await wholeCount(page, '#long .row'), probe: await probe(page) };
  await page.locator('#long').evaluate((box) => {
    box.setAttribute('data-sk-more', 'false');
  });
  const without = { rows: await wholeCount(page, '#long .row'), probe: await probe(page) };
  expect(withSign.rows).toBe(5);
  expect(withSign).toEqual(without);
});

test('the strip has a line of its own: the last row scrolls clear above it, and nothing jumps when it goes', async ({
  page,
}) => {
  await open(page);
  const box = page.locator('#long');
  await expect(box).toHaveAttribute('data-sk-scrolls', 'true');
  await expect(page.locator('#short')).toHaveAttribute('data-sk-scrolls', 'false');
  const seen = await box.evaluate((el) => {
    const line = Number.parseFloat(getComputedStyle(el, '::after').height);
    const rows = [...el.querySelectorAll('.row')];
    el.scrollTop = el.scrollHeight;
    const last = rows[rows.length - 1]?.getBoundingClientRect().bottom ?? 0;
    return {
      line,
      gap: el.getBoundingClientRect().bottom - last,
      more: el.dataset['skMore'],
      height: el.scrollHeight,
    };
  });
  // At the end the last row stands a whole line above the box's bottom edge; the sign is gone but the line stays.
  expect(seen.line).toBeGreaterThan(20);
  expect(seen.gap).toBeGreaterThanOrEqual(seen.line - 1);
  await expect(box).toHaveAttribute('data-sk-more', 'false');
  expect(await box.evaluate((el) => el.scrollHeight)).toBe(seen.height);
});

test('a box with only a limit and content a little over it settles: no ResizeObserver notice, no size that changes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const w = window as unknown as { skLoops: number };
    w.skLoops = 0;
    window.addEventListener('error', (e) => {
      if (e.message.includes('ResizeObserver')) w.skLoops += 1;
    });
  });
  await open(page);
  const heights = await page.locator('#near').evaluate(
    (el) =>
      new Promise<number[]>((done) => {
        const seen: number[] = [];
        const tick = (): void => {
          seen.push(el.clientHeight);
          if (seen.length < 30) setTimeout(tick, 100);
          else done(seen);
        };
        tick();
      }),
  );
  expect(new Set(heights).size).toBe(1);
  expect(await page.evaluate(() => (window as unknown as { skLoops: number }).skLoops)).toBe(0);
});

test('a window that gives the box room long after the line came on takes the line off (v0.60.4)', async ({
  page,
}) => {
  await open(page);
  const box = page.locator('#long');
  // The rows' own height, the strip's line not counted; the box 10 px below it, then 1 px above it: a growth
  // of less than the line that is the window's, not the line's.
  const rows = await box.evaluate(
    (el) => el.scrollHeight - Number.parseFloat(getComputedStyle(el, '::after').height),
  );
  await box.evaluate((el, h) => (el.style.height = `${String(h)}px`), rows - 10);
  await expect(box).toHaveAttribute('data-sk-scrolls', 'true');
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await box.evaluate((el, h) => (el.style.height = `${String(h)}px`), rows + 1);
  await expect(box).toHaveAttribute('data-sk-scrolls', 'false');
});

// WCAG relative luminance of a computed `rgb(r, g, b)` colour.
function luminance(rgb: string): number {
  const parts = (/rgba?\((\d+), (\d+), (\d+)/.exec(rgb) ?? []).slice(1).map(Number);
  const [r = 0, g = 0, b = 0] = parts.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const theme of ['light', 'dark']) {
  test(`the words of the fade are 4.5:1 or more on the colour it ends in, ${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto(`/?theme=${theme}&screen=scroll-box`);
    await settled(page);
    const seen = await sign(page);
    // The fade's end colour: the last colour of the gradient, opaque from 45 % down.
    const ends = [...seen.fade.matchAll(/rgb\(\d+, \d+, \d+\)/g)].map((m) => m[0]);
    const end = ends.at(-1) ?? '';
    expect(end).not.toBe('');
    const [hi, lo] = [luminance(seen.colour), luminance(end)].sort((a, b) => b - a);
    expect(((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
}
