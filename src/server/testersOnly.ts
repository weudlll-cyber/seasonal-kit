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

// The flag of one game from a parsed feed: false for anything the feed does not say.
export function testersOnlyFromSeason(feed: SeasonFeed | null, slug: string): boolean {
  const flags = feed?.testersOnly;
  return flags !== undefined && Object.hasOwn(flags, slug) && flags[slug] === true;
}

export interface TestersOnlyWatcherOptions {
  readonly reader: SeasonFeedReader;
  // The game's slug at the website, e.g. "bingo".
  readonly slug: string;
  // The least time between two reads of the feed, in ms (default 60 000).
  readonly maxAgeMs?: number;
  readonly now?: () => number;
}

export interface TestersOnlyValue {
  readonly testersOnly: boolean;
  // When the feed was last read successfully (Unix ms), or null before the first good read.
  readonly at: number | null;
}

export interface TestersOnlyWatcher {
  readonly current: () => Promise<TestersOnlyValue>;
}

export function testersOnlyWatcher(options: TestersOnlyWatcherOptions): TestersOnlyWatcher {
  const { reader, slug } = options;
  const maxAge = options.maxAgeMs ?? 60_000;
  const now = options.now ?? Date.now;
  // When the feed was last asked for, good answer or not: a failing website is not asked for
  // again within the window either.
  let askedAt: number | null = null;
  // The read that is on its way: a call that comes while it is not done waits for it, instead of
  // taking the (still empty) state, which would admit everyone at start-up and on a slow read.
  let pending: Promise<unknown> | null = null;
  const current = async (): Promise<TestersOnlyValue> => {
    if (pending === null && (askedAt === null || !(now() - askedAt < maxAge))) {
      askedAt = now();
      pending = reader.refresh().finally(() => {
        pending = null;
      });
    }
    await pending;
    const { feed, receivedAt } = reader.state();
    return { testersOnly: testersOnlyFromSeason(feed, slug), at: receivedAt };
  };
  return { current };
}
