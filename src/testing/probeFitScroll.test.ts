// @vitest-environment jsdom
/**
 * @file   src/testing/probeFitScroll.test.ts
 * @brief  The probe's finding `fitScrolls` (K168, v0.60.0): a fitted screen marked `scroll` in a
 *         window it should fit.
 *
 * Responsibility: a `data-sk-fit="scroll"` mark is a finding in a desktop window of 1024x600 CSS px
 *                 or more at the default root font; none in a smaller window, in the phone layout,
 *                 at a larger root font, or where the screen is marked `fit`. jsdom lays nothing
 *                 out: the window's size and the root font are stated.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { runProbe } from './probe.js';

beforeAll(() => {
  Element.prototype.getBoundingClientRect = () =>
    ({ left: 0, top: 0, right: 10, bottom: 10, width: 10, height: 10 }) as DOMRect;
  Element.prototype.checkVisibility = () => true;
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('data-sk-view');
  document.documentElement.style.fontSize = '';
  document.body.replaceChildren();
});

interface Look {
  readonly width: number;
  readonly height: number;
  readonly view?: string;
  readonly font?: string;
}

// `tall`: how high the screen's content is in its box of 100 px.
function found(mark: string, look: Look, tall = 130): string[] {
  vi.stubGlobal('innerWidth', look.width);
  vi.stubGlobal('innerHeight', look.height);
  document.documentElement.setAttribute('data-sk-view', look.view ?? 'desktop');
  document.documentElement.style.fontSize = look.font ?? '';
  document.body.innerHTML = `<section data-sk-fit-scale="1" data-sk-fit="${mark}">x</section>`;
  const screen = document.querySelector('section') as HTMLElement;
  for (const [name, value] of Object.entries({ scrollHeight: tall, clientHeight: 100 }))
    Object.defineProperty(screen, name, { value, configurable: true });
  return [...runProbe(44).fitScrolls];
}

describe('fitScrolls', () => {
  it('names a screen that scrolls in a desktop window of 1024x600 or more', () => {
    expect(found('scroll', { width: 1024, height: 600 })).toHaveLength(1);
    expect(found('scroll', { width: 2560, height: 1440 })[0]).toContain('scrolls');
  });

  it('is empty where scrolling is allowed: a smaller window, a phone, a larger font', () => {
    expect(found('scroll', { width: 800, height: 500 })).toEqual([]);
    expect(found('scroll', { width: 1023, height: 900 })).toEqual([]);
    expect(found('scroll', { width: 1280, height: 599 })).toEqual([]);
    expect(found('scroll', { width: 1280, height: 720, view: 'phone' })).toEqual([]);
    expect(found('scroll', { width: 1280, height: 720, font: '32px' })).toEqual([]);
  });

  it('is empty for a marked screen that holds everything: nothing scrolls', () => {
    expect(found('scroll', { width: 1280, height: 720 }, 100)).toEqual([]);
  });

  it('is empty for a screen marked fit', () => {
    expect(found('fit', { width: 1280, height: 720 })).toEqual([]);
  });
});
