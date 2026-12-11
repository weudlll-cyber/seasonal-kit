// @vitest-environment jsdom
/**
 * @file   src/scrollMoreEdge.test.ts
 * @brief  The box's bottom edge mark of the "More below" watcher (K170, v0.60.4, G6).
 *
 * Responsibility: `watchMore` marks `data-sk-edge` `cut` while an intersection observer says the box's bottom edge is
 *                 clipped (its visible bottom lies above its own bottom by more than the pixel of rounding), `seen`
 *                 while it shows, and takes the mark off with the watcher; the observer asks for fine steps so a clip
 *                 that moves a few pixels is heard; without an IntersectionObserver nothing is marked.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (owner decision of 2026-12-11).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { watchMore } from './scrollMore.js';

type Deliver = (bottomOfVisible: number, bottomOfBox: number) => void;

let deliver: Deliver;
let steps: readonly number[] = [];
let disconnected = 0;
let box: HTMLElement;

beforeEach(() => {
  steps = [];
  disconnected = 0;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(
        private readonly cb: (entries: unknown[]) => void,
        options: { threshold: number[] },
      ) {
        steps = options.threshold;
        deliver = (visible, whole) => {
          this.cb([
            { intersectionRect: { bottom: visible }, boundingClientRect: { bottom: whole } },
          ]);
        };
      }
      observe = vi.fn();
      disconnect = (): void => {
        disconnected += 1;
      };
    },
  );
  box = document.createElement('div');
  document.body.append(box);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('the edge mark', () => {
  it('is cut while the box’s bottom edge is clipped, seen while it shows', () => {
    const stop = watchMore(box);
    expect(box.dataset['skEdge']).toBeUndefined();
    deliver(780, 856);
    expect(box.dataset['skEdge']).toBe('cut');
    deliver(856, 856);
    expect(box.dataset['skEdge']).toBe('seen');
    deliver(855.4, 856);
    expect(box.dataset['skEdge']).toBe('seen');
    stop();
  });

  it('asks for fine steps, and goes with the watcher', () => {
    const stop = watchMore(box);
    expect(steps.length).toBeGreaterThan(100);
    expect(steps[0]).toBe(0);
    expect(steps.at(-1)).toBe(1);
    deliver(0, 856);
    stop();
    expect(disconnected).toBe(1);
    expect(box.dataset['skEdge']).toBeUndefined();
  });

  it('marks nothing where there is no IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const stop = watchMore(box);
    expect(box.dataset['skEdge']).toBeUndefined();
    stop();
  });
});
