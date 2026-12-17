// @vitest-environment jsdom
/**
 * @file   src/leastRows.test.ts
 * @brief  A list's least height in whole rows (v0.65.0).
 *
 * Responsibility: `watchLeastRows` writes the part's height around its box, the first lines and, where more
 *                 follow, the strip; counts cards side by side as one line and no head row; measures a row
 *                 without the room given to it; puts the part's own `min-height` back. jsdom lays nothing
 *                 out: the places are set by hand.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { watchLeastRows } from './leastRows.js';
import { giveRoom } from './wholeRowsRoom.js';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

// A panel 40 px of title and 4 px of foot around a box of rows at the given tops, each 30 px high.
function panelOf(tops: readonly number[]) {
  const items = tops.map(() => '<li></li>').join('');
  document.body.innerHTML = `<section style="min-height: 0px"><h2></h2><div class="sk-scroll-box" style="--sk-scroll-fade-height: 22px"><ul>${items}</ul></div></section>`;
  const part = document.querySelector('section') as HTMLElement;
  const box = document.querySelector<HTMLElement>('.sk-scroll-box') as HTMLElement;
  Object.defineProperty(part, 'offsetHeight', { get: () => 244 });
  Object.defineProperty(box, 'offsetHeight', { get: () => 200 });
  box.getBoundingClientRect = () => new DOMRect(0, 40, 100, 200);
  box.querySelectorAll('li').forEach((row, i) => {
    row.getBoundingClientRect = () => {
      const height = Number.parseFloat(row.style.minHeight) || 30;
      return new DOMRect(0, 40 + (tops[i] ?? 0), 100, height);
    };
  });
  return { part, box };
}

describe('watchLeastRows', () => {
  it('keeps the part as high as its first two lines and the strip, and puts its own back', () => {
    const { part } = panelOf([0, 0, 34, 34, 68]);
    const stop = watchLeastRows(part, 2);
    // 44 around the box, 64 of rows, 22 of the strip.
    expect(part.style.minHeight).toBe('130px');
    stop();
    expect(part.style.minHeight).toBe('0px');
  });

  it('takes the rows there are, without the strip, where no more follow', () => {
    const { part } = panelOf([0]);
    watchLeastRows(part, 2)();
    const stop = watchLeastRows(part, 2);
    expect(part.style.minHeight).toBe('74px');
    stop();
  });

  it('leaves out a head row and measures rows without the room given to them', () => {
    const { part, box } = panelOf([0, 34, 68]);
    (box.querySelector('li') as HTMLElement).dataset['skRow'] = 'head';
    giveRoom(box, () => ({
      height: 50,
      pinBottom: 0,
      sticky: false,
      rows: [...box.querySelectorAll('li')].map((element, i) => ({
        element,
        top: i * 34,
        bottom: i * 34 + 30,
        head: false,
        block: false,
      })),
    }));
    const stop = watchLeastRows(part, 2);
    // Rows 2 and 3 are the two lines, the head row above them: they end at 98, and none follows.
    expect(part.style.minHeight).toBe('142px');
    stop();
  });

  it('writes nothing without a row, and its box may be the part itself', () => {
    document.body.innerHTML = '<div class="sk-scroll-box"></div>';
    const box = document.querySelector<HTMLElement>('.sk-scroll-box') as HTMLElement;
    const stop = watchLeastRows(box, 2);
    expect(box.getAttribute('style') ?? '').toBe('');
    stop();
  });
});

describe('watchLeastRows after a change', () => {
  it('measures again in the next frame, and does nothing without a ResizeObserver', async () => {
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
      run();
      return 0;
    });
    const { part, box } = panelOf([0, 34, 68]);
    const stop = watchLeastRows(part, 2);
    expect(part.style.minHeight).toBe('130px');
    box.querySelector('li')?.remove();
    await Promise.resolve();
    expect(part.style.minHeight).toBe('142px');
    stop();
    vi.stubGlobal('ResizeObserver', undefined);
    watchLeastRows(part, 2)();
    expect(part.style.minHeight).toBe('0px');
  });
});

describe('watchLeastRows on a part without a scroll box', () => {
  it('takes the part itself, without a strip', () => {
    document.body.innerHTML = '<section><ul><li></li><li></li><li></li></ul></section>';
    const part = document.querySelector('section') as HTMLElement;
    part.querySelectorAll('li').forEach((row, i) => {
      row.getBoundingClientRect = () => new DOMRect(0, i * 30, 100, 30);
    });
    const stop = watchLeastRows(part, 2);
    expect(part.style.minHeight).toBe('60px');
    stop();
  });
});

describe('watchLeastRows on several changes', () => {
  it('measures once in the next frame', async () => {
    const due: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => due.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const { part, box } = panelOf([0, 34, 68]);
    const stop = watchLeastRows(part, 2);
    for (let i = 0; i < 2; i += 1) {
      box.querySelector('li')?.append('x');
      await Promise.resolve();
    }
    expect(due).toHaveLength(1);
    stop();
  });
});
