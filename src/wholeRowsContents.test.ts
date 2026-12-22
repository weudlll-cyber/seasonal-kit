// @vitest-environment jsdom
/**
 * @file   src/wholeRowsContents.test.ts
 * @brief  Rows that have no box of their own (`display: contents`, v0.64.4).
 *
 * Responsibility: `watchWholeRows` takes what such an element holds for the rows: a board's grid of
 *                 cells was not seen, and the cut left blank room where it stood. jsdom lays nothing
 *                 out: the places are set by hand.
 * Depends on:     vitest, jsdom
 * Source:         written for the kit (Mini Games' Target board).
 */
import { afterEach, expect, it, vi } from 'vitest';

import { watchWholeRows } from './wholeRows.js';

// jsdom lays nothing out: the box counts as limited (./scrollLimit, v0.66.11).
vi.mock('./scrollLimit.js', () => ({ limited: () => true }));

const rect = (top: number, height: number): DOMRect =>
  ({ top, bottom: top + height, height }) as DOMRect;

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('takes what a `display: contents` row holds for the rows, as in a board’s grid', () => {
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
  // Ten cells of 30 px in a box of 100 px: three show whole, 10 px of the fourth do not.
  const box = document.createElement('div');
  box.innerHTML = '<ul><li style="display: contents"><button></button></li></ul>';
  const list = box.querySelector('ul') as HTMLElement;
  list.innerHTML = list.innerHTML.repeat(10);
  box.dataset['skScrolls'] = 'true';
  document.body.append(box);
  const cut = (): number => Number.parseFloat(box.style.getPropertyValue('--sk-scroll-cut')) || 0;
  Object.defineProperties(box, {
    clientHeight: { get: () => 100 - cut() },
    scrollHeight: { get: () => 300 },
    offsetHeight: { get: () => 100 },
  });
  box.getBoundingClientRect = () => rect(0, 100);
  box.querySelectorAll('button').forEach((cell, i) => {
    cell.getBoundingClientRect = () => rect(i * 30, 30);
  });
  const stop = watchWholeRows(box);
  expect(cut()).toBe(10);
  stop();
});
