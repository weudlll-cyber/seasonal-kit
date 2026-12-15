// @vitest-environment jsdom
/**
 * @file   src/react/resultFloors.test.ts
 * @brief  Whether the result's floors alone are over its box (v0.64.2).
 *
 * Responsibility: `floorsOver` adds head, floors, gaps and frame and compares them with the room; a part
 *                 without a head or a reveal is never over.
 * Source:         new in the kit (Seasonal Cases, phone result, 2026-12-15).
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import { floorsOver } from './resultFloors.js';

afterEach(() => {
  document.body.replaceChildren();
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

describe('floorsOver', () => {
  it('is over where 100 + 64 + 80 + 16 + 12 px are more than the room', () => {
    expect(floorsOver(part(), 270)).toBe(true);
  });

  it('is not over where the room holds them, a pixel of rounding apart', () => {
    expect(floorsOver(part(), 271)).toBe(false);
    expect(floorsOver(part(), 400)).toBe(false);
  });

  it('is never over a part without a head or without a reveal', () => {
    expect(floorsOver(part('<div class="sk-result-reveal"></div>'), 10)).toBe(false);
    expect(floorsOver(part('<div class="sk-result-head"></div>'), 10)).toBe(false);
  });
});
