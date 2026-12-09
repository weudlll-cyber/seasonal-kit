// @vitest-environment jsdom
/**
 * @file   src/testing/probeZoom.test.ts
 * @brief  The probe measures in one unit under a page zoom (CSS `zoom` on the root).
 *
 * Responsibility: three findings of Mini Games' night sheet of 2026-12-09, each with the case that
 *                 failed before the fix (v0.58.0): the text tokens are resolved inside the zoomed
 *                 root, so the page's text is not outside them; a fitted root's client box is
 *                 compared in the rect's unit, so it is not clipped; a screen-reader-only box of one
 *                 page pixel is not seen at a zoom above 1. A real cut, a real off-scale text and a
 *                 real box still count. jsdom lays nothing out: boxes, layout widths, zoom and token
 *                 sizes are stated by attributes (`data-box`, `data-layout`, `data-zoom`).
 * Depends on:     vitest, jsdom
 * Source:         new in the kit; the findings are Mini Games' (docs/NIGHT-2026-12-09-one-rule.md).
 */
import { beforeAll, describe, expect, it } from 'vitest';

import { runProbe } from './probe.js';

const rect = (stated: string): DOMRect => {
  const [x = 0, y = 0, w = 0, h = 0] = stated.trim().split(' ').map(Number);
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
};
const TOKENS: Record<string, number> = { small: 14, body: 16, lead: 20, title: 42 };

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function box(this: Element) {
    return rect(this.getAttribute('data-box') ?? '0 0 100 100');
  };
  Element.prototype.checkVisibility = () => true;
  // The layout width, in page px: stated, 0 where it is not.
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get(this: HTMLElement) {
      return Number(this.getAttribute('data-layout') ?? 0);
    },
  });
  Range.prototype.getClientRects = function rects(this: Range) {
    const node = this.startContainer;
    const el = node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as Element);
    return [rect(el?.getAttribute('data-text') ?? '0 0 50 20')] as unknown as DOMRectList;
  };
  const real = window.getComputedStyle.bind(window);
  window.getComputedStyle = (el: Element) => {
    // A measuring box asks for a token; the zoom is its ancestor's `data-zoom`, as a browser's.
    const asked = /var\(--sk-font-size-(\w+)\)/.exec((el as HTMLElement).style.fontSize)?.[1];
    const zoom = Number(el.closest('[data-zoom]')?.getAttribute('data-zoom') ?? 1);
    const px =
      asked === undefined ? Number(el.getAttribute('data-px') ?? 16) : (TOKENS[asked] ?? 0) * zoom;
    const { overflowX, overflowY, textOverflow, position, display } = real(el);
    return {
      overflowX,
      overflowY,
      textOverflow,
      position,
      display,
      fontSize: `${String(px)}px`,
      lineHeight: 'normal',
      getPropertyValue: (name: string) => (name.startsWith('--sk-font-size-') ? '1' : ''),
    } as unknown as CSSStyleDeclaration;
  };
});

// A root zoomed to 0.8: its layout is 1000 page px wide, its rect 800 window px.
const zoomed = (inside: string): string =>
  `<div data-zoom="0.8" data-box="0 0 800 480" data-layout="1000">${inside}</div>`;

describe('the text tokens under a page zoom', () => {
  it('passes text that is a token at the zoomed size', () => {
    document.body.innerHTML = zoomed(
      '<p data-px="11.2">words</p><p data-px="12.8">words</p><p data-px="33.6">words</p>',
    );
    expect(runProbe(44).textSizes).toEqual([]);
  });

  it('still names a size that is none of them at that zoom', () => {
    document.body.innerHTML = zoomed('<p data-px="14">words</p>');
    expect(runProbe(44).textSizes[0]).toContain('p "words" 14px');
  });
});

describe('a fitted root under a page zoom', () => {
  // The root is 1000 x 600 page px: 1.32 times that in the window.
  const root = (inside: string): string =>
    `<section data-sk-fit-scale="1" data-zoom="1.32" data-box="0 0 1320 792" data-layout="1000">${inside}</section>`;
  const cuts = (html: string): readonly string[] => {
    document.body.innerHTML = root(html);
    const section = document.querySelector('section') as HTMLElement;
    Object.defineProperties(section, {
      clientWidth: { value: 1000 },
      clientHeight: { value: 600 },
    });
    return runProbe(44).clippedFits;
  };

  it('is not clipped by what fills it', () => {
    expect(cuts('<h1 data-box="0 0 1320 792" data-text="0 0 100 40">Fills</h1>')).toEqual([]);
  });

  it('is clipped by what reaches past it', () => {
    expect(cuts('<h1 data-box="0 0 1400 792" data-text="0 0 100 40">Past</h1>')).toHaveLength(1);
  });
});

describe('a box for screen readers only under a page zoom', () => {
  // The kit's visually hidden box is 1 page px with overflow hidden: its words are clipped on
  // purpose. At 1.32 it is 1.32 window px, wider than the 1 px the old rule took for hidden.
  const hidden = (zoom: string, px: string): string =>
    `<div data-zoom="${zoom}" data-box="0 0 1320 700" data-layout="1000">` +
    `<span style="overflow: hidden" data-box="0 0 ${px} ${px}" data-text="0 0 60 16">words</span></div>`;

  it('is not seen, so its clip is no cut', () => {
    document.body.innerHTML = hidden('1.32', '1.32');
    expect(runProbe(44).cut).toEqual([]);
  });

  it('is not seen where the layout width is only rounded: no zoom, though 70.4 over 71', () => {
    document.body.innerHTML =
      '<div data-box="0 0 70.4 20" data-layout="71"><span style="overflow: hidden" ' +
      'data-box="0 0 1 1" data-text="0 0 60 16">words</span></div>';
    expect(runProbe(44).cut).toEqual([]);
  });

  it('is not seen at a zoom under 1 either, and a box of two page px is cut', () => {
    document.body.innerHTML = hidden('0.8', '0.8');
    expect(runProbe(44).cut).toEqual([]);
    document.body.innerHTML = hidden('1.32', '2.64');
    expect(runProbe(44).cut).toHaveLength(1);
  });
});
