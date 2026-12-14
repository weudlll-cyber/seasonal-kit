// @vitest-environment jsdom
/**
 * @file   src/react/useDockReserve.test.tsx
 * @brief  The reserved bottom space follows a change of the browser's font setting, which fires
 *         neither a resize nor `sk-root-font` (audit F8, v0.64.0).
 *
 * Responsibility: the gauge of ../viewMarks hears the change; jsdom lays nothing out, so its width
 *                 and the observer's delivery are stated.
 * Depends on:     vitest, @testing-library/react, jsdom
 */
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useDockReserve } from './useDockReserve.js';

const root = document.documentElement;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  root.style.fontSize = '';
});

describe('useDockReserve', () => {
  it('takes the low strip when a larger browser font makes the window low', () => {
    const deliveries: Array<() => void> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(deliver: () => void) {
          deliveries.push(deliver);
        }
        observe(): void {}
        disconnect(): void {}
      },
    );
    vi.stubGlobal('innerWidth', 1600);
    vi.stubGlobal('innerHeight', 900);
    vi.spyOn(HTMLSpanElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 0, parseFloat(root.style.fontSize) || 16, 0),
    );
    const { result } = renderHook(() => useDockReserve());
    expect(result.current).toBe(190);
    act(() => {
      root.style.fontSize = '24px';
      for (const deliver of deliveries) deliver();
    });
    expect(result.current).toBe(100);
  });
});
