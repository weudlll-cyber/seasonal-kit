// @vitest-environment jsdom
/**
 * @file   src/react/scrollingMark.test.ts
 * @brief  The short-lived "being scrolled" mark (v0.53.0, K141).
 *
 * Responsibility: a scroll sets `data-sk-scrolling="true"`; it goes 700 ms after the last scroll,
 *                 and a new scroll in between starts the 700 ms again; `clearScrolling` takes it
 *                 off at once and stops the timer. Fake timers; jsdom lays nothing out.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearScrolling, markScrolling, SCROLLING_MS } from './scrollingMark.js';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const mark = (box: HTMLElement): string | undefined => box.dataset['skScrolling'];

describe('markScrolling', () => {
  it('marks the box while it scrolls and takes the mark off 700 ms after the last scroll', () => {
    const box = document.createElement('div');
    markScrolling(box);
    expect(mark(box)).toBe('true');
    vi.advanceTimersByTime(SCROLLING_MS - 1);
    expect(mark(box)).toBe('true');
    // Another scroll starts the time again.
    markScrolling(box);
    vi.advanceTimersByTime(SCROLLING_MS - 1);
    expect(mark(box)).toBe('true');
    vi.advanceTimersByTime(1);
    expect(mark(box)).toBeUndefined();
  });

  it('is taken off at once by clearScrolling, which also stops the timer', () => {
    const box = document.createElement('div');
    markScrolling(box);
    clearScrolling(box);
    expect(mark(box)).toBeUndefined();
    // A mark set by someone else afterwards is not taken off by the old timer.
    box.dataset['skScrolling'] = 'true';
    vi.advanceTimersByTime(SCROLLING_MS * 2);
    expect(mark(box)).toBe('true');
  });

  it('keeps one box’s time apart from another’s', () => {
    const [a, b] = [document.createElement('div'), document.createElement('div')];
    markScrolling(a);
    vi.advanceTimersByTime(500);
    markScrolling(b);
    vi.advanceTimersByTime(250);
    expect([mark(a), mark(b)]).toEqual([undefined, 'true']);
  });
});
