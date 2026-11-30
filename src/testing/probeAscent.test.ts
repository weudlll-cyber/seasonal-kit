// @vitest-environment jsdom
/**
 * @file   src/testing/probeAscent.test.ts
 * @brief  A first line's tallest letters may stand above its line box in a fitted root; a real clip
 *         is still reported.
 *
 * Responsibility: where the line height is smaller than the font, the first line's text box rises
 *                 half the difference above its element, and that is no cut; more than that, a
 *                 later line, the element's own box above the root, the same rise past the bottom
 *                 and a `normal` line height are reported. jsdom lays nothing out: boxes are stated
 *                 by attributes.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { beforeAll, describe, expect, it } from 'vitest';

import { runProbe } from './probe.js';

// A box is `left top width height`; a text's boxes are its element's `data-text`, one per line,
// separated by commas.
const rect = (stated: string): DOMRect => {
  const [x = 0, y = 0, w = 0, h = 0] = stated.trim().split(' ').map(Number);
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
};

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function box(this: Element) {
    return rect(this.getAttribute('data-box') ?? '0 0 100 100');
  };
  Element.prototype.checkVisibility = () => true;
  Range.prototype.getClientRects = function rects(this: Range) {
    const node = this.startContainer;
    const el = node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as Element);
    return (el?.getAttribute('data-text') ?? '0 0 50 20')
      .split(',')
      .map(rect) as unknown as DOMRectList;
  };
});

// What the fitted root is said to cut, with a heading in it.
const cuts = (heading: string): string[] => {
  document.body.innerHTML = `<section data-sk-fit-scale="1" data-box="0 0 100 100">${heading}</section>`;
  const root = document.querySelector('section') as HTMLElement;
  Object.defineProperties(root, { clientWidth: { value: 100 }, clientHeight: { value: 100 } });
  return runProbe(44).clippedFits.map((f) => f.replace(/^section "[^"]*" /, ''));
};
// A 40 px line height under a font 52 px high: 6 px stand out above.
const heading = (text: string, line = '40px', box = '0 0 90 40'): string =>
  `<h1 style="line-height: ${line}" data-box="${box}" data-text="${text}">Tall</h1>`;

describe('the first line’s ascent in a fitted root', () => {
  it('lets the font stand above its line box by half what it is taller', () => {
    expect(cuts(heading('0 -6 80 52'))).toEqual([]);
  });

  it('lets an inline element’s box rise with its text', () => {
    const span =
      '<h1 data-box="0 0 90 40"><span style="display: inline; line-height: 40px" ' +
      'data-box="0 -6 80 52" data-text="0 -6 80 52">Tall</span></h1>';
    expect(cuts(span)).toEqual([]);
  });

  it.each([
    ['more than the font’s own rise', heading('0 -9 80 52')],
    ['a later line above the root', heading('0 0 80 52,0 -6 80 52')],
    ['the element itself above the root', heading('0 -6 80 52', '40px', '0 -6 90 40')],
    ['a line past the bottom', heading('0 54 80 52', '40px', '0 60 90 40')],
    ['a normal line height', heading('0 -6 80 52', 'normal')],
  ])('still reports %s', (_what, html) => {
    expect(cuts(html)).toEqual(['cuts h1 "Tall"']);
  });
});
