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
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { carryStrip } from './scrollStrip.js';

// Chromium has `userAgentData`; jsdom does not, so the tests give it one, as the browser the carry is for.
beforeEach(() => {
  Object.defineProperty(navigator, 'userAgentData', { value: {}, configurable: true });
});

afterEach(() => {
  document.body.innerHTML = '';
  Reflect.deleteProperty(navigator, 'userAgentData');
});

// A box of 100 px over rows of 300 px with a strip of 20 px (its bottom border, from y 100 to 120).
function boxOf(scrollHeight = 300) {
  const box = document.createElement('div');
  box.innerHTML = '<ul><li></li></ul>';
  document.body.append(box);
  let at = 0;
  Object.defineProperties(box, {
    scrollTop: { get: () => at, set: (to: number) => (at = to) },
    scrollHeight: { value: scrollHeight },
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

// A touch event at the given places (jsdom has no Touch: the list is set by hand).
function touch(
  target: Element,
  type: string,
  places: Array<[number, number]>,
  cancelable = true,
): Event {
  const event = new Event(type, { bubbles: true, cancelable });
  const touches = places.map(([clientX, clientY]) => ({ clientX, clientY }));
  Object.defineProperty(event, 'touches', { value: touches });
  target.dispatchEvent(event);
  return event;
}

describe('carryStrip, a swipe', () => {
  it('follows the finger from the touch slop on, as far as the rows do, and says the browser need not', () => {
    const box = boxOf();
    carryStrip(box);
    touch(box, 'touchstart', [[50, 110]]);
    // Inside the slop (15 px): the box does not move yet, but the browser is already held back.
    expect(touch(box, 'touchmove', [[50, 100]]).defaultPrevented).toBe(true);
    expect(box.scrollTop).toBe(0);
    // 150 px up: 135 of them move the box, as a swipe on the rows does.
    expect(touch(box, 'touchmove', [[50, -40]]).defaultPrevented).toBe(true);
    expect(box.scrollTop).toBe(135);
    // The finger goes back 50 px: the box goes with it.
    touch(box, 'touchmove', [[50, 10]]);
    expect(box.scrollTop).toBe(85);
  });

  it('follows a swipe down, and keeps inside the range', () => {
    const box = boxOf();
    box.scrollTop = 150;
    carryStrip(box);
    touch(box, 'touchstart', [[50, 110]]);
    touch(box, 'touchmove', [[50, 210]]);
    expect(box.scrollTop).toBe(65);
    touch(box, 'touchmove', [[50, 900]]);
    expect(box.scrollTop).toBe(0);
    touch(box, 'touchmove', [[50, -900]]);
    expect(box.scrollTop).toBe(200);
  });

  it('takes a swipe whose touch the browser gave to a control near the strip', () => {
    const box = boxOf();
    carryStrip(box);
    const row = box.querySelector('li') as HTMLElement;
    touch(row, 'touchstart', [[50, 110]]);
    touch(row, 'touchmove', [[50, 10]]);
    expect(box.scrollTop).toBe(85);
  });

  it('stops where the finger leaves it', () => {
    const box = boxOf();
    carryStrip(box);
    touch(box, 'touchstart', [[50, 110]]);
    touch(box, 'touchmove', [[50, 10]]);
    touch(box, 'touchend', []);
    touch(box, 'touchmove', [[50, -90]]);
    expect(box.scrollTop).toBe(85);
  });

  it('moves the box also when the browser no longer lets the swipe be stopped, and leaves the page alone', () => {
    const box = boxOf();
    carryStrip(box);
    touch(box, 'touchstart', [[50, 110]]);
    touch(box, 'touchmove', [[50, 10]], false);
    expect(box.scrollTop).toBe(85);
    carryStrip(document.documentElement)();
  });
});

describe('carryStrip, a swipe that is not its own', () => {
  it('leaves what is not a swipe on the strip to the browser', () => {
    const box = boxOf();
    carryStrip(box);
    const row = box.querySelector('li') as HTMLElement;
    const starts: Array<[Element, Array<[number, number]>]> = [
      [row, [[50, 90]]],
      [box, [[50, 90]]],
      [
        box,
        [
          [50, 110],
          [60, 110],
        ],
      ],
      [box, []],
    ];
    for (const [target, places] of starts) {
      touch(target, 'touchstart', places);
      const event = touch(box, 'touchmove', [[50, -80]]);
      expect([box.scrollTop, event.defaultPrevented]).toEqual([0, false]);
    }
    // A swipe that goes sideways, a second finger that comes down, and a touch that is cancelled.
    touch(box, 'touchstart', [[50, 110]]);
    touch(box, 'touchmove', [[0, 100]]);
    touch(box, 'touchmove', [[0, -80]]);
    touch(box, 'touchstart', [[50, 110]]);
    touch(box, 'touchmove', [[50, 60]]);
    touch(box, 'touchmove', [
      [50, 60],
      [70, 60],
    ]);
    touch(box, 'touchmove', [[50, -80]]);
    touch(box, 'touchstart', [[50, 110]]);
    touch(box, 'touchcancel', []);
    touch(box, 'touchmove', [[50, -80]]);
    // Only the second swipe, before the second finger, moved the box: 110 - 15 - 60.
    expect(box.scrollTop).toBe(35);
  });

  it('does not take a swipe on a box that has nowhere to go, and stops listening', () => {
    const still = boxOf(100);
    carryStrip(still);
    touch(still, 'touchstart', [[50, 110]]);
    touch(still, 'touchmove', [[50, -80]]);
    expect(still.scrollTop).toBe(0);
    const box = boxOf();
    carryStrip(box)();
    touch(box, 'touchstart', [[50, 110]]);
    touch(box, 'touchmove', [[50, -80]]);
    expect(box.scrollTop).toBe(0);
  });
});

describe('carryStrip, a wheel', () => {
  it('moves the box by the distance of a wheel over its strip, and says the browser need not', () => {
    const box = boxOf();
    carryStrip(box);
    const event = wheel(box, { deltaY: 67, clientY: 110 });
    expect([box.scrollTop, event.defaultPrevented]).toEqual([67, true]);
    wheel(box, { deltaY: -17, clientY: 110 });
    expect(box.scrollTop).toBe(50);
  });

  it('gives a wheel in pixels the display scale back, as the browser does over the rows', () => {
    const box = boxOf();
    vi.stubGlobal('devicePixelRatio', 1.5);
    carryStrip(box);
    // 100 px asked of the wheel reach the page as 67 at a scale of 1.5.
    wheel(box, { deltaY: 60, clientY: 110 });
    expect(box.scrollTop).toBe(90);
    vi.unstubAllGlobals();
  });

  it('takes a wheel in lines and in pages', () => {
    const box = boxOf();
    carryStrip(box);
    wheel(box, { deltaY: 1, deltaMode: 1, clientY: 110 });
    expect(box.scrollTop).toBe(40);
    wheel(box, { deltaY: 1, deltaMode: 2, clientY: 110 });
    expect(box.scrollTop).toBe(140);
  });
});

describe('carryStrip, a wheel that is not its own', () => {
  it('stays inside the box’s range', () => {
    const box = boxOf();
    carryStrip(box);
    wheel(box, { deltaY: 900, clientY: 110 });
    expect(box.scrollTop).toBe(200);
    wheel(box, { deltaY: -900, clientY: 110 });
    expect(box.scrollTop).toBe(0);
  });

  it('leaves what is not its own to the browser', () => {
    const box = boxOf();
    carryStrip(box);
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

  it('leaves a wheel and a swipe to Firefox and WebKit, which scroll the strip themselves', () => {
    Reflect.deleteProperty(navigator, 'userAgentData');
    const box = boxOf();
    carryStrip(box);
    const event = wheel(box, { deltaY: 50, clientY: 110 });
    touch(box, 'touchstart', [[50, 110]]);
    touch(box, 'touchmove', [[50, -80]]);
    expect([box.scrollTop, event.defaultPrevented]).toEqual([0, false]);
  });

  it('stops listening', () => {
    const box = boxOf();
    carryStrip(box)();
    wheel(box, { deltaY: 50, clientY: 110 });
    expect(box.scrollTop).toBe(0);
  });
});
