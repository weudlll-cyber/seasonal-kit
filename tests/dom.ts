/**
 * @file   tests/dom.ts
 * @brief  Test helper: the browser pieces the header tests stand in for in jsdom.
 *
 * Responsibility: `stubMatchMedia()` stubs `window.matchMedia` with a query that never matches
 *                 and listeners nobody calls, the way jsdom, which has none, needs it for the
 *                 header, the theme and the fit. Undone by `vi.unstubAllGlobals()` in the test's
 *                 `afterEach`. Used by src/react/header*.test.tsx.
 * Depends on:     vitest
 * Source:         new in the kit.
 */
import { vi } from 'vitest';

export function stubMatchMedia(): void {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}
