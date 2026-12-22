// @vitest-environment jsdom
/**
 * @file   src/wholeRowsScroll.test.ts
 * @brief  The whole-rows watcher and a user's scroll (v0.66.8, BACKLOG 180).
 *
 * Responsibility: a scroll is not answered: nothing is written when it ends, a box a user has scrolled
 *                 (wheel, touch that moves, scroll keys, a press on its scrollbar) is never moved or
 *                 cut again by what its rows do, and is laid out anew only where it is resized, its
 *                 strip comes or it is fitted, its position kept; a screen no user has scrolled moves
 *                 a cut top row to the nearest row start. jsdom lays nothing out: places are set by hand.
 *                 A real browser: showcase/wholeRowsScroll.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (BACKLOG 180).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// jsdom lays nothing out: the box counts as limited, as it was judged before ./scrollLimit (v0.66.11).
vi.mock('./scrollLimit.js', () => ({ limited: () => true }));

import { refitted } from './refit.js';
import { watchWholeRows } from './wholeRows.js';

let frames: (() => void)[] = [];
let resized: ((reported: unknown[]) => void)[] = [];
let room = 100;

const frame = (): void => {
  const due = frames;
  frames = [];
  for (const run of due) run();
};

const rect = (top: number, height: number): DOMRect =>
  ({ top, bottom: top + height, height, left: 0 }) as DOMRect;

// A box of `room` px over ten rows of 30, laid out top to bottom, whose scroll position is a variable.
function scrolled() {
  const box = document.createElement('div');
  box.innerHTML = `<ul>${'<li></li>'.repeat(10)}</ul>`;
  box.dataset['skScrolls'] = 'true';
  document.body.append(box);
  const cut = (): number => Number.parseFloat(box.style.getPropertyValue('--sk-scroll-cut')) || 0;
  let at = 0;
  Object.defineProperties(box, {
    clientHeight: { get: () => room - cut() },
    scrollHeight: { get: () => 300 },
    offsetHeight: { get: () => room },
    clientTop: { get: () => 0 },
    scrollTop: { get: () => at, set: (to: number) => (at = to) },
  });
  box.getBoundingClientRect = () => rect(0, room);
  box.querySelectorAll('li').forEach((row, i) => {
    row.getBoundingClientRect = () => rect(i * 30 - at, 30);
  });
  watchWholeRows(box);
  frame();
  return { box, cut, write: (to: number) => (at = to) };
}

beforeEach(() => {
  frames = [];
  resized = [];
  room = 100;
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: (reported: unknown[]) => void) {
        resized.push(cb);
      }
      observe(): void {}
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('watchWholeRows: a scroll is not answered', () => {
  it('moves a cut top row away where the screen is laid out anew and no user has scrolled it', () => {
    const { box, write } = scrolled();
    write(40);
    refitted(box, box);
    // The nearest row start, as no direction is known.
    expect(box.scrollTop).toBe(30);
    write(50);
    refitted(box, box);
    expect(box.scrollTop).toBe(60);
  });

  it('does nothing when a scroll ends, with or without `scrollend`', () => {
    const { box, cut, write } = scrolled();
    write(40);
    box.dispatchEvent(new Event('scroll'));
    box.dispatchEvent(new Event('scrollend'));
    expect(frames).toHaveLength(0);
    frame();
    expect([box.scrollTop, cut()]).toEqual([40, 10]);
  });

  it('never moves a box a user has scrolled, and leaves what its rows do alone', () => {
    const { box, cut, write } = scrolled();
    box.dispatchEvent(new Event('wheel'));
    write(40);
    box.dispatchEvent(new Event('scroll'));
    // Rows that come, and the size of a row or a pinned copy: no pass, no hidden row, no new cut.
    box.querySelector('ul')?.append(document.createElement('li'));
    for (const deliver of resized) deliver([{ target: box.firstElementChild }]);
    expect(frames).toHaveLength(0);
    const hidden = box.querySelectorAll('[style*="visibility"]').length;
    expect([box.scrollTop, cut(), hidden]).toEqual([40, 10, 0]);
  });
});

describe('watchWholeRows: what a user’s scroll is, and where a box is laid out anew', () => {
  it('hears a wheel, a touch that moves, the keys that scroll and the scrollbar, and no other input', () => {
    const heard = (make: () => Event): boolean => {
      const { box } = scrolled();
      box.dispatchEvent(make());
      for (const deliver of resized) deliver([{ target: box.firstElementChild }]);
      const frozen = frames.length === 0;
      frames = [];
      return frozen;
    };
    expect(heard(() => new Event('touchmove'))).toBe(true);
    expect(heard(() => new KeyboardEvent('keydown', { key: 'PageDown' }))).toBe(true);
    expect(heard(() => new KeyboardEvent('keydown', { key: 'a' }))).toBe(false);
    // The press: on the box's own scrollbar (right of its padding box), not on a row or the box's body.
    Object.defineProperties(HTMLElement.prototype, {
      clientLeft: { get: () => 0, configurable: true },
      clientWidth: { get: () => 90, configurable: true },
    });
    const press = (x: number) => (): Event => new MouseEvent('pointerdown', { clientX: x });
    expect(heard(press(95))).toBe(true);
    expect(heard(press(50))).toBe(false);
    delete (HTMLElement.prototype as { clientLeft?: number }).clientLeft;
    delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
  });

  it('does not lay a scrolled box out anew where its mark is written `false` and `true` again in one step', async () => {
    const { box, cut, write } = scrolled();
    box.dispatchEvent(new Event('wheel'));
    write(40);
    // As the kit's own watcher does where the floor comes at the end of a list.
    box.dataset['skScrolls'] = 'false';
    box.dataset['skScrolls'] = 'true';
    await Promise.resolve();
    expect([box.scrollTop, cut(), frames.length]).toEqual([40, 10, 0]);
  });

  it('lays a box a user scrolled out anew where it is resized, its strip comes or it is fitted', () => {
    const { box, cut, write } = scrolled();
    box.dispatchEvent(new Event('wheel'));
    write(40);
    room = 130;
    for (const deliver of resized) deliver([{ target: box }]);
    expect(frames).toHaveLength(1);
    frame();
    // The foot, cut for where the box stands; the position, where the user left it.
    expect([box.scrollTop, cut()]).toEqual([40, 20]);
    room = 100;
    refitted(box, box);
    expect([box.scrollTop, cut()]).toEqual([40, 20]);
  });
});
