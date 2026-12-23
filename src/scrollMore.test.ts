// @vitest-environment jsdom
/**
 * @file   src/scrollMore.test.ts
 * @brief  A scroll box without room for its strip above what it keeps in sight has no strip and no
 *         "More below" words, and what a box's edge and its content's content tell it (v0.64.0).
 *
 * Responsibility: `--sk-scroll-keep` on the box or a box in it, `stripShown` and
 *                 `stripWhenScrolling`, the edge mark, and the `deep` watch.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { stripShown, stripWhenScrolling, watchMore } from './scrollMore.js';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

const watched: Element[] = [];
const edges: Array<(entries: unknown[]) => void> = [];

function observers(): void {
  watched.length = 0;
  edges.length = 0;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(el: Element): void {
        watched.push(el);
      }
      disconnect(): void {}
    },
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(deliver: (entries: unknown[]) => void) {
        edges.push(deliver);
      }
      observe(): void {}
      disconnect(): void {}
    },
  );
}

// A box 100 px high outside and inside, its content 300 px high, with a 22 px strip.
function tall(inner = ''): HTMLElement {
  const box = document.createElement('div');
  box.className = 'sk-scroll-box';
  box.style.setProperty('--sk-scroll-fade-height', '22px');
  box.innerHTML = inner;
  document.body.append(box);
  for (const [name, value] of [
    ['scrollHeight', 300],
    ['clientHeight', 100],
    ['offsetHeight', 100],
  ] as const) {
    Object.defineProperty(box, name, { configurable: true, get: () => value });
  }
  return box;
}

describe('a box that keeps something in sight', () => {
  it.each([
    ['has its strip where that leaves it room', '60px', 'true'],
    ['has none where it does not', '90px', 'false'],
  ])('%s', (_, keep, scrolls) => {
    observers();
    const box = tall();
    box.style.setProperty('--sk-scroll-keep', keep);
    const stop = watchMore(box);
    expect([box.dataset['skScrolls'], box.dataset['skMore']]).toEqual([scrolls, scrolls]);
    stop();
  });

  it('counts what a box inside it keeps', () => {
    observers();
    const box = tall('<ol style="--sk-scroll-keep: 90px"></ol>');
    const stop = watchMore(box);
    expect(box.dataset['skMore']).toBe('false');
    stop();
  });
});

describe('the strip', () => {
  it('is counted while it shows, and only for a kit scroll box when asked ahead', () => {
    const box = tall();
    box.style.borderBottom = '8px solid transparent';
    expect(stripShown(box)).toBe(0);
    expect(stripWhenScrolling(box)).toBe(22);
    box.dataset['skScrolls'] = 'true';
    expect(stripShown(box)).toBe(8);
    box.className = '';
    expect(stripWhenScrolling(box)).toBe(0);
  });
});

describe('what the watch hears', () => {
  it('follows the content’s content only when asked, and marks the edge', () => {
    observers();
    const box = tall('<div><p></p></div>');
    const inner = box.querySelector('p') as Element;
    watchMore(box)();
    expect(watched).not.toContain(inner);
    const stop = watchMore(box, undefined, true);
    expect(watched).toContain(inner);
    const deliver = edges.at(-1) as (entries: unknown[]) => void;
    deliver([]);
    expect(box.dataset['skEdge']).toBeUndefined();
    deliver([{ intersectionRect: { bottom: 50 }, boundingClientRect: { bottom: 100 } }]);
    expect(box.dataset['skEdge']).toBe('cut');
    deliver([{ intersectionRect: { bottom: 100 }, boundingClientRect: { bottom: 100 } }]);
    expect(box.dataset['skEdge']).toBe('seen');
    stop();
    expect(box.dataset['skEdge']).toBeUndefined();
  });

  it('marks the page itself as seen, and takes the mark back', () => {
    observers();
    const stop = watchMore(document.documentElement);
    expect(document.documentElement.dataset['skEdge']).toBe('seen');
    stop();
    expect(document.documentElement.dataset['skEdge']).toBeUndefined();
  });

  it('is nothing without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const box = tall();
    watchMore(box)();
    expect(box.dataset['skMore']).toBeUndefined();
  });
});
