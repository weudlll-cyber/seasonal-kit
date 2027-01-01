/**
 * @file   src/testing/captureStill.ts
 * @brief  Waits until a page is still: the condition `capture` takes a picture under, in place of a set time (K309).
 *
 * Responsibility: `waitStill(page, limitMs)` reads the page every animation frame (the text and the box of every
 *                 element outside `[data-sk-volatile]`, and the paint that decides its look: colour, background,
 *                 opacity, transform; a part that runs an animation is left out, as the picture is taken with animations
 *                 disabled) and answers `true` once `STILL_FRAMES` frames in a row read the same, `false`
 *                 when the page has not come to rest by `limitMs`. A page that rewrites itself every few
 *                 milliseconds (a clock, a timer, a random value the stand-in does not pin) never rests. The limit
 *                 only ends a wait that cannot end otherwise; a page at rest is answered in `STILL_FRAMES` frames.
 *                 A change that comes less often than every `STILL_FRAMES` frames (a clock of whole seconds) is not
 *                 seen: such a part is marked `data-sk-volatile`, as the HANDBOOK says.
 * Depends on:     @playwright/test (types)
 * Used by:        ./capture
 * Source:         new in the kit (K309; a page at rest also waits two frames for the raster of its images, K361), replacing the fixed wait of K270's two pictures a moment apart.
 */
import type { Page } from '@playwright/test';
export declare function waitStill(page: Page, limitMs: number): Promise<boolean>;
