/**
 * @file   src/server/testersOnly.test.ts
 * @brief  The testers-only flag from the season feed (v0.52.0, K139).
 *
 * Responsibility: the feed's `testersOnly` is kept as booleans only and a malformed one never
 *                 makes the season unreadable; `testersOnlyFromSeason` is false for no feed, no
 *                 field, an unknown slug and a prototype name; the watcher re-reads the feed at
 *                 most once in a minute however often it is asked (also while the website fails),
 *                 changes its value when the website does, and keeps the last good value when a
 *                 read fails.
 * Depends on:     vitest, ./seasonFeed, ./testersOnly
 * Source:         new in the kit.
 */
import { describe, expect, it, vi } from 'vitest';

import { parseSeasonFeed, seasonFeedReader } from './seasonFeed.js';
import { testersOnlyFromSeason, testersOnlyWatcher } from './testersOnly.js';

const BASE = {
  v: 1,
  inSeason: { season: 'autumn', token: 'AUTUMN', since: '2026-03-05T22:32:17Z' },
  halvingDays: [{ day: '2026-12-04', token: 'AUTUMN' }],
};
const FLAGS = { bingo: false, 'mini-games': false, race: true, cases: false };

describe('the feed’s testersOnly', () => {
  it('is kept as the website sends it, and only as booleans', () => {
    expect(parseSeasonFeed({ ...BASE, testersOnly: FLAGS })?.testersOnly).toEqual(FLAGS);
    const mixed = { race: true, bingo: 'yes', cases: 1, spirits: false };
    expect(parseSeasonFeed({ ...BASE, testersOnly: mixed })?.testersOnly).toEqual({
      race: true,
      spirits: false,
    });
  });

  it('is absent when the feed has none or a broken one, and the season still reads', () => {
    expect(parseSeasonFeed(BASE)).toEqual(BASE);
    for (const broken of [null, 'true', [true], 7]) {
      expect(parseSeasonFeed({ ...BASE, testersOnly: broken })).toEqual(BASE);
    }
  });
});

describe('testersOnlyFromSeason', () => {
  const feed = parseSeasonFeed({ ...BASE, testersOnly: FLAGS });

  it('says the game’s own flag', () => {
    expect(testersOnlyFromSeason(feed, 'race')).toBe(true);
    expect(testersOnlyFromSeason(feed, 'bingo')).toBe(false);
  });

  it('is false for no feed, no field, an unknown slug and a prototype name', () => {
    expect(testersOnlyFromSeason(null, 'race')).toBe(false);
    expect(testersOnlyFromSeason(parseSeasonFeed(BASE), 'race')).toBe(false);
    expect(testersOnlyFromSeason(feed, 'unknown')).toBe(false);
    expect(testersOnlyFromSeason(feed, 'constructor')).toBe(false);
  });
});

describe('testersOnlyWatcher', () => {
  const setup = (answers: (() => Response)[]) => {
    let clock = 1_000_000;
    const fetch = vi.fn(() =>
      Promise.resolve((answers.shift() ?? (() => new Response('', { status: 503 })))()),
    );
    const reader = seasonFeedReader({
      origin: 'https://site.example',
      fetch,
      now: () => clock,
    });
    const watcher = testersOnlyWatcher({ reader, slug: 'race', now: () => clock });
    return { fetch, watcher, advance: (ms: number) => (clock += ms) };
  };
  const feedWith = (race: boolean) => () =>
    new Response(JSON.stringify({ ...BASE, testersOnly: { ...FLAGS, race } }));

  it('reads the feed once in a minute however often it is asked', async () => {
    const { fetch, watcher, advance } = setup([feedWith(true), feedWith(false)]);
    const first = await watcher.current();
    expect(first).toEqual({ testersOnly: true, at: 1_000_000 });
    advance(59_999);
    await watcher.current();
    await watcher.current();
    expect(fetch).toHaveBeenCalledTimes(1);
    advance(1);
    expect((await watcher.current()).testersOnly).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('keeps the last good value when a read fails, and does not hammer a failing website', async () => {
    const { fetch, watcher, advance } = setup([feedWith(true)]);
    await watcher.current();
    advance(60_000);
    const kept = await watcher.current();
    expect(kept).toEqual({ testersOnly: true, at: 1_000_000 });
    advance(30_000);
    await watcher.current();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('makes a call that comes during the first read wait for it', async () => {
    const { fetch, watcher } = setup([feedWith(true)]);
    const [first, second] = await Promise.all([watcher.current(), watcher.current()]);
    expect(first).toEqual({ testersOnly: true, at: 1_000_000 });
    expect(second).toEqual(first);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('is false, with no time, before any good read', async () => {
    const { watcher } = setup([]);
    expect(await watcher.current()).toEqual({ testersOnly: false, at: null });
  });
});
