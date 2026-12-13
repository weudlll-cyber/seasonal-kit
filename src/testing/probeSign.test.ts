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

// A box's rectangle from its `data-box="left top width height"`.
function fromAttribute(this: Element): DOMRect {
  const [x = 0, y = 0, w = 0, h = 0] = (this.getAttribute('data-box') ?? '')
    .split(' ')
    .filter(Boolean)
    .map(Number);
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
}

beforeAll(() => {
  Element.prototype.checkVisibility = () => true;
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
});

const real = window.getComputedStyle.bind(window);
Element.prototype.getBoundingClientRect = fromAttribute;

afterEach(() => {
  Element.prototype.getBoundingClientRect = fromAttribute;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

// A 100 x 100 box at the window's top left with a bottom border of `strip` px (the sign's box). Its
// rows: one in the flow, one positioned over the strip, one positioned above it; a header's menu lies
// beside the box. `at` says what lies at a point.
function page(strip: number, at: (box: Element) => Element[] = () => []): Element {
  document.body.innerHTML =
    `<div id="box" data-sk-scrolls="true" data-box="0 0 100 100" style="border-bottom: ${String(strip)}px solid transparent">` +
    '<p id="flow" data-box="0 80 100 20">row</p>' +
    '<p id="row" data-box="0 80 100 20" style="position: absolute"><b id="name">Anna</b></p>' +
    '<p id="above" data-box="0 0 100 20" style="position: absolute">badge</p></div>' +
    '<nav><a id="menu" data-box="0 80 100 20" style="position: absolute">Sign out</a></nav>';
  const box = document.getElementById('box') as Element;
  document.getElementById('name')?.setAttribute('data-box', '0 80 50 20');
  document.elementsFromPoint = () => at(box);
  return box;
}

const byId = (id: string): Element => document.getElementById(id) as Element;

describe('signOverlaps', () => {
  it('names content of the box painted in the sign’s box, what a positioned row holds too', () => {
    page(30, () => [byId('name'), byId('row')]);
    const found = runProbe(44).signOverlaps;
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('Anna');
    expect(found[0]).toContain('lies under the sign');
  });

  it('is empty where the box cuts it there, and where the box has no strip', () => {
    page(30, (box) => [box, document.body]);
    expect(runProbe(44).signOverlaps).toEqual([]);
    page(0, () => [byId('row')]);
    expect(runProbe(44).signOverlaps).toEqual([]);
  });

  // BACKLOG 164: an open header menu lies over the box, not under its sign.
  it('does not count an overlay from outside the box', () => {
    page(30, () => [byId('menu')]);
    expect(runProbe(44).signOverlaps).toEqual([]);
  });

  // The strip lies outside the scrollport: what is in the box's flow is cut above it wherever it is
  // scrolled to, so it is not even asked about.
  it('asks what lies at a point only for positioned content that reaches the strip', () => {
    page(30);
    const asked = vi.fn(() => []);
    document.elementsFromPoint = asked;
    runProbe(44);
    expect(asked).toHaveBeenCalledTimes(1);
  });

  // The match is measured while it is played: a moved list is not the page the player sees.
  it('scrolls nothing', () => {
    const box = page(30, () => [byId('row')]);
    const moved: number[] = [];
    Object.defineProperty(box, 'scrollTop', {
      get: () => 7,
      set: (top: number) => moved.push(top),
    });
    Object.defineProperty(box, 'scrollHeight', { get: () => 400 });
    runProbe(44);
    expect(moved).toEqual([]);
  });
});

describe('signJumps', () => {
  // A box that is 20 px higher while its sign shows: its size depends on the sign.
  const jumpy = (): Element => {
    const box = page(30, () => []);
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

  // Without its strip a box scrolled to its end can show more, so the browser pulls it back.
  it('puts a scroll position back that the flip moved', () => {
    const box = jumpy();
    box.scrollTop = 7;
    const read = box.getBoundingClientRect.bind(box);
    box.getBoundingClientRect = () => {
      if ((box as HTMLElement).dataset['skScrolls'] === 'false') box.scrollTop = 0;
      return read();
    };
    runProbe(44);
    expect(box.scrollTop).toBe(7);
  });

  it('is empty for a box whose height stays, and removes a mark it added', () => {
    const box = page(30, () => []);
    expect(runProbe(44).signJumps).toEqual([]);
    expect(box.hasAttribute('data-sk-more')).toBe(false);
  });
});

// A 100 x 100 box with a 30 px bottom border and the words as `after` says; `wrap` stands around it.
const words = (
  after: { left: string; bottom: string; content?: string },
  wrap = '',
  blockStyle: Partial<CSSStyleDeclaration> = {},
): void => {
  document.body.innerHTML = `<div id="wrap" data-box="0 0 100 80" style="${wrap}"><div id="box" data-sk-more="true" data-box="0 0 100 100" style="border-bottom: 30px solid transparent"></div></div>`;
  Object.defineProperty(document.documentElement, 'clientHeight', {
    value: 600,
    configurable: true,
  });
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
    if (pseudo === '::after') {
      return {
        width: '100px',
        height: '30px',
        content: '"More below"',
        ...after,
      } as CSSStyleDeclaration;
    }
    const own = real(el);
    if (el.id !== 'wrap') return own;
    // The wrapper: no border of its own, and a containing block only where `blockStyle` makes one.
    return Object.assign(
      {
        transform: 'none',
        filter: 'none',
        perspective: 'none',
        backdropFilter: 'none',
        contain: '',
        willChange: '',
        overflowX: own.overflowX,
        overflowY: own.overflowY,
        borderLeftWidth: '0px',
        borderBottomWidth: '0px',
      },
      blockStyle,
    ) as CSSStyleDeclaration;
  });
};

describe('signWords', () => {
  it('is empty where the words lie in the strip of a box that shows whole', () => {
    words({ left: '0px', bottom: '500px' });
    // The wrapper cuts the box at 80 px only where it clips.
    document.getElementById('wrap')?.setAttribute('data-box', '0 0 100 100');
    expect(runProbe(44).signWords).toEqual([]);
  });

  it('has nothing to place where the box is cut off at its bottom edge and draws no words', () => {
    words({ left: 'auto', bottom: 'auto', content: 'none' });
    document.getElementById('box')?.setAttribute('data-sk-edge', 'cut');
    expect(runProbe(44).signWords).toEqual([]);
  });

  it('still names words that are drawn when the edge is not cut', () => {
    words({ left: 'auto', bottom: 'auto', content: 'none' });
    expect(runProbe(44).signWords).toHaveLength(1);
  });

  it('names words that lie outside the box’s bottom strip', () => {
    words({ left: '0px', bottom: '400px' });
    expect(runProbe(44).signWords[0]).toContain(
      'lie outside the box’s bottom strip'.replace('’', "'"),
    );
  });

  it('names words that show outside the part of the box an ancestor lets show', () => {
    words({ left: '0px', bottom: '500px' }, 'overflow: hidden');
    expect(runProbe(44).signWords[0]).toContain('show outside the box');
  });

  it('measures from an ancestor that makes the containing block, not from the window', () => {
    // The ancestor's own box starts 50 px down: the same offsets then put the words 50 px lower, off the strip.
    words({ left: '0px', bottom: '500px' }, '', { transform: 'translate(1px, 2px)' });
    document.getElementById('wrap')?.setAttribute('data-box', '0 50 100 100');
    expect(runProbe(44).signWords[0]).toContain('lie outside');
  });
});
