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
import { afterEach, describe, expect, it, vi } from 'vitest';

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

describe('watchWholeItems with a button of the game’s as the count line (v0.66.2)', () => {
  it('writes into the button inside the last child, and hides that child with it', () => {
    const { box, shown } = boxOf({});
    const line = box.lastElementChild as HTMLElement;
    line.removeAttribute('data-sk-more-line');
    line.innerHTML = '<button data-sk-more-line="+{n} more"></button>';
    const stop = watchWholeItems(box);
    expect(shown()).toEqual(['0', '1', '+4 more']);
    expect(line.firstElementChild?.tagName).toBe('BUTTON');
    stop();
    expect(line.style.display).toBe('none');
  });
});

describe('watchWholeItems with a rest the game knows of', () => {
  it('adds it to the count, and says it where every item fits', () => {
    const all = boxOf({ items: 2 });
    all.box.setAttribute('data-sk-more-rest', '4');
    const stop = watchWholeItems(all.box);
    expect(all.shown()).toEqual(['0', '1', 'and 4 more']);
    stop();
    const some = boxOf({});
    some.box.setAttribute('data-sk-more-rest', '4');
    const end = watchWholeItems(some.box);
    expect(some.shown()).toEqual(['0', '1', 'and 8 more']);
    end();
  });

  it('gives the line its place where the items just fit, and counts again when the rest changes', async () => {
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
      run();
      return 0;
    });
    const { box, shown } = boxOf({ items: 3 });
    const stop = watchWholeItems(box);
    box.setAttribute('data-sk-more-rest', '1');
    await Promise.resolve();
    expect(shown()).toEqual(['0', '1', 'and 2 more']);
    stop();
    vi.unstubAllGlobals();
  });
});

describe('watchWholeItems in other boxes', () => {
  it('shows all in a box with no height and no line limit, and counts without a count line', () => {
    const open = boxOf({ height: 0 });
    watchWholeItems(open.box)();
    expect(open.shown()).toHaveLength(6);
    const { box, shown } = boxOf({});
    box.lastElementChild?.remove();
    const stop = watchWholeItems(box);
    expect(shown()).toEqual(['0', '1', '2']);
    stop();
  });

  it('counts again when items arrive or go, and after a resize', async () => {
    const sized: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
      run();
      return 0;
    });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly heard: () => void) {
          sized.push(heard);
        }
        observe(): void {}
        disconnect(): void {}
      },
    );
    const { box, shown } = boxOf({});
    const stop = watchWholeItems(box);
    box.firstElementChild?.remove();
    await Promise.resolve();
    expect(shown().at(-1)).toBe('and 3 more');
    for (const heard of sized) heard();
    expect(shown().at(-1)).toBe('and 3 more');
    stop();
    vi.unstubAllGlobals();
  });
});

describe('watchWholeItems with a drawing among the items', () => {
  it('leaves it as it is and writes an empty line where the attribute says nothing', () => {
    const { box } = boxOf({});
    box.lastElementChild?.setAttribute('data-sk-more-line', '');
    box.prepend(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    const stop = watchWholeItems(box);
    expect(box.lastElementChild?.textContent).toBe('');
    stop();
  });
});

describe('watchWholeItems without a ResizeObserver', () => {
  it('counts once', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { box, shown } = boxOf({});
    watchWholeItems(box)();
    expect(shown()).toHaveLength(6);
    vi.unstubAllGlobals();
  });
});
