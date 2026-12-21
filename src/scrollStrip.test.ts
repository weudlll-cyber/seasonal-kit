// @vitest-environment jsdom
/**
 * @file   src/scrollStrip.test.ts
 * @brief  A wheel over a scroll box's strip scrolls the box (v0.66.8).
 *
 * Responsibility: `carryStripWheel` moves the box by the wheel's distance when the wheel is on the box itself, below its
 *                 padding box (px, lines and pages), keeps the position inside the box's range, leaves a wheel on
 *                 a row, one with the control key (a zoom), one that would not move the box and a horizontal one
 *                 to the browser, and stops listening. jsdom lays nothing out: the box's places are set by hand.
 *                 The real browser at 1.5 and 2: showcase/wholeRowsScroll.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (BACKLOG 180).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { carryStripWheel } from './scrollStrip.js';

afterEach(() => {
  document.body.innerHTML = '';
});

// A box of 100 px over rows of 300 px with a strip of 20 px (its bottom border, from y 100 to 120).
function boxOf() {
  const box = document.createElement('div');
  box.innerHTML = '<ul><li></li></ul>';
  document.body.append(box);
  let at = 0;
  Object.defineProperties(box, {
    scrollTop: { get: () => at, set: (to: number) => (at = to) },
    scrollHeight: { value: 300 },
    clientHeight: { value: 100 },
    clientTop: { value: 0 },
  });
  box.getBoundingClientRect = () => ({ top: 0, bottom: 120, height: 120 }) as DOMRect;
  return box;
}

function wheel(target: Element, init: WheelEventInit): WheelEvent {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

describe('carryStripWheel', () => {
  it('moves the box by the distance of a wheel over its strip, and says the browser need not', () => {
    const box = boxOf();
    carryStripWheel(box);
    const event = wheel(box, { deltaY: 67, clientY: 110 });
    expect([box.scrollTop, event.defaultPrevented]).toEqual([67, true]);
    wheel(box, { deltaY: -17, clientY: 110 });
    expect(box.scrollTop).toBe(50);
  });

  it('gives a wheel in pixels the display scale back, as the browser does over the rows', () => {
    const box = boxOf();
    vi.stubGlobal('devicePixelRatio', 1.5);
    carryStripWheel(box);
    // 100 px asked of the wheel reach the page as 67 at a scale of 1.5.
    wheel(box, { deltaY: 60, clientY: 110 });
    expect(box.scrollTop).toBe(90);
    vi.unstubAllGlobals();
  });

  it('takes a wheel in lines and in pages', () => {
    const box = boxOf();
    carryStripWheel(box);
    wheel(box, { deltaY: 1, deltaMode: 1, clientY: 110 });
    expect(box.scrollTop).toBe(40);
    wheel(box, { deltaY: 1, deltaMode: 2, clientY: 110 });
    expect(box.scrollTop).toBe(140);
  });
});

describe('carryStripWheel, what it leaves alone', () => {
  it('stays inside the box’s range', () => {
    const box = boxOf();
    carryStripWheel(box);
    wheel(box, { deltaY: 900, clientY: 110 });
    expect(box.scrollTop).toBe(200);
    wheel(box, { deltaY: -900, clientY: 110 });
    expect(box.scrollTop).toBe(0);
  });

  it('leaves what is not its own to the browser', () => {
    const box = boxOf();
    carryStripWheel(box);
    // On a row, above the strip (the browser scrolls it), with the control key (a zoom), straight sideways,
    // and where the box cannot move any further.
    const row = box.querySelector('li') as HTMLElement;
    const cases: Array<[Element, WheelEventInit]> = [
      [row, { deltaY: 50, clientY: 110 }],
      [box, { deltaY: 50, clientY: 90 }],
      [box, { deltaY: 50, clientY: 110, ctrlKey: true }],
      [box, { deltaY: 0, deltaX: 50, clientY: 110 }],
      [box, { deltaY: -50, clientY: 110 }],
    ];
    for (const [target, init] of cases) {
      const event = wheel(target, init);
      expect([box.scrollTop, event.defaultPrevented]).toEqual([0, false]);
    }
  });

  it('stops listening', () => {
    const box = boxOf();
    carryStripWheel(box)();
    wheel(box, { deltaY: 50, clientY: 110 });
    expect(box.scrollTop).toBe(0);
  });
});
