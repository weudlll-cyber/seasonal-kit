/**
 * @file   src/testing/captureWindow.ts
 * @brief  The window `capture` takes a picture in: its size at its pixel ratio, and its root font (K362).
 *
 * Responsibility: `resize(page, size, height?)` sets the window's size at the size's pixel ratio: Playwright's
 *                 `setViewportSize` puts the context's ratio back, so a ratio other than 1 is set after it, by the
 *                 protocol (Chromium), through one session a page keeps (an emulation ends with the session that set it).
 *                 `setRootFont(page, px)` sets the root font and tells the page's own size logic (`sk-root-font`), as
 *                 the sweep does.
 * Depends on:     ../refit (the event's name), ./screens (the `Size` type), @playwright/test (types)
 * Used by:        ./capture
 * Source:         `resize` moved out of ./capture (K362), unchanged; `setRootFont` is the root-font step of its `settle`
 *                 with the px given by the call.
 */
import type { CDPSession, Page } from '@playwright/test';

import { ROOT_FONT_EVENT } from '../refit.js';
import type { Size } from './screens.js';

// The CDP session that holds a page's pixel ratio.
const sessions = new WeakMap<Page, Promise<CDPSession>>();

// A ratio of 1.5 is set after `setViewportSize`, by the protocol (Chromium); a size at 1 needs nothing.
export async function resize(page: Page, size: Size, height = size.height): Promise<void> {
  await page.setViewportSize({ width: size.width, height });
  const scale = size.scale ?? 1;
  const held = sessions.get(page);
  if (scale === 1 && held === undefined) return;
  const session = held ?? page.context().newCDPSession(page);
  sessions.set(page, session);
  await (
    await session
  ).send('Emulation.setDeviceMetricsOverride', {
    width: size.width,
    height,
    deviceScaleFactor: scale,
    mobile: false,
  });
}

// The root font in px, set on the page and told to it.
export function setRootFont(page: Page, px: number): Promise<void> {
  return page.evaluate(
    ({ event, size }) => {
      document.documentElement.style.fontSize = `${String(size)}px`;
      document.dispatchEvent(new CustomEvent(event, { detail: { fontSize: size } }));
    },
    { event: ROOT_FONT_EVENT, size: px },
  );
}
