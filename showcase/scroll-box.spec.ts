/**
 * @file   showcase/scroll-box.spec.ts
 * @brief  The kit's "More below" sign in a real browser (v0.47.0, K135).
 *
 * Responsibility: on ./ScrollScreen's boxes with the real stylesheet and tokens: a long list shows
 *                 the sign and a short one does not; the sign is a sticky, opaque, full-width strip
 *                 at the bottom edge, empty for a screen reader, and takes no room (the box scrolls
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

test('the sign is an opaque full-width strip at the bottom edge and takes no room', async ({
  page,
}) => {
  await open(page);
  const withSign = await sign(page);
  expect([withSign.position, withSign.bottom, withSign.events]).toEqual(['sticky', '0px', 'none']);
  expect(withSign.width).toBe(withSign.client);
  expect(withSign.ground).not.toMatch(/rgba\(.*, 0\)$/);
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
