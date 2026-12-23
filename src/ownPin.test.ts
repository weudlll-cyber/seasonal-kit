// @vitest-environment jsdom
/**
 * @file   src/ownPin.test.ts
 * @brief  The viewer's pinned row (BACKLOG 157).
 *
 * Responsibility: `watchOwnPin` says the row is not seen while it lies above or below the view, the same with
 *                 the copy shown and hidden, and takes its attribute off. jsdom lays nothing out: the places
 *                 are set by hand. A real browser: showcase/ownPin.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { watchOwnPin } from './ownPin.js';

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
    run();
    // No frame left to wait for.
    return 0;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

// A box of 100 px over rows of 20 px, the fifth the viewer's, with a copy of 20 px above them.
function boxOf(edge: 'top' | 'bottom' = 'top', high = 100) {
  const items = Array.from({ length: 10 }, (_, i) => `<li${i === 4 ? ' data-sk-own' : ''}></li>`);
  document.body.innerHTML = `<div><p data-sk-own-pin="${edge}"><span data-sk-own></span></p><ul>${items.join('')}</ul></div>`;
  const box = document.querySelector('div') as HTMLElement;
  const pin = document.querySelector('p') as HTMLElement;
  const own = document.querySelector('li[data-sk-own]') as HTMLElement;
  const copy = (): number => (box.getAttribute('data-sk-own-seen') === 'false' ? 20 : 0);
  Object.defineProperties(box, {
    scrollTop: { value: 0, writable: true },
    clientHeight: { get: () => high },
    scrollHeight: { get: () => 200 + copy() },
  });
  box.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  pin.getBoundingClientRect = () => new DOMRect(0, 0, 100, copy());
  const above = edge === 'top' ? copy : () => 0;
  own.getBoundingClientRect = () => new DOMRect(0, 80 + above() - box.scrollTop, 100, 20);
  const at = (scrollTop: number): string | null => {
    box.scrollTop = scrollTop;
    box.dispatchEvent(new Event('scroll'));
    return box.getAttribute('data-sk-own-seen');
  };
  return { box, at };
}

describe('watchOwnPin', () => {
  it('answers for a copy at any depth, not for one in a scroll box inside it (v0.66.2)', () => {
    document.body.innerHTML =
      '<div><table><tbody><tr data-sk-own-pin="top"></tr><tr data-sk-own></tr></tbody></table></div>';
    const box = document.querySelector('div') as HTMLElement;
    const stop = watchOwnPin(box);
    expect(box.getAttribute('data-sk-own-seen')).toBe('true');
    stop();
    document.body.innerHTML =
      '<div><ol class="sk-scroll-box"><li data-sk-own>1</li><li data-sk-own-pin="bottom">1</li></ol></div>';
    const outer = document.querySelector('div') as HTMLElement;
    const none = watchOwnPin(outer);
    expect(outer.hasAttribute('data-sk-own-seen')).toBe(false);
    none();
  });

  it('says the row is out of sight while it is, whether the copy shows or not', () => {
    const { box, at } = boxOf();
    const stop = watchOwnPin(box);
    expect([at(0), at(80), at(85), at(85), at(40)]).toEqual([
      'true',
      'true',
      'false',
      'false',
      'true',
    ]);
    stop();
    expect(box.hasAttribute('data-sk-own-seen')).toBe(false);
  });

  it('takes a copy at the foot, which moves no row', () => {
    const { box, at } = boxOf('bottom');
    const stop = watchOwnPin(box);
    expect([at(0), at(100)]).toEqual(['true', 'false']);
    stop();
  });

  it('counts a row under the sign as out of sight, and the foot of the list as free of it (v0.67.0)', () => {
    const { box, at } = boxOf();
    box.style.setProperty('--sk-scroll-fade-height', '20px');
    const stop = watchOwnPin(box);
    // The row lies at 80 to 100 of 100, more below: the sign's 20 px lie over it.
    expect(at(0)).toBe('false');
    // The own row is the last: at the foot there is no sign, and the row shows whole.
    const own = document.querySelector('li[data-sk-own]') as HTMLElement;
    own.getBoundingClientRect = () => new DOMRect(0, 180 - box.scrollTop, 100, 20);
    expect(at(100)).toBe('true');
    stop();
  });

  it('writes nothing without a row or a copy', () => {
    document.body.innerHTML = '<div><ul><li></li></ul></div>';
    const box = document.querySelector('div') as HTMLElement;
    watchOwnPin(box)();
    expect(box.hasAttribute('data-sk-own-seen')).toBe(false);
  });
});

describe('watchOwnPin without a ResizeObserver', () => {
  it('still answers, once for several changes in a frame', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const due: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => due.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const { box } = boxOf();
    const stop = watchOwnPin(box);
    box.dispatchEvent(new Event('scroll'));
    box.dispatchEvent(new Event('scroll'));
    expect(due).toHaveLength(1);
    stop();
  });
});

describe('watchOwnPin under a pinned head (v0.66.2)', () => {
  it('counts a pinned head over the rows and stands the copy below it (v0.66.2)', () => {
    const { box, at } = boxOf();
    const pin = box.querySelector('p') as HTMLElement;
    const head = document.createElement('h3');
    head.style.position = 'sticky';
    head.style.top = '0px';
    head.getBoundingClientRect = () => new DOMRect(0, 0, 100, 30);
    box.prepend(head);
    const stop = watchOwnPin(box);
    // The row lies at 80 to 100: whole down to a scroll of 50, under the head from there on.
    expect([at(50), at(55)]).toEqual(['true', 'false']);
    expect(pin.style.getPropertyValue('--sk-own-pin-top')).toBe('30px');
    expect(pin.hasAttribute('data-sk-own-shown')).toBe(true);
    stop();
    expect([pin.hasAttribute('data-sk-own-shown'), pin.getAttribute('style')]).toEqual([false, '']);
  });

  it('counts a head that holds the copy, and leaves the copy where it stands in it (v0.66.2)', () => {
    const { box, at } = boxOf();
    const pin = box.querySelector('p') as HTMLElement;
    const head = document.createElement('div');
    head.style.position = 'sticky';
    head.style.top = '0px';
    head.getBoundingClientRect = () =>
      new DOMRect(0, 0, 100, 30 + pin.getBoundingClientRect().height);
    box.prepend(head);
    head.append(pin);
    const stop = watchOwnPin(box);
    expect([at(50), at(55)]).toEqual(['true', 'false']);
    expect(pin.style.getPropertyValue('--sk-own-pin-top')).toBe('');
    stop();
  });
});

describe('watchOwnPin in a box whose rows are cut (v0.66.2)', () => {
  it('counts the scroll the cut box really has, so a row gone past its top gets its copy', () => {
    // 200 px of content in a box of 100 of which 60 are cut: it scrolls up to 160.
    const { box, at } = boxOf('top', 40);
    box.style.setProperty('--sk-scroll-cut', '60px');
    const stop = watchOwnPin(box);
    expect(at(120)).toBe('false');
    stop();
  });
});
