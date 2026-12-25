// @vitest-environment jsdom
/**
 * @file   src/fitScroll.test.ts
 * @brief  What a fitting says about the screen: fit or scroll, and who scrolls (prototype "simple fit").
 *
 * Responsibility: `markFit` says `fit` or `scroll` on the root and, for `scroll`, makes the box a scroll
 *                 box and takes that back with the next marking, unless the box was one before;
 *                 `clearFit` takes every mark off.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { clearFit, markFit, scrollOf, trackScroll } from './fitScroll.js';

afterEach(() => {
  document.body.innerHTML = '';
});

function screen(boxClass = ''): { root: HTMLElement; box: HTMLElement } {
  document.body.innerHTML = `<div id="box" class="${boxClass}"><div id="root"></div></div>`;
  return {
    root: document.getElementById('root') as HTMLElement,
    box: document.getElementById('box') as HTMLElement,
  };
}

describe('trackScroll', () => {
  it('notes where a box is scrolled without reading it again, for as many watchers as there are', () => {
    const { box } = screen();
    let place = 40;
    let reads = 0;
    Object.defineProperty(box, 'scrollTop', {
      configurable: true,
      get: () => {
        reads += 1;
        return place;
      },
    });
    const [one, two] = [trackScroll(box), trackScroll(box)];
    reads = 0;
    expect(scrollOf(box)).toBe(40);
    expect(reads).toBe(0);
    place = 90;
    box.dispatchEvent(new Event('scroll'));
    expect(scrollOf(box)).toBe(90);
    one();
    place = 10;
    box.dispatchEvent(new Event('scroll'));
    // One watcher is left: the box is still noted.
    expect(scrollOf(box)).toBe(10);
    two();
    place = 70;
    // None is: a read, as of any box.
    expect(scrollOf(box)).toBe(70);
  });
});

describe('markFit', () => {
  it('makes the box scroll for a screen that does not fit, and takes it back after', () => {
    const { root, box } = screen();
    markFit(root, box, true);
    expect(root.dataset['skFit']).toBe('scroll');
    expect(box.classList.contains('sk-scroll-box')).toBe(true);
    markFit(root, box, false);
    expect(root.dataset['skFit']).toBe('fit');
    expect(box.classList.contains('sk-scroll-box')).toBe(false);
    expect(box.hasAttribute('data-sk-fit')).toBe(false);
  });

  it('leaves a box that was a scroll box before as one', () => {
    const { root, box } = screen('sk-scroll-box');
    markFit(root, box, true);
    clearFit(root, box);
    expect(box.classList.contains('sk-scroll-box')).toBe(true);
    expect(root.hasAttribute('data-sk-fit')).toBe(false);
  });
});
