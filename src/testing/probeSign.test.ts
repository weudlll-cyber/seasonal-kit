// @vitest-environment jsdom
/**
 * @file   src/testing/probeSign.test.ts
 * @brief  The probe's two findings about the "More below" sign (K170, v0.60.4).
 *
 * Responsibility: - content that lies at the sign's box (the bottom `::after` line of a box marked
 *                   `data-sk-scrolls="true"`) at rest or at the end of the scroll is a finding; a box with no
 *                   line, a box whose content stays above the line, and the box itself are not;
 *                 - a box whose outer height changes when its marks flip is a finding, one whose height does
 *                   not is not, and the marks are put back as they were.
 *                 jsdom has no layout: boxes come from `data-box="left top width height"`, the line from a
 *                 stubbed `getComputedStyle`, the points' elements from a stubbed `elementsFromPoint`.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (owner order of 2026-12-11).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { runProbe } from './probe.js';

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function box(this: Element) {
    const [x = 0, y = 0, w = 0, h = 0] = (this.getAttribute('data-box') ?? '')
      .split(' ')
      .filter(Boolean)
      .map(Number);
    return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
  };
  Element.prototype.checkVisibility = () => true;
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
});

const real = window.getComputedStyle.bind(window);

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

// A 100 x 100 box at the window's top left whose line is `line` px; `at` says what lies at its bottom edge.
function page(line: string, at: (box: Element) => Element[]): Element {
  document.body.innerHTML =
    '<div id="box" data-sk-scrolls="true" data-box="0 0 100 100"><p id="row">row</p></div>';
  const box = document.getElementById('box') as Element;
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) =>
    pseudo === '::after'
      ? ({ height: line, position: 'sticky' } as CSSStyleDeclaration)
      : real(el, pseudo === null ? undefined : pseudo),
  );
  document.elementsFromPoint = () => at(box);
  return box;
}

describe('signOverlaps', () => {
  it('names content at the sign’s box, at rest and at the end', () => {
    page('30px', () => [document.getElementById('row') as Element]);
    const found = runProbe(44).signOverlaps;
    expect(found).toHaveLength(3);
    expect(found[0]).toContain('lies under the sign (rest)');
    expect(found[1]).toContain('lies under the sign (mid)');
    expect(found[2]).toContain('lies under the sign (end)');
  });

  it('is empty where only the box or nothing lies there, and where the box has no line', () => {
    page('30px', (box) => [box, document.body]);
    expect(runProbe(44).signOverlaps).toEqual([]);
    page('auto', () => [document.getElementById('row') as Element]);
    expect(runProbe(44).signOverlaps).toEqual([]);
  });

  // Since v0.60.4 the strip is the box's bottom border and the words are out of flow.
  it('takes the bottom border as the strip, and finds what lies over it', () => {
    const box = page('auto', () => [document.getElementById('row') as Element]);
    (box as HTMLElement).style.borderBottom = '30px solid transparent';
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) =>
      pseudo === '::after'
        ? ({ height: 'auto', position: 'fixed' } as CSSStyleDeclaration)
        : real(el),
    );
    expect(runProbe(44).signOverlaps).toHaveLength(3);
    document.elementsFromPoint = () => [box];
    expect(runProbe(44).signOverlaps).toEqual([]);
  });

  it('puts the scroll position back', () => {
    const box = page('30px', () => []);
    box.scrollTop = 7;
    runProbe(44);
    expect(box.scrollTop).toBe(7);
  });
});

describe('signJumps', () => {
  // A box that is 20 px higher while its sign shows: its size depends on the sign.
  const jumpy = (): Element => {
    const box = page('30px', () => []);
    Element.prototype.getBoundingClientRect = function sized(this: Element) {
      const h = this === box && (this as HTMLElement).dataset['skMore'] === 'true' ? 120 : 100;
      return { left: 0, top: 0, right: 100, bottom: h, width: 100, height: h } as DOMRect;
    };
    return box;
  };

  it('names a box whose outer height changes when its marks flip, and puts them back', () => {
    const box = jumpy();
    box.setAttribute('data-sk-more', 'true');
    const found = runProbe(44).signJumps;
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('120 px');
    expect(found[0]).toContain('100 px');
    expect(box.getAttribute('data-sk-more')).toBe('true');
    expect(box.getAttribute('data-sk-scrolls')).toBe('true');
  });

  it('is empty for a box whose height stays, and removes a mark it added', () => {
    const box = page('30px', () => []);
    expect(runProbe(44).signJumps).toEqual([]);
    expect(box.hasAttribute('data-sk-more')).toBe(false);
  });
});
