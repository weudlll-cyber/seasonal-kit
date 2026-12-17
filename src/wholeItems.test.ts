// @vitest-environment jsdom
/**
 * @file   src/wholeItems.test.ts
 * @brief  Whole items and "+N more" (v0.65.0).
 *
 * Responsibility: `watchWholeItems` hides what does not fit whole, from the end or the start, within a height
 *                 or a number of lines, keeps the viewer's own item, writes the count and shows all again.
 *                 jsdom lays nothing out: items stand one under another, 20 px each, `perLine` side by side.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { watchWholeItems } from './wholeItems.js';

afterEach(() => {
  document.body.innerHTML = '';
});

interface Setup {
  items?: number;
  height?: number;
  perLine?: number;
  own?: number;
}

function boxOf({ items = 6, height = 60, perLine = 1, own }: Setup) {
  document.body.innerHTML = `<ul>${Array.from(
    { length: items },
    (_, i) => `<li${own === i ? ' data-sk-own' : ''}>${String(i)}</li>`,
  ).join('')}<li data-sk-more-line="and {n} more"></li></ul>`;
  const box = document.querySelector('ul') as HTMLElement;
  Object.defineProperty(box, 'clientHeight', { get: () => height });
  box.getBoundingClientRect = () => new DOMRect(0, 0, 100, height);
  for (const item of box.children as HTMLCollectionOf<HTMLElement>) {
    item.getBoundingClientRect = () => {
      const shown = [...box.children].filter((c) => (c as HTMLElement).style.display !== 'none');
      const line = Math.floor(shown.indexOf(item) / perLine);
      return new DOMRect(0, line * 20, 100, 20);
    };
  }
  const shown = (): string[] =>
    [...box.children]
      .filter((c) => (c as HTMLElement).style.display !== 'none')
      .map((c) => c.textContent);
  return { box, shown };
}

describe('watchWholeItems', () => {
  it('shows what fits whole and counts the rest, and shows all again when stopped', () => {
    const { box, shown } = boxOf({});
    const stop = watchWholeItems(box);
    expect(shown()).toEqual(['0', '1', 'and 4 more']);
    stop();
    expect(shown()).toEqual(['0', '1', '2', '3', '4', '5']);
  });

  it('keeps the last items where counted from the end', () => {
    const { box, shown } = boxOf({});
    watchWholeItems(box, { fromEnd: true })();
    const stop = watchWholeItems(box, { fromEnd: true });
    expect(shown()).toEqual(['4', '5', 'and 4 more']);
    stop();
  });

  it('takes a number of lines, items side by side as one', () => {
    const { box, shown } = boxOf({ items: 7, height: 0, perLine: 3 });
    const stop = watchWholeItems(box, { lines: 2 });
    // Two lines of three: the count line is the sixth of them.
    expect(shown()).toEqual(['0', '1', '2', '3', '4', 'and 2 more']);
    stop();
  });

  it('keeps the viewer’s own item', () => {
    const { box, shown } = boxOf({ own: 5 });
    const stop = watchWholeItems(box);
    expect(shown()).toEqual(['0', '5', 'and 4 more']);
    stop();
  });

  it('says nothing where all fit', () => {
    const { box, shown } = boxOf({ items: 3 });
    const stop = watchWholeItems(box);
    expect(shown()).toEqual(['0', '1', '2']);
    stop();
  });
});
