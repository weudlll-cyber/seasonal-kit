/**
 * @file   showcase/dock-call.spec.ts
 * @brief  The shared call's view is kept across a change of theme and of layout, in a real browser
 *         (v0.47.0, BACKLOG 74).
 *
 * Responsibility: the dock of a website game frames the stand-in's call view (./shared.spec.ts
 *                 serves its page). A mark put into the frame's own document survives a switch of
 *                 the theme and a crossing of the phone breakpoint, both ways: the frame is never
 *                 loaded anew, so a listener keeps the sound; the view receives the `theme`
 *                 message and shows it (`data-sk-theme`); the address keeps its first theme; and
 *                 after the crossing the slot sits where the layout puts it, at the strip's right
 *                 end on a desktop and directly above the chat bar on a phone.
 * Depends on:     @playwright/test, ../src/testing/standInFrames, ./screens
 * Source:         new in the kit.
 * Spec:           Seasonal Entertainment docs/GAME-INTEGRATION.md §9, the `theme` message
 */
import type { Page } from '@playwright/test';

import { framePage } from '../src/testing/standInFrames.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const FRAME = '[data-testid="shared-call-frame"]';

async function open(page: Page): Promise<void> {
  await page.route('**/embed/call/shared?*', (route) =>
    route.fulfill({ contentType: 'text/html', body: framePage('call', null) }),
  );
  await page.setViewportSize({ width: 1536, height: 864 });
  await page.goto('/?theme=light&screen=shared');
  await settled(page);
}

// The page of the frame, once it is there.
const view = (page: Page) => page.frameLocator(FRAME).locator('body');

async function box(page: Page, selector: string) {
  const found = await page.locator(selector).boundingBox();
  if (found === null) throw new Error(`not drawn: ${selector}`);
  return found;
}

test('a change of theme and of layout keeps the call view and its sound', async ({ page }) => {
  await open(page);
  await view(page).locator('xpath=..').locator('p').waitFor({ state: 'attached' });
  // A live call, so the slot shows; then a mark only this document of the frame can carry.
  await view(page).evaluate(() => {
    const own = window as unknown as { say: (t: string, f: object) => void; kept?: boolean };
    own.say('ready', { call: 9, status: 'live', signedIn: true });
    own.kept = true;
  });
  await expect(page.getByTestId('shared-call-slot')).toBeVisible();
  const kept = () =>
    view(page).evaluate(() => (window as unknown as { kept?: boolean }).kept === true);
  const src = await page.locator(FRAME).getAttribute('src');
  expect(src).toMatch(/^\/embed\/call\/shared\?theme=(light|auto)$/);

  // The theme: the view is told, the address and the document stay.
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
  });
  await expect(page.frameLocator(FRAME).locator('html')).toHaveAttribute('data-sk-theme', 'dark');
  expect(await kept()).toBe(true);
  expect(await page.locator(FRAME).getAttribute('src')).toBe(src);
  const told = await view(page).evaluate(() =>
    (window as unknown as { received: { type: string; theme?: string }[] }).received.filter(
      (m) => m.type === 'theme',
    ),
  );
  expect(told).toEqual([expect.objectContaining({ type: 'theme', theme: 'dark' })]);
  // The stand-in follows it (v0.54.0): a dark ground, light text, and a label that says "dark".
  const frame = page.frameLocator(FRAME);
  await expect(frame.locator('html')).toHaveCSS('background-color', 'rgb(16, 26, 66)');
  await expect(frame.locator('html')).toHaveCSS('color', 'rgb(244, 246, 251)');
  await expect(frame.locator('p')).toHaveText(/theme dark$/);
  await expect(frame.locator('p')).not.toHaveText(/theme light/);

  // The layout, both ways: the same document, the slot where the layout puts it.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByTestId('chat-dock')).toHaveAttribute('data-sk-view', 'phone');
  expect(await kept()).toBe(true);
  const slot = await box(page, '[data-testid="shared-call-slot"]');
  const bar = await box(page, '[data-testid="chat-bar"]');
  expect(slot.y + slot.height).toBeLessThanOrEqual(bar.y + 0.5);
  expect(bar.y - slot.y - slot.height).toBeLessThan(16);

  await page.setViewportSize({ width: 1536, height: 864 });
  await expect(page.getByTestId('chat-dock')).toHaveAttribute('data-sk-view', 'desktop');
  expect(await kept()).toBe(true);
  const chat = await box(page, '.sk-chat-dock-body');
  const dock = await box(page, '[data-testid="chat-dock"]');
  const back = await box(page, '[data-testid="shared-call-slot"]');
  expect(chat.x + chat.width).toBeLessThanOrEqual(back.x);
  expect(back.x + back.width).toBeGreaterThan(dock.x + dock.width - 1);
});
