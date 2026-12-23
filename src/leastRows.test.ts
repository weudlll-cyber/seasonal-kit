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

import { LEAST_ASK, stepLeast } from './fitScroll.js';
import { watchLeastRows } from './leastRows.js';
import { DRAW_EVENT } from './refit.js';
import { set } from './foldRoom.js';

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
// `after` is a line that is no row, after the rows inside the box (its top below the box's top, its style).
function panelOf(tops: readonly number[], after?: { top: number; style?: string }) {
  const items = tops.map(() => '<li></li>').join('');
  const note =
    after === undefined ? '' : `<p id="note" style="${after.style ?? ''}">a team line</p>`;
  document.body.innerHTML = `<section style="min-height: 0px"><h2></h2><div class="sk-scroll-box" style="--sk-scroll-fade-height: 22px"><ul>${items}</ul>${note}</div></section>`;
  const noteEl = document.getElementById('note');
  if (noteEl !== null && after !== undefined) {
    noteEl.getBoundingClientRect = () => new DOMRect(0, 40 + after.top, 100, 20);
  }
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
});

describe('watchLeastRows with content that is no row (v0.66.5)', () => {
  // Mini Games' team line after the third placing made the box scroll with no strip counted.
  it('counts the strip where a line that is no row follows the counted rows', () => {
    const { part } = panelOf([0, 34, 68], { top: 102 });
    const stop = watchLeastRows(part, 3);
    // 44 around the box, 98 of rows, 22 of the strip.
    expect(part.style.minHeight).toBe('164px');
    stop();
  });

  it('counts no strip for a line that is out of flow, pinned, inside a row or has no height', () => {
    for (const style of ['position: absolute', 'position: sticky', 'position: fixed']) {
      const { part } = panelOf([0, 34, 68], { top: 102, style });
      watchLeastRows(part, 3)();
      expect(part.style.minHeight).toBe('0px');
      const again = watchLeastRows(part, 3);
      expect(part.style.minHeight).toBe('142px');
      again();
    }
    const inside = panelOf([0, 34, 68]);
    const span = document.createElement('span');
    span.getBoundingClientRect = () => new DOMRect(0, 40 + 120, 100, 20);
    inside.box.querySelector('li')?.append(span);
    const stop = watchLeastRows(inside.part, 3);
    expect(inside.part.style.minHeight).toBe('142px');
    stop();
    const flat = panelOf([0, 34, 68], { top: 102 });
    (document.getElementById('note') as HTMLElement).getBoundingClientRect = () =>
      new DOMRect(0, 40 + 102, 100, 0);
    expect(watchLeastRows(flat.part, 3)).toBeTypeOf('function');
    expect(flat.part.style.minHeight).toBe('142px');
  });
});

describe('watchLeastRows, head rows and empty boxes', () => {
  it('leaves out a head row and measures rows without what the fold set', () => {
    const { part, box } = panelOf([0, 34, 68]);
    (box.querySelector('li') as HTMLElement).dataset['skRow'] = 'head';
    set(box, box, 'row-gap', '4px');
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

describe('watchLeastRows and the fit (v0.66.2)', () => {
  it('asks for no fit where only a size changed, and counts no sticky row', () => {
    const sized: Array<() => void> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(heard: () => void) {
          sized.push(heard);
        }
        observe(): void {}
        disconnect(): void {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
      run();
      return 0;
    });
    const { part, box } = panelOf([0, 34, 68]);
    const heard = vi.fn();
    document.body.addEventListener(DRAW_EVENT, heard);
    const stop = watchLeastRows(part, 1);
    const first = box.querySelector('li') as HTMLElement;
    first.style.position = 'sticky';
    for (const resize of sized) resize();
    // The second row is the first that counts: a higher least, and no word to the fit.
    expect([part.style.minHeight, heard.mock.calls.length]).toEqual(['130px', 1]);
    stop();
    document.body.removeEventListener(DRAW_EVENT, heard);
  });
});

describe('watchLeastRows, asked by the fit (v0.66.2)', () => {
  it('measures again when the fit asks, and not after it was stopped', () => {
    const { part, box } = panelOf([0, 34, 68]);
    const stop = watchLeastRows(part, 1);
    const first = box.querySelector('li') as HTMLElement;
    first.style.position = 'sticky';
    part.dispatchEvent(new Event(LEAST_ASK));
    expect(part.style.minHeight).toBe('130px');
    stop();
    part.dispatchEvent(new Event(LEAST_ASK));
    // The part's own again, and no more measuring.
    expect(part.style.minHeight).toBe('0px');
  });

  it('tells the fit of a least height that grew, not of one that stayed or shrank', () => {
    const { part } = panelOf([0, 34, 68]);
    const heard = vi.fn();
    document.body.addEventListener(DRAW_EVENT, heard);
    watchLeastRows(part, 1)();
    expect(heard).toHaveBeenCalledTimes(1);
    part.setAttribute('data-sk-least', '96');
    watchLeastRows(part, 1)();
    expect(heard).toHaveBeenCalledTimes(1);
    document.body.removeEventListener(DRAW_EVENT, heard);
  });

  it('tells the fit of a least height that shrank only while the screen stands at its floor (v0.67.0)', () => {
    const { part } = panelOf([0, 34, 68]);
    const heard = vi.fn();
    document.body.addEventListener(DRAW_EVENT, heard);
    part.setAttribute('data-sk-least', '900');
    watchLeastRows(part, 1)();
    expect(heard).not.toHaveBeenCalled();
    document.body.setAttribute('data-sk-fit-floor', '');
    part.setAttribute('data-sk-least', '900');
    watchLeastRows(part, 1)();
    expect(heard).toHaveBeenCalledTimes(1);
    document.body.removeAttribute('data-sk-fit-floor');
    document.body.removeEventListener(DRAW_EVENT, heard);
  });

  it('gives way to the first line and back, and keeps what was given over a new measure', async () => {
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
      run();
      return 0;
    });
    const { part, box } = panelOf([0, 34, 68]);
    const stop = watchLeastRows(part, 2);
    stepLeast(document.body, true);
    // 44 around the box, 30 of the first row, 22 of the strip.
    expect(part.style.minHeight).toBe('96px');
    box.querySelector('li')?.append('x');
    await Promise.resolve();
    expect(part.style.minHeight).toBe('96px');
    stepLeast(document.body, false);
    expect(part.style.minHeight).toBe('130px');
    stop();
    expect(part.hasAttribute('data-sk-least-first')).toBe(false);
  });
});

describe('watchLeastRows in a slot a panel cuts (v0.66.11)', () => {
  // The part is laid 44 + 64 + 22 = 130 px from y 0; a panel around it that clips ends at `edge`.
  function inPanel(overflowY: string, edge: number): HTMLElement {
    const { part } = panelOf([0, 0, 34, 34, 68]);
    const panel = document.createElement('div');
    panel.style.overflowY = overflowY;
    panel.getBoundingClientRect = () => new DOMRect(0, 0, 100, edge);
    Object.defineProperty(panel, 'clientHeight', { get: () => edge });
    part.before(panel);
    panel.append(part);
    part.getBoundingClientRect = () => new DOMRect(0, 0, 100, 130);
    return part;
  }

  it('takes the slot where a panel that clips ends above its least height', () => {
    const part = inPanel('hidden', 100);
    const stop = watchLeastRows(part, 2);
    expect(part.style.minHeight).toBe('214px');
    // The attribute stays what the part needs: the fit and the next measure read that.
    expect(part.getAttribute('data-sk-least')).toBe('130');
    stop();
  });

  it('keeps the least height where the panel holds it', () => {
    const part = inPanel('hidden', 200);
    const stop = watchLeastRows(part, 2);
    expect(part.style.minHeight).toBe('130px');
    stop();
  });

  it('keeps it where the panel scrolls and shows the rest', () => {
    const part = inPanel('auto', 100);
    const stop = watchLeastRows(part, 2);
    expect(part.style.minHeight).toBe('130px');
    stop();
  });
});

describe('watchLeastRows leaves the position of a box as it found it (v0.66.8)', () => {
  // A box scrolled to its end, measured while its rows have no room and its content is shorter: the
  // browser pulls it up (here: any row asked for its place while the room is lifted does so).
  it('puts a position the measure disturbed back', () => {
    const { part, box } = panelOf([0, 34, 68, 102, 136]);
    let at = 50;
    Object.defineProperty(box, 'scrollTop', { get: () => at, set: (to: number) => (at = to) });
    for (const row of box.querySelectorAll('li')) {
      const place = row.getBoundingClientRect.bind(row);
      row.getBoundingClientRect = () => {
        // The lifted room: a row has none of its own.
        if (row.style.minHeight === '') at = Math.min(at, 40);
        return place();
      };
    }
    set(box, box, 'row-gap', '4px');
    const stop = watchLeastRows(part, 2);
    expect(at).toBe(50);
    stop();
  });

  // The box is taller while its least height is lifted (Mini Games' ranking at 390 px: 83 px for 65), so a
  // position written then is cut to what that height allows: the position goes back once the least height
  // is written and the box has its height again.
  it('puts it back when the box has its height again', () => {
    const { part, box } = panelOf([0, 34, 68, 102, 136]);
    let at = 50;
    Object.defineProperty(box, 'scrollTop', {
      get: () => at,
      // A box without its least height is taller, and so can scroll less far.
      set: (to: number) => (at = Math.min(to, part.style.minHeight === '0px' ? 40 : 100)),
    });
    for (const row of box.querySelectorAll('li')) {
      const place = row.getBoundingClientRect.bind(row);
      row.getBoundingClientRect = () => {
        if (row.style.minHeight === '') at = Math.min(at, 40);
        return place();
      };
    }
    set(box, box, 'row-gap', '4px');
    const stop = watchLeastRows(part, 2);
    expect(at).toBe(50);
    stop();
  });
});
