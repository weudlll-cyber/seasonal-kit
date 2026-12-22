// @vitest-environment jsdom
/**
 * @file   src/scrollLimit.test.ts
 * @brief  Whether something limits a scroll box's height (v0.66.11, K207).
 *
 * Responsibility: `limited` is true for a box that is higher released than it stands (its content is more than the
 *                 room it has), false for a box that is as high released (its content is all there is: only a
 *                 transform lies past it, Bingo's standings), true for the page and for a box with no layout; it
 *                 takes its own inline height, maximum, flex and alignment back as they were, priority included.
 *                 jsdom lays nothing out: the box's `offsetHeight` follows the inline properties by hand.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { limited } from './scrollLimit.js';

afterEach(() => {
  document.body.replaceChildren();
  document.body.removeAttribute('style');
});

// A box of content `content` px whose height is `room` px while its `max-height` stands, and the content's after it.
function boxOf(content: number, room: number): HTMLElement {
  const box = document.createElement('div');
  document.body.append(box);
  Object.defineProperty(box, 'offsetHeight', {
    configurable: true,
    get: () => (box.style.getPropertyValue('max-height') === 'none' ? content : room),
  });
  return box;
}

describe('limited', () => {
  it('is true where the box is higher released: the room is short for the content', () => {
    expect(limited(boxOf(300, 200))).toBe(true);
  });

  it('is false where it is as high released: nothing limits it, a transform may lie past it', () => {
    expect(limited(boxOf(200, 200))).toBe(false);
    expect(limited(boxOf(200, 200.8))).toBe(false);
  });

  it('is true for the page and for a box with no layout', () => {
    expect(limited(document.documentElement)).toBe(true);
    expect(limited(boxOf(0, 0))).toBe(true);
  });

  it('leaves the box scrolled where it was, though released it cannot scroll', () => {
    const box = boxOf(300, 200);
    let top = 80;
    Object.defineProperty(box, 'scrollTop', {
      get: () => top,
      set: (to: number) => (top = to),
    });
    // Released, the browser pulls the position up.
    const read = Object.getOwnPropertyDescriptor(box, 'offsetHeight') as PropertyDescriptor;
    Object.defineProperty(box, 'offsetHeight', {
      get: () => {
        if (box.style.getPropertyValue('max-height') === 'none') top = 0;
        return (read.get as () => number).call(box);
      },
    });
    limited(box);
    expect(top).toBe(80);
  });

  it('puts back what the box had, with its priority, and removes what it had not', () => {
    const box = boxOf(300, 200);
    box.style.setProperty('max-height', '200px', 'important');
    box.style.setProperty('flex', '1 1 0%');
    limited(box);
    expect([
      box.style.getPropertyValue('max-height'),
      box.style.getPropertyPriority('max-height'),
      box.style.getPropertyValue('flex'),
      box.style.getPropertyValue('height'),
      box.style.getPropertyValue('align-self'),
    ]).toEqual(['200px', 'important', '1 1 0%', '', '']);
  });
});

describe('limited, by its parent', () => {
  it('releases what the parent holds the box by: the basis in a column, the alignment in a row or grid', () => {
    const released = (parentStyle: string): string[] => {
      const box = boxOf(200, 200);
      (box.parentElement as HTMLElement).style.cssText = parentStyle;
      const seen: string[] = [];
      const read = Object.getOwnPropertyDescriptor(box, 'offsetHeight') as PropertyDescriptor;
      Object.defineProperty(box, 'offsetHeight', {
        get: () => {
          if (box.style.getPropertyValue('max-height') === 'none') {
            seen.push(box.style.getPropertyValue('flex'), box.style.getPropertyValue('align-self'));
          }
          return (read.get as () => number).call(box);
        },
      });
      limited(box);
      return seen;
    };
    // Column: only the basis (released alignment would narrow the box and rewrap its text).
    expect(released('display:flex;flex-direction:column')).toEqual(['0 0 auto', '']);
    expect(released('display:flex')).toEqual(['', 'start']);
    expect(released('display:grid')).toEqual(['', 'start']);
    expect(released('display:block')).toEqual(['', '']);
  });
});
