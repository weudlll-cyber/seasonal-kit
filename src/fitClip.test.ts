// @vitest-environment jsdom
/**
 * @file   src/fitClip.test.ts
 * @brief  A part that stands below the box that scrolls or clips it is read as using the px (v0.66.7, K203).
 *
 * Responsibility: `clippedBy` names how far a part reaches below a scrolling or clipping box between it and the
 *                 fit's box (Mini Games' result grid at 1280 x 630: 2 px lower than the box, its panel 1.6 px
 *                 past the grid's edge), and 0 for a part within it, a rounding pixel, a box that does not clip
 *                 and the fit's box itself; `measure` counts it, so the screen does not fit by the box's height.
 *                 jsdom has no layout: the boxes and scroll sizes are given.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import { clippedBy } from './fitClip.js';
import { limitOf, measure } from './fitMeasure.js';

afterEach(() => {
  document.body.replaceChildren();
});

// An element laid out as a box from `top` to `bottom`, whose client height is `client` px.
function laid(
  el: Element,
  [top, bottom]: [number, number],
  client = bottom - top,
  scrolled = 0,
): void {
  el.getBoundingClientRect = () => new DOMRect(0, top, 100, bottom - top);
  Object.defineProperties(el, {
    clientHeight: { value: Math.round(client), configurable: true },
    scrollTop: { value: scrolled, configurable: true },
  });
}

// The case: a box 397 high from 72 (the fit's), a grid in it that scrolls by design and ends at 467 (client
// height 395), and a panel in the grid.
function screen(grid = 'overflow-y: auto') {
  const box = document.createElement('div');
  const root = document.createElement('div');
  const wrap = document.createElement('div');
  wrap.setAttribute('style', grid);
  const panel = document.createElement('div');
  panel.dataset['skFitFixed'] = '';
  wrap.append(panel);
  root.append(wrap);
  box.append(root);
  document.body.append(box);
  laid(box, [72, 469.4], 397);
  laid(root, [72, 467.4]);
  laid(wrap, [72, 467.4], 395);
  laid(panel, [335.6, 468.6]);
  return { box, root, wrap, panel };
}

const over = (s: ReturnType<typeof screen>): number =>
  clippedBy(s.panel, s.panel.getBoundingClientRect().bottom, s.box);

describe('how far a part stands below the box that holds it', () => {
  it('is the px past the inner edge of a box that scrolls by design above it', () => {
    expect(over(screen())).toBeCloseTo(1.6, 5);
  });

  it('is the same for a box that clips, or one that is paint-contained', () => {
    expect(over(screen('overflow-y: hidden'))).toBeCloseTo(1.6, 5);
    expect(over(screen('overflow-y: clip'))).toBeCloseTo(1.6, 5);
  });

  it('counts what the box was scrolled away from', () => {
    const s = screen();
    laid(s.wrap, [72, 467.4], 395, 3);
    laid(s.panel, [335.6, 465.6]);
    expect(over(s)).toBeCloseTo(1.6, 5);
  });

  it('is none where the part ends within the box, or by a rounding pixel', () => {
    const s = screen();
    laid(s.panel, [335.6, 466]);
    expect(over(s)).toBe(0);
    laid(s.panel, [335.6, 467.9]);
    expect(over(s)).toBe(0);
  });

  it('is none where no box above it scrolls or clips, or the box is the fit’s own', () => {
    expect(over(screen('overflow-y: visible'))).toBe(0);
    const s = screen();
    expect(clippedBy(s.panel, 468.6, s.wrap)).toBe(0);
  });

  it('is none for a box only a pixel high that clips for screen readers', () => {
    const s = screen();
    laid(s.wrap, [72, 73], 1);
    expect(over(s)).toBe(0);
  });
});

describe('the reading counts it', () => {
  it('does not fit by the fit’s box when the part stands below the grid it is in', () => {
    const out = screen();
    const found = measure(out.root, out.box);
    expect(found.used).toBeGreaterThan(limitOf(found));
    const within = screen();
    laid(within.panel, [335.6, 466]);
    const fits = measure(within.root, within.box);
    expect(fits.used).toBeLessThanOrEqual(limitOf(fits));
  });
});
