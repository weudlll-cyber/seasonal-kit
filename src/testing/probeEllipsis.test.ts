// @vitest-environment jsdom
/**
 * @file   src/testing/probeEllipsis.test.ts
 * @brief  A name that is cut by its own ellipsis after its first characters is no clip of the fitted
 *         root; the same box without the ellipsis still is.
 *
 * Responsibility: K177 shows a name's first 10 characters and ends it with `text-overflow: ellipsis`
 *                 on a box with `overflow: hidden`; the text's boxes run past that box and past the
 *                 root, and the probe must not report it (found by the Bingo sweep, v0.67.6).
 *                 jsdom lays nothing out: boxes are stated by attributes.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { beforeAll, describe, expect, it } from 'vitest';

import { runProbe } from './probe.js';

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

// A name whose text runs 40 px past the root's right edge, in a box with the given style.
const cuts = (style: string, inner = false): readonly string[] => {
  const text = inner
    ? '<b data-box="0 0 140 20" data-text="0 0 140 20">Alexandra</b>'
    : 'Alexandra';
  document.body.innerHTML =
    `<section data-sk-fit-scale="1" data-box="0 0 100 100">` +
    `<p style="${style}" data-box="0 0 100 20" data-text="0 0 140 20">${text}</p></section>`;
  const root = document.querySelector('section') as HTMLElement;
  Object.defineProperties(root, { clientWidth: { value: 100 }, clientHeight: { value: 100 } });
  return runProbe(44).clippedFits;
};

describe('a name cut by its own ellipsis in a fitted root', () => {
  it('is no clip of the root', () => {
    expect(cuts('overflow: hidden; text-overflow: ellipsis')).toEqual([]);
  });

  it('is none either for a part inside the ellipsis box', () => {
    expect(cuts('overflow: hidden; text-overflow: ellipsis', true)).toEqual([]);
  });

  it('is a clip where the box has no ellipsis', () => {
    expect(cuts('overflow: hidden')).toHaveLength(1);
  });

  it('is a clip where the ellipsis box does not cut', () => {
    expect(cuts('text-overflow: ellipsis')).toHaveLength(1);
  });
});
