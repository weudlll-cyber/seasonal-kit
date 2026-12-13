// @vitest-environment jsdom
/**
 * @file   src/testing/probeSvg.test.ts
 * @brief  SVG content in a fitted root counts by what is drawn (v0.60.6): the box of a turned group, or
 *         a curve's control points, is no content; a shape that is drawn past the root is still a cut.
 *
 * Responsibility: `drawnBox` through `runProbe(...).clippedFits`: a shape's own box with its corners put
 *                 through its transform (`data-bbox`, `data-ctm`: a, b, c, d, e, f), a group none, the
 *                 outer svg its own box. A spoke whose window box (`data-box`) passes the root but whose
 *                 drawn corners do not is not reported; one whose corners pass is. jsdom lays nothing
 *                 out: boxes are stated by attributes and `getBBox` and `getScreenCTM` are read from them.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (Bingo's drum spokes, v0.60.5 findings).
 */
import { beforeAll, describe, expect, it } from 'vitest';

import { runProbe } from './probe.js';

const numbers = (stated: string): number[] => stated.trim().split(' ').map(Number);
const rect = (stated: string): DOMRect => {
  const [x = 0, y = 0, w = 0, h = 0] = numbers(stated);
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
};

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function box(this: Element) {
    return rect(this.getAttribute('data-box') ?? '0 0 100 100');
  };
  Element.prototype.checkVisibility = () => true;
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Object.defineProperty(SVGElement.prototype, 'getBBox', {
    configurable: true,
    value(this: Element) {
      const [x = 0, y = 0, width = 0, height = 0] = numbers(this.getAttribute('data-bbox') ?? '');
      return { x, y, width, height };
    },
  });
  Object.defineProperty(SVGElement.prototype, 'getScreenCTM', {
    configurable: true,
    value(this: Element) {
      const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = numbers(
        this.getAttribute('data-ctm') ?? '1 0 0 1 0 0',
      );
      return { a, b, c, d, e, f };
    },
  });
});

// What the fitted root (100 x 100) is said to cut, with the given content in it.
const cuts = (content: string): string[] => {
  document.body.innerHTML = `<section data-sk-fit-scale="1" data-box="0 0 100 100">${content}</section>`;
  const root = document.querySelector('section') as HTMLElement;
  Object.defineProperties(root, { clientWidth: { value: 100 }, clientHeight: { value: 100 } });
  return runProbe(44).clippedFits.map((f) => f.replace(/^section( "[^"]*")? /, ''));
};

// A spoke 60 long turned 45 degrees about (50, 20): its window box is a square larger than the root's
// room, as a browser reports a turned group's box. Its drawn corners end at x 48.6 to 92.4 (e = 50), or at
// x 78.6 to 122.4 (e = 80), past the root.
const spoke = (e: number): string =>
  '<svg data-box="0 0 100 100"><g data-box="-5 -5 120 120">' +
  `<path data-box="-5 -5 110 110" data-bbox="0 0 60 2" data-ctm="0.7071 0.7071 -0.7071 0.7071 ${String(e)} 20"></path>` +
  '</g></svg>';

describe('SVG content in a fitted root', () => {
  it('is bounded by what is drawn: a turned shape and its group stay inside', () => {
    expect(cuts(spoke(50))).toEqual([]);
  });

  it('still reports a shape whose drawn corners pass the root', () => {
    expect(cuts(spoke(80))).toEqual(['cuts path']);
  });

  it('asks nothing of an SVG element that is not seen: one that draws nothing has no box', () => {
    const own = Object.getOwnPropertyDescriptor(SVGElement.prototype, 'getScreenCTM');
    const seen = Object.getOwnPropertyDescriptor(Element.prototype, 'checkVisibility');
    Object.defineProperty(SVGElement.prototype, 'getScreenCTM', {
      configurable: true,
      value: undefined,
    });
    Element.prototype.checkVisibility = function visible(this: Element) {
      // As a browser has it: what `defs` holds draws nothing and has no box.
      return this.closest('defs') === null;
    };
    try {
      expect(cuts('<svg><defs><stop></stop></defs></svg>')).toEqual([]);
    } finally {
      Object.defineProperty(SVGElement.prototype, 'getScreenCTM', own as PropertyDescriptor);
      Object.defineProperty(Element.prototype, 'checkVisibility', seen as PropertyDescriptor);
    }
  });

  it('measures the outer svg by its own box, as any element', () => {
    expect(cuts('<svg data-box="0 0 130 100"></svg>')).toEqual(['cuts svg']);
  });

  it('measures a shape with no transform available by its window box', () => {
    const noMatrix = Object.getOwnPropertyDescriptor(SVGElement.prototype, 'getScreenCTM');
    Object.defineProperty(SVGElement.prototype, 'getScreenCTM', {
      configurable: true,
      value: () => null,
    });
    try {
      expect(cuts(spoke(50))).toEqual(['cuts path']);
    } finally {
      Object.defineProperty(SVGElement.prototype, 'getScreenCTM', noMatrix as PropertyDescriptor);
    }
  });
});
