// @vitest-environment jsdom
/**
 * @file   src/fitFollow.test.ts
 * @brief  One more look after a fitting for a reason from outside (v0.64.0, BACKLOG 161).
 *
 * Responsibility: a reason from outside fits in the next frame and once more a moment later, a plain
 *                 first fitting only once, and a stopped follow not at all.
 * Depends on:     vitest, jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { follow } from './fitFollow.js';

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
  });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('the look after a reason from outside', () => {
  const started = (): { run: ReturnType<typeof vi.fn>; fitting: ReturnType<typeof follow> } => {
    const run = vi.fn();
    const fitting = follow(document.createElement('div'), run, () => 0);
    fitting.fit();
    return { run, fitting };
  };

  it('fits in the next frame and once more a moment later', () => {
    const { run, fitting } = started();
    vi.advanceTimersByTime(1000);
    expect(run).toHaveBeenCalledTimes(1);
    fitting.reason();
    vi.advanceTimersByTime(20);
    expect(run).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(1000);
    expect(run).toHaveBeenCalledTimes(3);
  });

  it('takes a new size with a change of the visual viewport as a reason from outside', () => {
    const box = document.createElement('div');
    let high = 500;
    Object.defineProperty(box, 'clientHeight', { get: () => high });
    const run = vi.fn();
    const fitting = follow(box, run, () => 0);
    fitting.fit();
    high = 300;
    fitting.viewport();
    vi.advanceTimersByTime(1000);
    expect(run).toHaveBeenCalledTimes(3);
  });

  it('does not look again once stopped', () => {
    const { run, fitting } = started();
    fitting.reason();
    vi.advanceTimersByTime(20);
    fitting.cancel();
    vi.advanceTimersByTime(1000);
    expect(run).toHaveBeenCalledTimes(2);
  });
});
