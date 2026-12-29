// @vitest-environment jsdom
/**
 * @file   src/fitMeasure.test.ts
 * @brief  What a fitted screen's parts take of its box: the reading of the height and the width (prototype "simple fit").
 *
 * Responsibility: `measure` reads how far the fixed parts reach and the box's room, on the tighter axis; names the
 *                 parts (the marked ones, else the children but text for screen readers); reads a part flush with the
 *                 box's edge at its natural height; turns a flex column's growth off for the reading and puts it
 *                 back; counts the root's padding after its last part; says `collapsed` for a box with no height and
 *                 content; asks a least height for its renewal. jsdom lays nothing out: the boxes' sizes are given.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { limitOf, measure, naturalBottoms, ungrow } from './fitMeasure.js';
import { renewLeast } from './leastRows.js';

vi.mock('./leastRows.js', () => ({ renewLeast: vi.fn() }));

afterEach(() => {
  document.body.innerHTML = '';
});

type Rect = readonly [left: number, top: number, width: number, height: number];

// Gives an element the size layout would: its rect, and the client and scroll sizes of a box.
function lay(el: HTMLElement, [left, top, width, height]: Rect, scroll = height): void {
  el.getBoundingClientRect = () => new DOMRect(left, top, width, height);
  Object.defineProperty(el, 'clientWidth', { value: width, configurable: true });
  Object.defineProperty(el, 'clientHeight', { value: height, configurable: true });
  Object.defineProperty(el, 'scrollHeight', { value: scroll, configurable: true });
  el.getClientRects = () => [new DOMRect(left, top, width, height)] as unknown as DOMRectList;
}

function screen(
  html: string,
  box: Rect = [0, 0, 400, 300],
): { root: HTMLElement; box: HTMLElement } {
  document.body.innerHTML = `<div id="box"><div id="root">${html}</div></div>`;
  const outer = document.getElementById('box') as HTMLElement;
  lay(outer, box);
  const root = document.getElementById('root') as HTMLElement;
  lay(root, box);
  return { root, box: outer };
}

describe('limitOf', () => {
  it('is the room and one tolerance of float noise', () => {
    expect(limitOf({ used: 0, room: 300 })).toBeCloseTo(300.05, 6);
    expect(limitOf({ used: 0, room: 0 })).toBeCloseTo(0.05, 6);
  });
});

describe('measure', () => {
  it('reads how far the parts reach down, in the box content, and its room', () => {
    const { root, box } = screen('<p id="a"></p><p id="b"></p>');
    lay(document.getElementById('a') as HTMLElement, [0, 0, 100, 80]);
    lay(document.getElementById('b') as HTMLElement, [0, 90, 100, 60]);
    expect(measure(root, box)).toEqual({ used: 150, room: 300 });
  });

  it('takes the marked parts, else the children but the text for screen readers', () => {
    const { root, box } = screen(
      '<p id="a"></p><p id="reader" style="overflow: hidden"></p><div><p id="deep" data-sk-fit-fixed></p></div>',
    );
    lay(document.getElementById('a') as HTMLElement, [0, 0, 10, 200]);
    lay(document.getElementById('deep') as HTMLElement, [0, 0, 10, 40]);
    expect(measure(root, box).used).toBe(40);
    document.getElementById('deep')?.removeAttribute('data-sk-fit-fixed');
    const reader = document.getElementById('reader') as HTMLElement;
    lay(reader, [0, 0, 1, 1]);
    lay(document.querySelector('div > div') as HTMLElement, [0, 0, 10, 30]);
    expect(measure(root, box).used).toBe(200);
  });

  it('is decided by the width where that is the tighter axis', () => {
    const { root, box } = screen('<p id="a"></p>');
    lay(document.getElementById('a') as HTMLElement, [0, 0, 520, 40]);
    expect(measure(root, box)).toEqual({ used: 520, room: 400 });
  });

  it('counts the root’s padding after its last part where the root is not the box', () => {
    const { root, box } = screen('<p id="a"></p>');
    root.style.paddingBottom = '12px';
    root.style.borderBottom = '3px solid';
    lay(document.getElementById('a') as HTMLElement, [0, 0, 100, 100]);
    expect(measure(root, box).used).toBe(115);
  });

  it('says a box with no height around content has collapsed, whatever its parts reach', () => {
    const { root, box } = screen('<p id="a"></p>', [0, 0, 400, 0]);
    lay(box, [0, 0, 400, 0], 90);
    lay(document.getElementById('a') as HTMLElement, [0, 0, 100, 60]);
    expect(measure(root, box)).toEqual({ used: 90, room: 0, collapsed: true });
  });

  it('reads a part that ends flush with the box at its natural height, its own style put back', () => {
    const { root, box } = screen('<p id="a" style="height: 10px"></p>');
    const part = document.getElementById('a') as HTMLElement;
    part.getBoundingClientRect = () =>
      part.style.height === 'auto' ? new DOMRect(0, 0, 100, 120) : new DOMRect(0, 0, 100, 300);
    expect(measure(root, box).used).toBe(120);
    expect(part.style.height).toBe('10px');
  });
});

describe('measure, the room of a box', () => {
  it('gives a box taller than the box that scrolls around it only what that box shows below its top', () => {
    const { root, box } = screen('<p id="a"></p>', [0, 0, 400, 900]);
    lay(document.getElementById('a') as HTMLElement, [0, 0, 100, 880]);
    const clip = document.createElement('div');
    clip.style.overflowY = 'auto';
    document.body.append(clip);
    clip.append(box);
    lay(clip, [0, 0, 400, 500]);
    // The box stands 50 px down in the content, which is scrolled by 100: it shows 50 px above the clipping box's top.
    clip.scrollTop = 100;
    box.getBoundingClientRect = () => new DOMRect(0, -50, 400, 900);
    expect(measure(root, box).room).toBe(450);
    // A box that is not taller than the one around it has its own height.
    lay(box, [0, 0, 400, 400]);
    expect(measure(root, box).room).toBe(400);
  });

  it('counts a box over where the box that clips it leaves it no room, as one with no height of its own (K279)', () => {
    const { root, box } = screen('<p id="a"></p>', [0, 0, 400, 900]);
    lay(document.getElementById('a') as HTMLElement, [0, 520, 100, 380]);
    const clip = document.createElement('div');
    clip.style.overflowY = 'auto';
    document.body.append(clip);
    clip.append(box);
    lay(clip, [0, 0, 400, 500]);
    // The box is 900 px high and stands 520 px down in a box that shows 500: nothing of it shows, and content stands in it.
    box.getBoundingClientRect = () => new DOMRect(0, 520, 400, 900);
    expect(measure(root, box)).toMatchObject({ room: 0, collapsed: true });
  });

  it('skips an ancestor that has no box of its own (display: contents): its height of 0 is no room', () => {
    const { root, box } = screen('<p id="a"></p>', [0, 0, 400, 300]);
    lay(document.getElementById('a') as HTMLElement, [0, 0, 100, 500]);
    const wrap = document.createElement('div');
    wrap.style.overflowY = 'auto';
    document.body.append(wrap);
    wrap.append(box);
    // Laid out nowhere: no client rects, no height.
    wrap.getClientRects = () => [] as unknown as DOMRectList;
    Object.defineProperty(wrap, 'clientHeight', { value: 0, configurable: true });
    expect(measure(root, box).room).toBe(300);
  });
});

describe('measure, the room as layout fractions', () => {
  it('reads the room as the fraction layout gives it, not the whole number the client size rounds to', () => {
    const { root, box } = screen('<p id="a"></p>', [0, 0, 400.4, 242.23]);
    lay(document.getElementById('a') as HTMLElement, [0, 0, 100, 242.23]);
    Object.defineProperty(box, 'clientHeight', { value: 242, configurable: true });
    Object.defineProperty(box, 'clientWidth', { value: 400, configurable: true });
    // A box as high as its content is not over by the rounding of its client height.
    const fitting = measure(root, box);
    expect(fitting.room).toBeCloseTo(242.23, 6);
    expect(fitting.used).toBeLessThanOrEqual(limitOf(fitting));
    // A real overflow is over.
    lay(document.getElementById('a') as HTMLElement, [0, 0, 100, 242.4]);
    const over = measure(root, box);
    expect(over.used).toBeGreaterThan(limitOf(over));
  });

  it('takes the borders and the scrollbar of the other axis off the room', () => {
    const { root, box } = screen('<p id="a"></p>', [0, 0, 400, 300]);
    box.style.borderTop = '2px solid';
    box.style.borderBottom = '2px solid';
    // 304 px of rect, 4 of borders, a 15 px bar: offset 304, client 285.
    box.getBoundingClientRect = () => new DOMRect(0, 0, 400, 304);
    Object.defineProperty(box, 'offsetHeight', { value: 304, configurable: true });
    Object.defineProperty(box, 'clientHeight', { value: 285, configurable: true });
    expect(measure(root, box).room).toBe(285);
  });
});

describe('measure, the lists', () => {
  it('has the lists renew their least heights before it reads', () => {
    const { root, box } = screen('<p id="a"></p>');
    measure(root, box);
    expect(renewLeast).toHaveBeenCalledWith(root);
  });
});

describe('ungrow and naturalBottoms', () => {
  const column = (child: string): HTMLElement => {
    document.body.innerHTML = `<div id="col" style="display: flex; flex-direction: column">${child}</div>`;
    return document.getElementById('col') as HTMLElement;
  };

  it('turns the growth of a part of a flex column off and puts it back, and the scroll of its box', () => {
    const col = column('<p id="a" style="flex-grow: 1"></p><p id="b"></p>');
    const [a, b] = [document.getElementById('a'), document.getElementById('b')] as HTMLElement[];
    col.scrollTop = 7;
    const restore = ungrow([a as HTMLElement, b as HTMLElement], col);
    expect((a as HTMLElement).style.flexGrow).toBe('0');
    col.scrollTop = 0;
    restore();
    expect((a as HTMLElement).style.flexGrow).toBe('1');
    expect(col.scrollTop).toBe(7);
  });

  it('leaves a part that is no flex column’s alone', () => {
    document.body.innerHTML = '<div><p id="a" style="flex-grow: 1"></p></div>';
    const a = document.getElementById('a') as HTMLElement;
    ungrow([a], document.body)();
    expect(a.style.flexGrow).toBe('1');
  });

  it('keeps a drawing box’s own least height while it reads the natural bottom', () => {
    document.body.innerHTML = '<div data-sk-draw style="min-height: 40px"></div>';
    const part = document.querySelector('[data-sk-draw]') as HTMLElement;
    let during = '';
    part.getBoundingClientRect = () => {
      during = part.style.minHeight;
      return new DOMRect(0, 0, 10, 40);
    };
    expect(naturalBottoms([[part, 5]])).toEqual([45]);
    expect(during).toBe('40px');
  });
});
