// @vitest-environment jsdom
/**
 * @file   src/testing/sweepFloorsCount.test.ts
 * @brief  What counts as an item in sight for a floor of visible items (K116).
 *
 * Responsibility: runs the page function of ./sweepFloors.ts in jsdom, with the boxes' rectangles
 *                 set by hand: an item counts when it lies wholly inside the window and inside
 *                 every box that scrolls it; with `first` only the leading run counts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';
import { afterEach, describe, expect, it } from 'vitest';

import { floorLines } from './sweepFloors.js';

// A page that runs the page functions against the jsdom document.
const page = {
  evaluate: (code: unknown, arg?: unknown) =>
    Promise.resolve(typeof code === 'function' ? (code as (a: unknown) => unknown)(arg) : null),
} as unknown as Page;

// jsdom has no scrolling; the floor's own scroll-into-view is a no-op here.
Element.prototype.scrollIntoView = () => {
  // Nothing scrolls in jsdom.
};

const at = { size: { width: 100, height: 100 }, font: 16 };

// Gives an element the rectangle top..bottom.
function place(el: Element, top: number, bottom: number): void {
  el.getBoundingClientRect = () => ({ top, bottom }) as DOMRect;
}

// A scroller box (top 0..60) with items at the given [top, bottom] pairs.
function build(spans: [number, number][], overflowY = 'auto'): void {
  document.body.innerHTML = '<div id="box"><i class="it"></i></div>';
  const box = document.getElementById('box') as HTMLElement;
  box.style.overflowY = overflowY;
  place(box, 0, 60);
  box.innerHTML = spans.map(() => '<i class="it"></i>').join('');
  for (const [i, el] of [...box.children].entries())
    place(el, spans[i]?.[0] ?? 0, spans[i]?.[1] ?? 0);
}

const run = (least: number, first = false): Promise<string[]> =>
  floorLines(page, [{ selector: '.it', least, first, decision: 'K1' }], at);

describe('items in sight', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('counts only those wholly inside the scrolling box', async () => {
    // Two whole, one cut at the box's foot, one above its top.
    build([
      [-10, 10],
      [10, 30],
      [30, 50],
      [50, 70],
    ]);
    expect(await run(2)).toEqual([]);
    expect(await run(3)).toEqual(['too few in sight: .it: 2 of at least 3 (K1)']);
  });

  it('counts the first items only up to the first one not whole', async () => {
    build([
      [0, 20],
      [20, 40],
      [40, 70],
      [70, 90],
    ]);
    expect(await run(2, true)).toEqual([]);
    expect(await run(3, true)).toEqual(['too few in sight: .it: 2 of the first 3 (K1)']);
  });

  it('counts every item when all are whole, and ignores a box that does not scroll', async () => {
    build(
      [
        [0, 20],
        [20, 40],
      ],
      'visible',
    );
    expect(await run(2, true)).toEqual([]);
  });

  it('does not count an item outside the window', async () => {
    build([[760, 800]], 'visible');
    expect(await run(1)).toEqual(['too few in sight: .it: 0 of at least 1 (K1)']);
  });
});
