/**
 * @file   src/testing/captureParts.test.ts
 * @brief  The marked parts of a page, read in the page (picture review).
 *
 * Responsibility: an element with a test id, `data-sk-part` or `data-sk-block` is a part named for it; its box is
 *                 in picture pixels (times the pixel ratio) and cut to the window; an element with no area is
 *                 left out; more than 300 parts are cut to the 300 largest. The page's own code runs here against
 *                 a stand-in `window` and `document`.
 * Depends on:     vitest, ./captureParts
 * Source:         new in the kit (picture review, K379).
 */
import type { Page } from '@playwright/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { partsOf } from './captureParts.js';

interface Stand {
  readonly attrs: Readonly<Record<string, string>>;
  readonly box: readonly [number, number, number, number];
}

// A page whose `evaluate` runs the function against these elements, in a window of 100 x 50 at a ratio of 2.
function pageWith(elements: readonly Stand[]): Page {
  vi.stubGlobal('window', { devicePixelRatio: 2, innerWidth: 100, innerHeight: 50 });
  vi.stubGlobal('document', {
    querySelectorAll: () =>
      elements.map((e) => ({
        getAttribute: (name: string) => e.attrs[name] ?? null,
        getBoundingClientRect: () => ({
          left: e.box[0],
          top: e.box[1],
          right: e.box[2],
          bottom: e.box[3],
        }),
      })),
  });
  return { evaluate: (run: () => unknown) => Promise.resolve(run()) } as unknown as Page;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('partsOf', () => {
  it('names a part for its test id, its part mark or its block, in picture pixels, cut to the window', async () => {
    const page = pageWith([
      { attrs: { 'data-testid': 'rank' }, box: [0, 0, 10, 10] },
      { attrs: { 'data-sk-part': 'row' }, box: [5, 5, 20, 20] },
      { attrs: { 'data-sk-block': 'panel' }, box: [-10, 0, 80, 40] },
      { attrs: { 'data-testid': 'empty' }, box: [3, 3, 3, 9] },
    ]);
    expect(await partsOf(page)).toEqual([
      { name: 'rank', left: 0, top: 0, right: 19, bottom: 19 },
      { name: 'part:row', left: 10, top: 10, right: 39, bottom: 39 },
      { name: 'block:panel', left: 0, top: 0, right: 159, bottom: 79 },
    ]);
  });

  it('keeps the 300 largest where a page has more', async () => {
    const many = Array.from({ length: 305 }, (_, i): Stand => ({
      attrs: { 'data-testid': `n${String(i)}` },
      box: [0, 0, 2 + (i % 40), 2 + (i % 20)],
    }));
    const parts = await partsOf(pageWith(many));
    expect(parts).toHaveLength(300);
    // Eight parts are 3 x 3 pixels, the smallest; five of them are left out.
    expect(parts.filter((p) => p.right - p.left === 3 && p.bottom - p.top === 3)).toHaveLength(3);
  });
});
