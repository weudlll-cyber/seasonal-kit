// @vitest-environment jsdom
/**
 * @file   src/fitScrollInner.test.ts
 * @brief  The scrollers inside a screen that is over at its floor become kit scroll boxes (v0.66.11, K207).
 *
 * Responsibility: `markInner` gives the class `sk-scroll-box` and a watcher to an element inside the box that scrolls on
 *                 its own with content past its edge, and to no other (not one that fits, not one with `overflow:
 *                 visible` or `hidden`, not one that is a kit scroll box already); what it returns takes the class
 *                 away and stops the watchers. jsdom lays nothing out: the sizes are given by hand.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { markInner } from './fitScroll.js';

const stopped = vi.fn();
vi.mock('./scrollMore.js', () => ({ watchMore: vi.fn(() => stopped) }));

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
    run();
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  stopped.mockClear();
});

// A child of the box with the overflow, the client height and the scroll height given.
function child(box: HTMLElement, overflow: string, client: number, scroll: number): HTMLElement {
  const el = document.createElement('div');
  el.style.overflowY = overflow;
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: client });
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: scroll });
  box.append(el);
  return el;
}

describe('markInner', () => {
  it('marks a scroller with content past its edge, and no other', () => {
    const box = document.createElement('section');
    document.body.append(box);
    const taking = child(box, 'auto', 395, 413);
    const scrolling = child(box, 'scroll', 100, 300);
    const fits = child(box, 'auto', 200, 200);
    const rounding = child(box, 'auto', 200, 200.9);
    const hidden = child(box, 'hidden', 100, 300);
    const visible = child(box, 'visible', 100, 300);
    const own = child(box, 'auto', 100, 300);
    own.classList.add('sk-scroll-box');
    markInner(box);
    expect(taking.classList.contains('sk-scroll-box')).toBe(true);
    expect(scrolling.classList.contains('sk-scroll-box')).toBe(true);
    for (const el of [fits, rounding, hidden, visible]) {
      expect(el.classList.contains('sk-scroll-box')).toBe(false);
    }
    expect(own.classList.contains('sk-scroll-box')).toBe(true);
  });

  it('takes the class away and stops the watchers when put back, and leaves a kit box its class', () => {
    const box = document.createElement('section');
    document.body.append(box);
    const taking = child(box, 'auto', 395, 413);
    const own = child(box, 'auto', 100, 300);
    own.classList.add('sk-scroll-box');
    const putBack = markInner(box);
    expect(stopped).not.toHaveBeenCalled();
    putBack();
    expect(stopped).toHaveBeenCalledTimes(1);
    expect(taking.classList.contains('sk-scroll-box')).toBe(false);
    expect(own.classList.contains('sk-scroll-box')).toBe(true);
  });
});
