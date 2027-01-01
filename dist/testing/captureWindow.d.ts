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
import type { Page } from '@playwright/test';
import type { Size } from './screens.js';
export declare function resize(page: Page, size: Size, height?: number): Promise<void>;
export declare function setRootFont(page: Page, px: number): Promise<void>;
