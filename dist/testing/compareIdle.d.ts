/**
 * @file   src/testing/compareIdle.ts
 * @brief  Waits until a page's data has arrived, for the compare tool's pictures (v0.53.0, K140).
 *
 * Responsibility: `watchNetwork(page)` counts the page's requests from now on (call it before the
 *                 screen opens) and `quiet(timeoutMs)` waits until none is in flight and none has
 *                 started or ended for `QUIET_MS` (500 ms), or `timeoutMs` has passed, whichever is
 *                 first: a screen whose rows arrive after it opened (a leaderboard) is then
 *                 pictured with its rows. Playwright's own `networkidle` is not used: it is
 *                 reached once and a page that has loaded answers it at once, however late its data
 *                 comes. An event stream (`eventsource`) never ends and is not counted. A page that
 *                 never goes quiet is not an error: the wait ends at the timeout and the picture
 *                 is taken (the screen is then compared twice a moment apart, as always).
 * Depends on:     @playwright/test (types)
 * Source:         new in the kit (K140, v0.53.0); Seasonal Bingo Royale's leaderboard was "not
 *                 comparable" in two compares because its rows arrived at different moments.
 */
import type { Page } from '@playwright/test';
export declare const QUIET_MS = 500;
export declare const IDLE_TIMEOUT_MS = 5000;
export interface NetworkWatch {
    readonly quiet: (timeoutMs?: number) => Promise<void>;
    readonly stop: () => void;
}
export declare function watchNetwork(page: Page): NetworkWatch;
