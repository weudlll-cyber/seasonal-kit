// @vitest-environment jsdom
/**
 * @file   src/react/resultFloors.test.ts
 * @brief  Whether the result's reveal is to show whole (v0.64.2, v0.64.4).
 *
 * Responsibility: `floorsHeight` adds head, floors, gaps and frame; `revealWhole` says yes where that
 *                 is over the room, or where the page goes on and the reveal is higher than its share,
 *                 and says `after` where the whole reveal would push the placings out of the room;
 *                 a part without a head or a reveal has no height and is never marked.
 * Source:         new in the kit (Seasonal Cases, phone result, 2026-12-15).
 * Depends on:     vitest, jsdom
 */
import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it } from 'vitest';

import { floorsHeight, REVEAL_SHARE, revealWhole } from './resultFloors.js';

afterEach(() => {
  document.body.replaceChildren();
});

describe('REVEAL_SHARE', () => {
  it('is the share the two fr values of css/frames.css give the reveal', () => {
    const css = readFileSync('css/frames.css', 'utf8');
    const rows =
      /minmax\(var\(--sk-reveal-floor\), (\d+)fr\) minmax\(var\(--sk-places-floor\), (\d+)fr\)/.exec(
        css,
      );
    const [reveal, places] = [Number(rows?.[1]), Number(rows?.[2])];
    expect(reveal / (reveal + places)).toBe(REVEAL_SHARE);
  });
});

// A part with a head 100 px high, a reveal floor of 64 px, places of 80 px, gaps of 8 px and a frame of 12 px.
function part(
  inside = '<div class="sk-result-head"></div><div class="sk-result-reveal"></div>',
): HTMLElement {
  const el = document.createElement('div');
  el.innerHTML = inside;
  el.style.cssText =
    '--sk-reveal-floor: 64px; --sk-places-floor: 80px; row-gap: 8px; padding: 5px 5px 5px 5px; border: 1px solid';
  document.body.append(el);
  const head = el.querySelector('.sk-result-head');
  if (head !== null) head.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  return el;
}

describe('floorsHeight', () => {
  it('is the head, the two floors, the gaps and the frame: 100 + 64 + 80 + 16 + 12 px', () => {
    expect(floorsHeight(part())).toBe(272);
  });

  it('is null for a part without a head or without a reveal', () => {
    expect(floorsHeight(part('<div class="sk-result-reveal"></div>'))).toBeNull();
    expect(floorsHeight(part('<div class="sk-result-head"></div>'))).toBeNull();
  });
});

// The reveal's content height, which jsdom does not lay out.
const content = (el: HTMLElement, height: number): HTMLElement => {
  const reveal = el.querySelector('.sk-result-reveal');
  if (reveal !== null) Object.defineProperty(reveal, 'scrollHeight', { value: height });
  return el;
};

describe('revealWhole', () => {
  it('is so where 100 + 64 + 80 + 16 + 12 px are more than the room', () => {
    expect(revealWhole(part(), 270, false)).toBe('after');
  });

  it('is not so where the room holds them, a pixel of rounding apart', () => {
    expect(revealWhole(content(part(), 60), 271, false)).toBeNull();
    expect(revealWhole(content(part(), 60), 400, true)).toBeNull();
  });

  // 600 - (100 + 16 + 12) = 472 px for the reveal and the placings: the reveal's share is 3 of 5.
  it('is so where the page goes on and the reveal is higher than its share of 283 px', () => {
    expect(revealWhole(content(part(), 426), 600, true)).toBe('after');
    expect(revealWhole(content(part(), 284), 600, true)).toBeNull();
    expect(revealWhole(content(part(), 285), 600, true)).toBe('');
  });

  // The placings' floor is 80 px: a reveal of 392 px leaves it in the room, one of 394 px does not.
  it('puts the placings first where the whole reveal would push them out of the room', () => {
    expect(revealWhole(content(part(), 392), 600, true)).toBe('');
    expect(revealWhole(content(part(), 394), 600, true)).toBe('after');
  });

  it('keeps the reveal scrolling where nothing follows the part: the page does not scroll', () => {
    expect(revealWhole(content(part(), 426), 600, false)).toBeNull();
  });

  // 290 - 128 = 162 px: three fifths would leave the placings under their 80 px, so the share is 82.
  it('gives the reveal what the placings floor leaves, where three fifths are more', () => {
    expect(revealWhole(content(part(), 83), 290, true)).toBeNull();
    expect(revealWhole(content(part(), 84), 290, true)).toBe('after');
  });

  it('is never so for a part without a head or without a reveal', () => {
    expect(revealWhole(part('<div class="sk-result-reveal"></div>'), 10, true)).toBeNull();
    expect(revealWhole(part('<div class="sk-result-head"></div>'), 10, true)).toBeNull();
  });
});
