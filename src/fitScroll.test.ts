// @vitest-environment jsdom
/**
 * @file   src/fitScroll.test.ts
 * @brief  What a fitting says about the screen: fit or scroll, and who scrolls (prototype "simple fit").
 *
 * Responsibility: `markFit` says `fit` or `scroll` on the root and, for `scroll`, marks the box as the screen's
 *                 scroller (its own mark, never the list class `sk-scroll-box`) and takes that back with the next
 *                 marking; a box that is a list keeps its class; `clearFit` takes every mark off.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  clearFit,
  keepScrolled,
  markFit,
  scrollOf,
  trackScroll,
  withoutMarks,
} from './fitScroll.js';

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
  it('marks the box as the scroller of a screen that does not fit, not as a list, and takes it back after', () => {
    const { root, box } = screen();
    markFit(root, box, true);
    expect(root.dataset['skFit']).toBe('scroll');
    expect(box.dataset['skFit']).toBe('scroll');
    // The class means a list (the phone page's rule, the own row): the fit's scroller is none.
    expect(box.classList.contains('sk-scroll-box')).toBe(false);
    markFit(root, box, false);
    expect(root.dataset['skFit']).toBe('fit');
    expect(box.hasAttribute('data-sk-fit')).toBe(false);
  });

  it('leaves a box that was a list before as one', () => {
    const { root, box } = screen('sk-scroll-box');
    markFit(root, box, true);
    // Marked first, so what `clearFit` takes away is the mark and not a box that never had it.
    expect(box.dataset['skFit']).toBe('scroll');
    expect(root.dataset['skFit']).toBe('scroll');
    clearFit(root, box);
    expect(box.classList.contains('sk-scroll-box')).toBe(true);
    expect(box.hasAttribute('data-sk-fit')).toBe(false);
    expect(root.hasAttribute('data-sk-fit')).toBe(false);
  });
});

describe('keepScrolled', () => {
  it('puts back where the root, each box around it and the page were scrolled, and touches no other', () => {
    document.body.innerHTML =
      '<div id="outer"><div id="box"><div id="root"></div></div></div><div id="aside"></div>';
    const [outer, box, root, aside] = ['outer', 'box', 'root', 'aside'].map(
      (id) => document.getElementById(id) as HTMLElement,
    ) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    outer.scrollTop = 40;
    box.scrollLeft = 7;
    document.documentElement.scrollTop = 12;
    const put = keepScrolled(root);
    // What a fitting does to the screen's height: every box clamps.
    for (const e of [outer, box, document.documentElement]) {
      e.scrollTop = 0;
      e.scrollLeft = 0;
    }
    aside.scrollTop = 5;
    put();
    expect([outer.scrollTop, box.scrollLeft, document.documentElement.scrollTop]).toEqual([
      40, 7, 12,
    ]);
    expect(aside.scrollTop).toBe(5);
    document.documentElement.scrollTop = 0;
  });

  it('does nothing where nothing is scrolled', () => {
    const { root, box } = screen();
    keepScrolled(root)();
    expect(box.scrollTop).toBe(0);
  });
});

describe('withoutMarks', () => {
  it('reads with the marks of the last fitting off and puts them back, also when the read throws', () => {
    const { root, box } = screen();
    markFit(root, box, true);
    root.setAttribute('data-sk-fit-floor', '');
    let during = '';
    expect(
      withoutMarks(root, box, () => {
        during = [
          root.dataset['skFit'],
          box.dataset['skFit'],
          root.hasAttribute('data-sk-fit-floor'),
        ].join();
        return 7;
      }),
    ).toBe(7);
    expect(during).toBe(',,false');
    expect([
      root.dataset['skFit'],
      box.dataset['skFit'],
      root.hasAttribute('data-sk-fit-floor'),
    ]).toEqual(['scroll', 'scroll', true]);
    expect(() =>
      withoutMarks(root, box, () => {
        throw new Error('no');
      }),
    ).toThrow('no');
    expect(root.dataset['skFit']).toBe('scroll');
  });

  it('puts back nothing where the screen had no mark', () => {
    const { root, box } = screen();
    withoutMarks(root, box, () => 1);
    expect(root.hasAttribute('data-sk-fit')).toBe(false);
    expect(root.hasAttribute('data-sk-fit-floor')).toBe(false);
  });
});
