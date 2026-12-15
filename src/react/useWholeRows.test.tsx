// @vitest-environment jsdom
/**
 * @file   src/react/useWholeRows.test.tsx
 * @brief  The whole-rows hook watches a box only when asked to (v0.62.0, K173).
 *
 * Responsibility: `ScrollBox` watches its rows with `wholeRows` and not without it, and lets go when it goes;
 *                 `useWholeRows` on a ref with no element does nothing. What the watcher does:
 *                 ../wholeRows.test.ts.
 * Depends on:     vitest, @testing-library/react
 * Source:         new in the kit (BACKLOG 156).
 */
import { cleanup, render, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ScrollBox } from './ScrollBox.js';
import { useWholeRows } from './useWholeRows.js';

let watched = 0;
let released = 0;

beforeEach(() => {
  watched = 0;
  released = 0;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(_: Element, options?: ResizeObserverOptions): void {
        // The "More below" marks and the whole-rows watcher each ask for the box's outer size.
        if (options?.box === 'border-box') watched += 1;
      }
      disconnect(): void {
        released += 1;
      }
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useWholeRows', () => {
  it('watches a ScrollBox’s rows with `wholeRows` only, and lets go when the box goes', () => {
    render(<ScrollBox>rows</ScrollBox>);
    expect(watched).toBe(1);
    cleanup();
    watched = 0;
    released = 0;
    render(<ScrollBox wholeRows>rows</ScrollBox>);
    expect(watched).toBe(2);
    cleanup();
    expect(released).toBeGreaterThan(0);
  });

  it('does nothing for a ref with no element', () => {
    renderHook(() => {
      useWholeRows({ current: null });
    });
    expect(watched).toBe(0);
  });
});
