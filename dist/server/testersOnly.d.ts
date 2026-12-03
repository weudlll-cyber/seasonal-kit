/**
 * @file   src/server/testersOnly.ts
 * @brief  Whether the game's card is "Coming soon" right now, from the website's season feed.
 *
 * Responsibility: the website says it in two places (K139, website PR #105): the header
 *                 `x-game-testers-only` on the authorize answer at sign-in (member and guest), and
 *                 `testersOnly` in the public season feed, an object from every game slug to a
 *                 boolean. The game routes are proxied straight to the game, so the header is NOT
 *                 on every request; a game takes it at the sign-in and the feed for a guest and for
 *                 a current value. The newer of the two wins.
 *                 - `testersOnlyFromSeason(feed, slug)`: the flag for one game; no feed, no field
 *                   or no such slug is `false` (today's behaviour: everyone is admitted);
 *                 - `testersOnlyWatcher({ reader, slug })`: keeps the value current from the
 *                   kit's `seasonFeedReader` (./seasonFeed, reused, not a second reader): `current()`
 *                   re-reads the feed at most once in `maxAgeMs` (a minute, the feed's own
 *                   `max-age=60`) however often it is called, and a read that fails keeps the last
 *                   good value. Its `at` says when the value was read (Unix ms), so a game can
 *                   compare it with the sign-in's own time: the later one is the current one.
 * Depends on:     ./seasonFeed
 * Source:         new in the kit (v0.52.0); website docs/GAME-INTEGRATION.md "Test rounds" (read
 *                 only, seasonal-entertainment PR #105).
 */
import type { SeasonFeed, SeasonFeedReader } from './seasonFeed.js';
export declare function testersOnlyFromSeason(feed: SeasonFeed | null, slug: string): boolean;
export interface TestersOnlyWatcherOptions {
    readonly reader: SeasonFeedReader;
    readonly slug: string;
    readonly maxAgeMs?: number;
    readonly now?: () => number;
}
export interface TestersOnlyValue {
    readonly testersOnly: boolean;
    readonly at: number | null;
}
export interface TestersOnlyWatcher {
    readonly current: () => Promise<TestersOnlyValue>;
}
export declare function testersOnlyWatcher(options: TestersOnlyWatcherOptions): TestersOnlyWatcher;
