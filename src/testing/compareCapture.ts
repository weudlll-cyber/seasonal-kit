/**
 * @file   src/testing/compareCapture.ts
 * @brief  The old entry of `sk-compare`'s capture, now a thin re-export of `capture` (K140; test tools, step 2).
 *
 * Responsibility: `captureScreens(page, screens, { out })` is `capture` with what it always did: light only,
 *                 at `COMPARE_SIZES`. The names a game imports stay: `captureScreens`, `COMPARE_SIZES`,
 *                 `COMPARE_INSTANT`, `instantAfter`, `CaptureEntry`, `CaptureOptions`. The pictures are a
 *                 take (./captureTake): `take.json` and `<screen>__<size>__light.png`.
 *                 REMOVED by the adoption of the kit version that brings `capture`: Seasonal Mini Games,
 *                 Seasonal Bingo Royale, Seasonal Cases and Seasonal Party each call `captureScreens` in their
 *                 compare capture test (docs/ADOPTION.md, v0.51.0) and call `capture` there instead, with both
 *                 schemes where they want them; when the last game has switched, this file is deleted.
 * Depends on:     ./capture, ./captureDeterminism, ./captureTake
 * Source:         new in the kit (K140), reduced to a re-export in test tools, step 2.
 */
import type { Page } from '@playwright/test';

import { capture, TAKE_SIZES, type CaptureOptions as TakeOptions } from './capture.js';
import { TAKE_INSTANT } from './captureDeterminism.js';
import type { TakeEntry } from './captureTake.js';
import type { SweepScreen } from './sweep.js';

export { instantAfter } from './captureDeterminism.js';

export const COMPARE_INSTANT = TAKE_INSTANT;
export const COMPARE_SIZES = TAKE_SIZES;
export type CaptureEntry = TakeEntry;
export type CaptureOptions = Pick<TakeOptions, 'out' | 'sizes' | 'settleMs' | 'idleMs'>;

export const captureScreens = (
  page: Page,
  screens: readonly SweepScreen[],
  options: CaptureOptions,
): Promise<TakeEntry[]> => capture(page, screens, { ...options, schemes: ['light'] });
