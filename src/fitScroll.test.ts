// @vitest-environment jsdom
/**
 * @file   src/fitScroll.test.ts
 * @brief  What `markFit` does for a screen that scrolls as a whole (K168), and when it starts the "More below" watcher
 *         (K170, v0.60.4).
 *
 * Responsibility: the root and the box get their marks at once; the box becomes a kit scroll box at once; the watcher
 *                 that gives it its strip starts a frame later, because the fit marks from inside a size observer's
 *                 delivery and a size change there is a "loop completed" notice (G3); `clearFit` before that frame
 *                 means the watcher never starts; a box that is a scroll box of a game's already keeps its own watcher.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (owner order of 2026-12-11).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearFit, markFit } from './fitScroll.js';

let root: HTMLElement;
let box: HTMLElement;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  document.body.innerHTML = '<div id="box"><div id="root"></div></div>';
  box = document.getElementById('box') as HTMLElement;
  root = document.getElementById('root') as HTMLElement;
});

afterEach(() => {
  clearFit(root, box);
  vi.useRealTimers();
});

describe('markFit for a screen that scrolls as a whole', () => {
  it('marks the root and the box and makes the box a scroll box at once, the watcher a frame later', () => {
    markFit(root, box, true);
    expect([root.dataset['skFit'], box.dataset['skFit']]).toEqual(['scroll', 'scroll']);
    expect(box.classList.contains('sk-scroll-box')).toBe(true);
    expect(box.dataset['skScrolls']).toBeUndefined();
    vi.advanceTimersToNextFrame();
    expect(box.dataset['skScrolls']).toBe('false');
  });

  it('starts no watcher where the fit is cleared before the frame, and takes the class off', () => {
    markFit(root, box, true);
    clearFit(root, box);
    vi.advanceTimersToNextFrame();
    expect(box.dataset['skScrolls']).toBeUndefined();
    expect(box.classList.contains('sk-scroll-box')).toBe(false);
  });

  it('leaves the watcher of a box that is a scroll box of the game’s own, and its class', () => {
    box.classList.add('sk-scroll-box');
    markFit(root, box, true);
    vi.advanceTimersToNextFrame();
    expect(box.dataset['skScrolls']).toBeUndefined();
    clearFit(root, box);
    expect(box.classList.contains('sk-scroll-box')).toBe(true);
  });

  it('marks only the root where the screen fits', () => {
    markFit(root, box, false);
    expect([root.dataset['skFit'], box.dataset['skFit']]).toEqual(['fit', undefined]);
  });
});
