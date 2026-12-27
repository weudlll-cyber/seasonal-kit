/**
 * @file   src/testing/captureDeterminism.ts
 * @brief  What `capture` fixes so two takes of one state are the same picture: the clock, the random
 *         numbers, the outside data, the colour scheme and the raster (test tools, step 2).
 *
 * Responsibility: `TAKE_INSTANT` is the instant the page's clock stands at (`instantAfter` moves it for a
 *                 screen that advances on time); `seedScript(seed)` is the script that replaces
 *                 `Math.random` with a seeded generator before any page script runs (as an init script, and
 *                 once in the open page, for a screen that fills it with `setContent`); `RASTER_ARGS` are the
 *                 browser launch flags that fix colour profile, text smoothing and hinting, for the
 *                 Playwright project that takes pictures (a launch flag cannot be set from a page);
 *                 `Fixtures` is the hook a project fills for data from outside (prices, a member list):
 *                 it runs on the page before each screen opens, usually with `page.route`.
 *                 `rebuildLayout(page)` builds the page's layout again from nothing before a picture, scroll
 *                 and focus kept, so a first paint that differs from a full layout cannot differ between takes;
 *                 `prepare(page, ...)` applies the clock, the seed, the fixtures and the colour scheme
 *                 given to the browser (`emulateMedia`), in that order, before the screen opens.
 * Depends on:     @playwright/test (types)
 * Source:         the fixed instant and its offset are `COMPARE_INSTANT` and `instantAfter` of the former
 *                 `compareCapture.ts` (K140, v0.52.1, v0.60.6); the rest is new (test tools, step 2).
 */
import type { Page } from '@playwright/test';
import type { Theme } from './screens.js';
export declare const TAKE_INSTANT = "2026-01-15T12:00:00.000Z";
export declare const instantAfter: (advanceMs: number) => Date;
export declare const TAKE_SEED = 20260115;
export declare const RASTER_ARGS: readonly string[];
export type Fixtures = (page: Page) => Promise<unknown>;
export declare const seedScript: (seed: number) => string;
export declare function rebuildLayout(page: Page): Promise<void>;
export interface Fixed {
    readonly seed: number;
    readonly fixtures?: Fixtures | undefined;
    readonly scheme: Theme;
    readonly at?: Date;
}
export declare function prepare(page: Page, fixed: Fixed): Promise<void>;
