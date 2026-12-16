// @vitest-environment jsdom
/**
 * @file   src/wholeRows.test.ts
 * @brief  The whole-rows watcher on a box (v0.62.0, K173).
 *
 * Responsibility: `watchWholeRows` cuts a scrolling box to whole rows: the box is lower by the cut
 *                 (`max-height`, a game's own put back) and `--sk-scroll-cut` says by how much (v0.64.4), its
 *                 scroll position kept; writes the first cut at once (v0.64.0), the later ones in a frame
 *                 and never inside a size observer's delivery; cuts again after a resize
 *                 and new rows; leaves a box that does not scroll alone; moves a cut top row away when a scroll
 *                 rests (`scrollend`, or a quiet moment without it); finds rows in lists, tables and card
 *                 grids, sticky pins included; observes the box's outer size.
 *                 jsdom lays nothing out: the boxes' places are set by hand. A real browser:
 *                 showcase/wholeRows.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (BACKLOG 156).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { refitted } from './refit.js';
import { watchWholeRows } from './wholeRows.js';

let frames: (() => void)[] = [];
let resized: ((reported: unknown[]) => void)[] = [];
let observedBoxes: (string | undefined)[] = [];
let room = 100;

const frame = (): void => {
  const due = frames;
  frames = [];
  for (const run of due) run();
};

const rect = (top: number, height: number): DOMRect =>
  ({ top, bottom: top + height, height }) as DOMRect;

// A box of `room` px (less its border) over rows of the given heights, laid out top to bottom.
function boxOf(heights: readonly number[], markup: (i: number) => string = () => '<li></li>') {
  const box = document.createElement('div');
  box.innerHTML = `<ul>${heights.map((_, i) => markup(i)).join('')}</ul>`;
  box.dataset['skScrolls'] = 'true';
  document.body.append(box);
  const cut = (): number => Number.parseFloat(box.style.getPropertyValue('--sk-scroll-cut')) || 0;
  const content = heights.reduce((sum, h) => sum + h, 0);
  Object.defineProperties(box, {
    clientHeight: { get: () => room - cut() },
    scrollHeight: { get: () => content },
    offsetHeight: { get: () => room },
    clientTop: { get: () => 0 },
  });
  box.getBoundingClientRect = () => rect(0, room);
  let top = 0;
  [...box.querySelectorAll('li')].forEach((row, i) => {
    const at = top;
    const height = heights[i] ?? 0;
    row.getBoundingClientRect = () => rect(at - box.scrollTop, height);
    top += height;
  });
  return { box, cut };
}

beforeEach(() => {
  frames = [];
  resized = [];
  observedBoxes = [];
  room = 100;
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly cb: (reported: unknown[]) => void) {
        resized.push(cb);
      }
      observe(_: Element, options?: ResizeObserverOptions): void {
        observedBoxes.push(options?.box);
      }
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

const rows = Array.from({ length: 10 }, () => 30);

describe('watchWholeRows: the cut', () => {
  it('cuts to the last whole row at once, before the first paint, and lowers the box by that', () => {
    const { box, cut } = boxOf(rows);
    const stop = watchWholeRows(box);
    expect([cut(), box.style.maxHeight]).toEqual([10, '90px']);
    frame();
    expect([cut(), box.style.maxHeight, box.style.height]).toEqual([10, '90px', '']);
    expect(observedBoxes).toContain('border-box');
    stop();
    expect([box.style.getPropertyValue('--sk-scroll-cut'), box.style.maxHeight]).toEqual(['', '']);
  });
});

describe('watchWholeRows: the height of the box itself', () => {
  it('keeps a `max-height` of the game’s own and puts it back', () => {
    const { box } = boxOf(rows);
    box.style.maxHeight = '20rem';
    const stop = watchWholeRows(box);
    expect(box.style.maxHeight).toBe('90px');
    stop();
    expect(box.style.maxHeight).toBe('20rem');
  });

  it('keeps the place of a box that the full height pulls back up (the browser clamps it)', () => {
    const { box } = boxOf(rows);
    // 300 px of rows: a box of 90 px can stand at 210, its full 100 px only at 200.
    let at = 0;
    Object.defineProperty(box, 'scrollTop', {
      get: () => at,
      set: (to: number) => {
        at = Math.min(to, box.style.maxHeight === '' ? 200 : 210);
      },
    });
    watchWholeRows(box);
    frame();
    box.scrollTop = 210;
    // As a browser's layout does while the box has its full height.
    box.getBoundingClientRect = () => {
      if (box.style.maxHeight === '') at = Math.min(at, 200);
      return rect(0, room);
    };
    refitted(box, box);
    expect(box.scrollTop).toBe(210);
  });
});

describe('watchWholeRows: when it measures again', () => {
  it('writes nothing inside an observer’s delivery, and cuts again after a resize', () => {
    const { box, cut } = boxOf(rows);
    watchWholeRows(box);
    frame();
    room = 140;
    for (const deliver of resized) deliver([]);
    expect(cut()).toBe(10);
    frame();
    expect(cut()).toBe(20);
  });

  it('does not measure again for the size its own cut gave the box', () => {
    const { box } = boxOf(rows);
    watchWholeRows(box);
    frame();
    for (const deliver of resized) deliver([{ target: box }]);
    expect(frames).toHaveLength(0);
    // A child's size, or another height of the box, is one.
    for (const deliver of resized) deliver([{ target: box.firstElementChild }]);
    expect(frames).toHaveLength(1);
    frame();
    room = 140;
    for (const deliver of resized) deliver([{ target: box }]);
    expect(frames).toHaveLength(1);
  });

  it('cuts again when rows arrive, and takes the cut off when the box stops scrolling', async () => {
    const { box, cut } = boxOf(rows);
    watchWholeRows(box);
    frame();
    box.querySelector('ul')?.append(document.createElement('li'));
    await vi.waitFor(() => {
      expect(frames).toHaveLength(1);
    });
    frame();
    box.dataset['skScrolls'] = 'false';
    // At once, with no frame: the strip goes and its cut with it (v0.64.0).
    await vi.waitFor(() => {
      expect(cut()).toBe(0);
    });
  });
});

describe('watchWholeRows: after a scroll, and what counts as a row', () => {
  it('moves a cut top row away when a scroll rests (`scrollend`)', () => {
    Object.defineProperty(HTMLElement.prototype, 'onscrollend', {
      value: null,
      configurable: true,
    });
    const { box } = boxOf(rows);
    watchWholeRows(box);
    frame();
    box.scrollTop = 40;
    box.dispatchEvent(new Event('scrollend'));
    frame();
    expect(box.scrollTop).toBe(60);
    box.scrollTop = 20;
    box.dispatchEvent(new Event('scrollend'));
    frame();
    expect(box.scrollTop).toBe(0);
    delete (HTMLElement.prototype as { onscrollend?: null }).onscrollend;
  });

  it('without `scrollend`, waits for a quiet moment', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { box } = boxOf(rows);
    const stop = watchWholeRows(box);
    frame();
    box.scrollTop = 40;
    box.dispatchEvent(new Event('scroll'));
    expect(frames).toHaveLength(0);
    vi.advanceTimersByTime(200);
    frame();
    expect(box.scrollTop).toBe(60);
    stop();
  });

  it('finds cards, headings and a sticky head in any layout', () => {
    const { box, cut } = boxOf([20, 30, 30, 30], (i) =>
      i === 0 ? '<li style="position: sticky; top: 0px"></li>' : '<li><div><p></p></div></li>',
    );
    room = 70;
    watchWholeRows(box);
    frame();
    // The head is a pin, not a row; the view ends after the first card under it.
    expect(cut()).toBe(20);
  });

  it('does nothing without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { box } = boxOf(rows);
    watchWholeRows(box)();
    expect(frames).toHaveLength(0);
  });
});

describe('watchWholeRows: rows that move or stick', () => {
  it('counts a sticky row that is not stuck as a row like the others', () => {
    // An own row, sticky under a head of 0 px, standing third in the list.
    const { box, cut } = boxOf([30, 30, 30, 30, 30], (i) =>
      i === 2 ? '<li style="position: sticky; top: 0px"></li>' : '<li></li>',
    );
    watchWholeRows(box);
    frame();
    // The view ends with it (at 90); left out, the cut would hide it too.
    expect(cut()).toBe(10);
  });

  it('lets a row stuck at the foot cover the view, and leaves out what is taken out of the flow', () => {
    // Rows of 30 in a box of 100; the last one is pinned to the foot, a badge floats over the first.
    const { box, cut } = boxOf([30, 30, 30, 30, 30], (i) =>
      i === 4 ? '<li style="position: sticky; bottom: 0px"></li>' : '<li></li>',
    );
    box.querySelector('ul')?.insertAdjacentHTML('beforeend', '<p style="position: absolute"></p>');
    const own = box.querySelectorAll('li')[4];
    if (own !== undefined) own.getBoundingClientRect = () => rect(70, 30);
    watchWholeRows(box);
    frame();
    // 70 px are left above the own row: two rows, and 10 px cut.
    expect(cut()).toBe(10);
  });
});

describe('watchWholeRows: how a box is measured', () => {
  it('takes a box with sticky rows out of scroll anchoring, and no other', () => {
    const plain = boxOf(rows).box;
    const { box } = boxOf(rows, (i) =>
      i === 0 ? '<li style="position: sticky; top: 0px"></li>' : '<li></li>',
    );
    const stops = [watchWholeRows(plain), watchWholeRows(box)];
    frame();
    expect(box.style.getPropertyValue('overflow-anchor')).toBe('none');
    expect(plain.style.getPropertyValue('overflow-anchor')).toBe('');
    for (const stop of stops) stop();
    expect(box.style.getPropertyValue('overflow-anchor')).toBe('');
  });

  it('pins a table row by its head cells, which are never the last thing shown', () => {
    const box = document.createElement('div');
    box.innerHTML =
      '<table><tbody><tr><th style="position: sticky; top: 0px"></th></tr>' +
      '<tr><td></td></tr>'.repeat(4) +
      '</tbody></table>';
    box.dataset['skScrolls'] = 'true';
    Object.defineProperties(box, {
      scrollHeight: { value: 150 },
      offsetHeight: { value: 100 },
      clientHeight: { value: 100 },
    });
    box.getBoundingClientRect = () => rect(0, 100);
    [...box.querySelectorAll('tr')].forEach((row, i) => {
      const where = (): DOMRect => rect(i * 30, 30);
      row.getBoundingClientRect = where;
      (row.firstElementChild as HTMLElement).getBoundingClientRect = where;
    });
    watchWholeRows(box);
    frame();
    expect(box.style.getPropertyValue('--sk-scroll-cut')).toBe('10px');
  });
});

describe('watchWholeRows: scale, frames and movement', () => {
  it('measures a scaled box in its own px', () => {
    const { box, cut } = boxOf(rows);
    // Drawn at half size: every place on screen is halved, the box's own px are not.
    box.getBoundingClientRect = () => rect(0, room / 2);
    for (const row of box.querySelectorAll('li')) {
      const { top, height } = row.getBoundingClientRect();
      row.getBoundingClientRect = () => rect(top / 2, height / 2);
    }
    watchWholeRows(box);
    frame();
    expect(cut()).toBe(10);
  });

  it('runs one pass a frame, and keeps the direction where a scroll ends where it began', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { box } = boxOf(rows);
    watchWholeRows(box);
    for (const deliver of resized) deliver([]);
    expect(frames).toHaveLength(1);
    frame();
    box.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(200);
    frame();
    expect(box.scrollTop).toBe(0);
  });

  it('plans a row that is still moving where it will rest', () => {
    for (const style of [
      'transform: matrix(1, 0, 0, 1, 0, 9)',
      'transform: matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 9, 0, 1)',
      'translate: 0px 9px',
    ]) {
      const { box, cut } = boxOf(rows);
      // Every row is drawn 9 px below its place, as while it rises.
      for (const row of box.querySelectorAll('li')) {
        row.setAttribute('style', style);
        const { top, height } = row.getBoundingClientRect();
        row.getBoundingClientRect = () => rect(top + 9 - box.scrollTop, height);
      }
      const stop = watchWholeRows(box);
      frame();
      expect([style, cut()]).toEqual([style, 10]);
      stop();
    }
  });
});

describe('watchWholeRows: lists only (the result’s boxes, v0.64.0)', () => {
  it('cuts a box that holds list rows, and leaves one that holds something else', () => {
    const list = boxOf(rows);
    watchWholeRows(list.box, true);
    const picture = boxOf(rows, () => '<li></li>');
    for (const row of picture.box.querySelectorAll('li')) {
      const block = document.createElement('p');
      block.getBoundingClientRect = row.getBoundingClientRect.bind(row);
      row.replaceWith(block);
    }
    watchWholeRows(picture.box, true);
    frame();
    expect(list.cut()).toBe(10);
    expect(picture.cut()).toBe(0);
  });
});

describe('watchWholeRows: in the same step (v0.64.0)', () => {
  it('cuts when the strip comes, without waiting for a frame', async () => {
    const { box, cut } = boxOf(rows);
    box.dataset['skScrolls'] = 'false';
    watchWholeRows(box);
    expect(cut()).toBe(0);
    box.dataset['skScrolls'] = 'true';
    await Promise.resolve();
    expect(cut()).toBe(10);
  });

  it('does not cut again where the mark is only written again, as during a scroll', async () => {
    const { box, cut } = boxOf(rows);
    watchWholeRows(box);
    frame();
    room = 140;
    box.dataset['skScrolls'] = 'true';
    await Promise.resolve();
    expect(cut()).toBe(10);
  });

  it('cuts again after a fit, at once, and not once the box is let go', () => {
    const { box, cut } = boxOf(rows);
    const stop = watchWholeRows(box);
    room = 140;
    refitted(box, box);
    expect(cut()).toBe(20);
    stop();
    room = 100;
    refitted(box, box);
    expect(box.style.getPropertyValue('--sk-scroll-cut')).toBe('');
  });
});
