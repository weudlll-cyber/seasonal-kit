// @vitest-environment jsdom
/**
 * @file   src/foldRoom.test.ts
 * @brief  What the fold sets and takes back (v0.65.0, cut down in v0.67.0).
 *
 * Responsibility: `set` writes an inline style and remembers what stood there; `takeBack` restores it, the last
 *                 set first; `liftRoom` restores it for the moment and returns what sets it again.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { liftRoom, set, takeBack } from './foldRoom.js';

afterEach(() => {
  document.body.innerHTML = '';
});

function parts() {
  document.body.innerHTML = '<div id="box"><p style="padding-top: 8px"></p><i></i></div>';
  const box = document.getElementById('box') as HTMLElement;
  const p = box.querySelector('p') as HTMLElement;
  const i = box.querySelector('i') as HTMLElement;
  return { box, p, i };
}

describe('set and takeBack', () => {
  it('puts back what stood there, and removes what was not set before', () => {
    const { box, p, i } = parts();
    set(box, p, 'padding-top', '2px');
    set(box, p, 'padding-top', '1px');
    set(box, i, 'row-gap', '3px');
    expect([p.style.paddingTop, i.style.rowGap]).toEqual(['1px', '3px']);
    takeBack(box);
    expect([p.style.paddingTop, i.getAttribute('style')]).toEqual(['8px', '']);
  });

  it('does nothing for a box that set nothing', () => {
    const { box, p } = parts();
    takeBack(box);
    expect(p.style.paddingTop).toBe('8px');
  });
});

describe('liftRoom', () => {
  it('lifts it only for the moment', () => {
    const { box, p } = parts();
    set(box, p, 'padding-top', '2px');
    const again = liftRoom(box);
    expect(p.style.paddingTop).toBe('8px');
    again();
    expect(p.style.paddingTop).toBe('2px');
    takeBack(box);
    expect(p.style.paddingTop).toBe('8px');
  });

  it('is nothing for a box that set nothing', () => {
    const { box, p } = parts();
    liftRoom(box)();
    expect(p.style.paddingTop).toBe('8px');
  });
});
