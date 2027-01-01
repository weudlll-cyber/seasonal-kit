// @vitest-environment jsdom
/**
 * @file   src/leastRows.test.ts
 * @brief  A list's least height in whole rows, as a `min-height` only (prototype "simple fit").
 *
 * Responsibility: `watchLeastRows` writes the part's height around its box plus the first lines; counts cards side
 *                 by side as one line and no head row, no sticky row; measures again after a change and when the fit
 *                 asks; tells the fit of a height that grew; puts the part's own `min-height` back. jsdom lays
 *                 nothing out: the places are set by hand.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renewLeast, watchLeastRows } from './leastRows.js';
import { DRAW_EVENT } from './refit.js';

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

// A part 44 px around a box (200 high, at 40) puts its rows at the given tops, each 30 px high.
function place(
  part: HTMLElement,
  box: HTMLElement,
  tops: readonly number[],
  heights: readonly [number, number] = [244, 200],
): void {
  // The layout's own heights, fractions kept (what a browser rounds them to as `offsetHeight` is not read).
  part.getBoundingClientRect = () => new DOMRect(0, 0, 100, heights[0]);
  box.getBoundingClientRect = () => new DOMRect(0, 40, 100, heights[1]);
  box.querySelectorAll('li').forEach((row, i) => {
    row.getBoundingClientRect = () => new DOMRect(0, 40 + (tops[i] ?? 0), 100, 30);
  });
}

// A panel of rows at the given tops (`place`).
function panelOf(tops: readonly number[]) {
  const items = tops.map(() => '<li></li>').join('');
  document.body.innerHTML = `<section style="min-height: 0px"><h2></h2><div class="sk-scroll-box"><ul>${items}</ul></div></section>`;
  const part = document.querySelector('section') as HTMLElement;
  const box = document.querySelector<HTMLElement>('.sk-scroll-box') as HTMLElement;
  place(part, box, tops);
  return { part, box };
}

describe('watchLeastRows', () => {
  it('keeps the part as high as its first two lines, and puts its own back', () => {
    const { part } = panelOf([0, 0, 34, 34, 68]);
    const stop = watchLeastRows(part, 2);
    // 44 around the box, 64 of rows.
    expect(part.style.minHeight).toBe('108px');
    stop();
    expect(part.style.minHeight).toBe('0px');
    expect(part.hasAttribute('data-sk-least')).toBe(false);
  });
});

describe('watchLeastRows, a part whose own height falls between two pixels (K342)', () => {
  // Panels in one row are stretched to one height, so a part is read at the height of the part beside it: the same
  // list, 13.19 px of chrome, at heights a pixel apart and at a fraction (104.6, 105, 106) with the box its remainder.
  const least = (height: number): string => {
    const { part, box } = panelOf([0, 0, 34, 34]);
    place(part, box, [0, 0, 34, 34], [height, height - 13.19]);
    watchLeastRows(part, 2);
    return part.getAttribute('data-sk-least') ?? '';
  };

  it('reads one least height at every height the part is stretched to (the chrome in fractions, one rounding)', () => {
    // 13.19 of chrome and 64 of rows is 77.19, 78 px.
    expect([least(104.6), least(105), least(105.8), least(106)]).toEqual(['78', '78', '78', '78']);
  });
});

describe('watchLeastRows, what it reads', () => {
  it('reads the rows down to the first one past the lines wanted, not the whole list', () => {
    const tops = Array.from({ length: 400 }, (_, i) => Math.floor(i / 20) * 34);
    const { part, box } = panelOf(tops);
    let read = 0;
    box.querySelectorAll('li').forEach((row) => {
      const rect = row.getBoundingClientRect.bind(row);
      row.getBoundingClientRect = () => {
        read += 1;
        return rect();
      };
    });
    const stop = watchLeastRows(part, 3);
    // 44 around the box, three lines of 34 less the gap: 98 of rows.
    expect(part.style.minHeight).toBe('142px');
    // Three lines of 20 and the first row of the fourth: 61 reads a take, two takes at the start.
    expect(read).toBeLessThanOrEqual(61 * 2);
    stop();
  });

  it('takes the rows there are where fewer follow', () => {
    const { part } = panelOf([0]);
    const stop = watchLeastRows(part, 2);
    expect(part.style.minHeight).toBe('74px');
    stop();
  });

  it('leaves out a head row, a row in a head, a row in a row and a sticky row', () => {
    const { part, box } = panelOf([0, 34, 68, 102]);
    const rows = box.querySelectorAll('li');
    (rows[0] as HTMLElement).dataset['skRow'] = 'head';
    (rows[1] as HTMLElement).style.position = 'sticky';
    const inner = document.createElement('li');
    inner.getBoundingClientRect = () => new DOMRect(0, 40 + 500, 100, 30);
    rows[2]?.append(inner);
    const stop = watchLeastRows(part, 1);
    // Only the third row counts: it ends at 98.
    expect(part.style.minHeight).toBe('142px');
    stop();
  });
});

describe('watchLeastRows, the viewer’s own row (K261, 2026-12-26)', () => {
  it('reserves three rows of the others and the own row held after them: four', () => {
    const { part, box } = panelOf([0, 34, 68, 102]);
    (box.querySelectorAll('li')[3] as HTMLElement).dataset['skOwn'] = '';
    const stop = watchLeastRows(part, 3);
    // 44 around the box, three others to 98, the own row 30 high and the rows' gap of 4.
    expect(part.style.minHeight).toBe('176px');
    stop();
  });

  it('reserves four rows too where the own row stands among the first ones', () => {
    const { part, box } = panelOf([0, 34, 68, 102]);
    (box.querySelectorAll('li')[1] as HTMLElement).dataset['skOwn'] = '';
    const stop = watchLeastRows(part, 3);
    // The others are rows 1, 3 and 4: they end at 132, the own row's place is in that.
    expect(part.style.minHeight).toBe('176px');
    stop();
  });

  it('reserves three rows where there is no own row', () => {
    const { part } = panelOf([0, 34, 68, 102]);
    const stop = watchLeastRows(part, 3);
    expect(part.style.minHeight).toBe('142px');
    stop();
  });

  it('takes no room for an own row that is not shown', () => {
    const { part, box } = panelOf([0, 34, 68, 102]);
    const own = box.querySelectorAll('li')[3] as HTMLElement;
    own.dataset['skOwn'] = '';
    own.getBoundingClientRect = () => new DOMRect(0, 142, 100, 0);
    const stop = watchLeastRows(part, 3);
    expect(part.style.minHeight).toBe('142px');
    stop();
  });
});

describe('watchLeastRows, where the own row stands (K278)', () => {
  it('takes no room for an own row that stands on a line read, though it follows the last row read in the document (K278)', () => {
    // Two columns filled downwards: the first column's rows are 0 to 3 (lines at 0, 34, 68, 102), the second column's
    // are 4 and the own row 5, on the lines at 0 and 34. Three lines are read (rows 0 to 2); the own row follows them
    // in the document, yet it stands on the second line, among those read.
    const { part, box } = panelOf([0, 34, 68, 102, 0, 34]);
    (box.querySelectorAll('li')[5] as HTMLElement).dataset['skOwn'] = '';
    const stop = watchLeastRows(part, 3);
    // 44 around the box, three lines to 98: no room for the own row.
    expect(part.style.minHeight).toBe('142px');
    stop();
  });

  it('reads the own row where it lies in the flow, and puts its position back (K278)', () => {
    const { part, box } = panelOf([0, 34, 68, 102, 0, 34]);
    const own = box.querySelectorAll('li')[5] as HTMLElement;
    own.dataset['skOwn'] = '';
    own.style.position = 'sticky';
    const seen: string[] = [];
    const rect = own.getBoundingClientRect.bind(own);
    own.getBoundingClientRect = () => {
      seen.push(own.style.position);
      return rect();
    };
    const stop = watchLeastRows(part, 3);
    // Held at an edge a sticky row is drawn inside the box, which says nothing of its line: it is read as static.
    expect(seen).toEqual(['static']);
    expect(own.style.position).toBe('sticky');
    stop();
  });

  it('measures again where the own row moves', async () => {
    const due: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => due.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const { part, box } = panelOf([0, 34, 68, 102]);
    const stop = watchLeastRows(part, 3);
    expect(part.style.minHeight).toBe('142px');
    (box.querySelectorAll('li')[3] as HTMLElement).dataset['skOwn'] = '';
    await Promise.resolve();
    expect(due).toHaveLength(1);
    due[0]?.();
    expect(part.style.minHeight).toBe('176px');
    stop();
  });
});

describe('watchLeastRows, edge cases', () => {
  it("reads the part as it stands outside the fit's reading of the lists, and puts that back", () => {
    const { part, box } = panelOf([0, 34]);
    const stop = watchLeastRows(part, 1);
    document.body.setAttribute('data-sk-reading', 'least');
    const seen: Array<string | null> = [];
    box.querySelectorAll('li').forEach((row) => {
      const rect = row.getBoundingClientRect.bind(row);
      row.getBoundingClientRect = () => {
        seen.push(document.body.getAttribute('data-sk-reading'));
        return rect();
      };
    });
    renewLeast(document.body);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((one) => one === null)).toBe(true);
    expect(document.body.getAttribute('data-sk-reading')).toBe('least');
    document.body.removeAttribute('data-sk-reading');
    stop();
  });

  it('writes nothing without a row, and its box may be the part itself', () => {
    document.body.innerHTML = '<div class="sk-scroll-box"></div>';
    const box = document.querySelector<HTMLElement>('.sk-scroll-box') as HTMLElement;
    const stop = watchLeastRows(box, 2);
    expect(box.getAttribute('style') ?? '').toBe('');
    stop();
  });

  it('takes the part itself without a scroll box', () => {
    document.body.innerHTML = '<section><ul><li></li><li></li><li></li></ul></section>';
    const part = document.querySelector('section') as HTMLElement;
    part.querySelectorAll('li').forEach((row, i) => {
      row.getBoundingClientRect = () => new DOMRect(0, i * 30, 100, 30);
    });
    const stop = watchLeastRows(part, 2);
    expect(part.style.minHeight).toBe('60px');
    stop();
  });

  it('does nothing without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { part } = panelOf([0, 34]);
    const stop = watchLeastRows(part, 2);
    // Nothing was written, so there is nothing for `stop` to put back.
    expect(part.style.minHeight).toBe('0px');
    expect(part.hasAttribute('data-sk-least')).toBe(false);
    stop();
  });
});

describe('watchLeastRows after a change', () => {
  it('measures again in the next frame, once for several changes', async () => {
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
    box.querySelector('li')?.remove();
    due[0]?.();
    // The rows left lie at 34 and 68: the second line ends at 98.
    expect(part.style.minHeight).toBe('142px');
    stop();
  });

  it('marks the part while its measure is on its way, the signal that a fit has not settled (K281)', async () => {
    const due: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => due.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const { part, box } = panelOf([0, 34, 68]);
    const stop = watchLeastRows(part, 2);
    expect(part.hasAttribute('data-sk-fit-pending')).toBe(false);
    box.querySelector('li')?.append('x');
    await Promise.resolve();
    expect(part.hasAttribute('data-sk-fit-pending')).toBe(true);
    due[0]?.();
    expect(part.hasAttribute('data-sk-fit-pending')).toBe(false);
    box.querySelector('li')?.append('y');
    await Promise.resolve();
    stop();
    expect(part.hasAttribute('data-sk-fit-pending')).toBe(false);
  });

  it('puts the box where it was after a measure', () => {
    const { part, box } = panelOf([0, 34, 68]);
    let at = 50;
    Object.defineProperty(box, 'scrollTop', { get: () => at, set: (to: number) => (at = to) });
    for (const row of box.querySelectorAll('li')) {
      const place = row.getBoundingClientRect.bind(row);
      row.getBoundingClientRect = () => {
        at = 0;
        return place();
      };
    }
    const stop = watchLeastRows(part, 2);
    expect(at).toBe(50);
    stop();
  });
});

describe('renewLeast, many lists', () => {
  it('puts every part back before it reads any box, so the screen is laid out once for the reads', () => {
    const { part, box } = panelOf([0, 34, 68]);
    const other = part.cloneNode(true) as HTMLElement;
    document.body.append(other);
    const otherBox = other.querySelector<HTMLElement>('.sk-scroll-box') as HTMLElement;
    // The clone has no places of its own yet (panelOf set them on the first).
    place(other, otherBox, [0, 34, 68]);
    const stopOne = watchLeastRows(part, 1);
    const stopTwo = watchLeastRows(other, 1);
    const seen: string[] = [];
    for (const [name, one] of [
      ['a', box],
      ['b', otherBox],
    ] as const) {
      Object.defineProperty(one, 'scrollTop', {
        configurable: true,
        get: () => {
          seen.push(`read ${name}`);
          return 0;
        },
        set: () => undefined,
      });
    }
    for (const [name, around] of [
      ['a', part],
      ['b', other],
    ] as const) {
      Object.defineProperty(around.style, 'minHeight', {
        configurable: true,
        get: () => '',
        set: () => void seen.push(`write ${name}`),
      });
    }
    renewLeast(document.body);
    // Where the boxes are scrolled is noted (no read), and both parts are written before the first box is read.
    expect(seen.slice(0, 3)).toEqual(['write a', 'write b', 'read a']);
    stopOne();
    stopTwo();
  });
});

describe('watchLeastRows and the fit', () => {
  it('measures again when the fit asks, and not after it was stopped', () => {
    const { part, box } = panelOf([0, 34, 68]);
    const stop = watchLeastRows(part, 1);
    (box.querySelector('li') as HTMLElement).style.position = 'sticky';
    renewLeast(document.body);
    expect(part.style.minHeight).toBe('108px');
    stop();
    renewLeast(document.body);
    expect(part.style.minHeight).toBe('0px');
  });

  it('tells the fit of a least height that grew, not of one that stayed', () => {
    const { part } = panelOf([0, 34, 68]);
    const heard = vi.fn();
    document.body.addEventListener(DRAW_EVENT, heard);
    const sized: Array<() => void> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(run: () => void) {
          sized.push(run);
        }
        observe(): void {}
        disconnect(): void {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
      run();
      return 0;
    });
    const stop = watchLeastRows(part, 1);
    for (const resize of sized) resize();
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    document.body.removeEventListener(DRAW_EVENT, heard);
  });
});
