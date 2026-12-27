/**
 * @file   src/testing/compareIdle.test.ts
 * @brief  The wait for a page's data before a compare picture (v0.53.0, K140).
 *
 * Responsibility: with no request the wait ends after the quiet time; a request in flight holds it
 *                 until it ends (and then the quiet time again); a request that never ends, and a
 *                 page that never goes quiet, end it at the timeout, not as an error; an event
 *                 stream is not counted; after `stop` the page's requests are not counted. A fake
 *                 page of this test's own: the real one is in `showcase/compare.spec.ts`.
 * Depends on:     vitest, node:events
 * Source:         new in the kit.
 */
import { EventEmitter } from 'node:events';

import type { Page } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QUIET_MS, watchNetwork } from './compareIdle.js';

const fake = (): { page: Page; emit: (event: string, type?: string) => void } => {
  const events = new EventEmitter();
  const page = events as unknown as Page;
  const emit = (event: string, type = 'fetch'): void => {
    events.emit(event, { resourceType: () => type });
  };
  return { page, emit };
};

// The fake clock moves a millisecond at a time until the wait is over: how long it took, exactly.
const took = async (wait: Promise<void>): Promise<number> => {
  const from = Date.now();
  const state = { over: false };
  void wait.then(() => {
    state.over = true;
  });
  await vi.advanceTimersByTimeAsync(0);
  while (!state.over) await vi.advanceTimersByTimeAsync(1);
  return Date.now() - from;
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('watchNetwork', () => {
  it('is quiet after the quiet time when nothing is requested', async () => {
    const { page } = fake();
    const watch = watchNetwork(page);
    expect(await took(watch.quiet())).toBe(QUIET_MS);
    watch.stop();
  });

  it('waits for a request in flight, then for the quiet time again', async () => {
    const { page, emit } = fake();
    const watch = watchNetwork(page);
    emit('request');
    setTimeout(() => {
      emit('requestfinished');
    }, 300);
    expect(await took(watch.quiet())).toBe(300 + QUIET_MS);
    // A failed request counts as ended too.
    emit('request');
    setTimeout(() => {
      emit('requestfailed');
    }, 100);
    expect(await took(watch.quiet())).toBe(100 + QUIET_MS);
    watch.stop();
  });

  it('ends at the timeout for a request that never ends, and is no error', async () => {
    const { page, emit } = fake();
    const watch = watchNetwork(page);
    emit('request');
    expect(await took(watch.quiet(400))).toBe(400);
    watch.stop();
  });

  it('does not count an event stream, and does not count after stop', async () => {
    const { page, emit } = fake();
    const watch = watchNetwork(page);
    emit('request', 'eventsource');
    emit('requestfinished', 'eventsource');
    expect(await took(watch.quiet(2000))).toBe(QUIET_MS);
    watch.stop();
    emit('request');
    // Nothing is counted: the page has been still for longer than the quiet time already.
    expect(await took(watch.quiet(2000))).toBe(0);
  });

  it('never has fewer than none in flight: an end without a start is no debt', async () => {
    const { page, emit } = fake();
    const watch = watchNetwork(page);
    emit('requestfinished');
    emit('request');
    setTimeout(() => {
      emit('requestfinished');
    }, 50);
    expect(await took(watch.quiet())).toBe(50 + QUIET_MS);
    watch.stop();
  });
});
