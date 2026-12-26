/**
 * @file   tests/jsdomBoxes.ts
 * @brief  Test helper: the page as jsdom can state it for the probe tests (boxes by attribute),
 *         and a page whose `evaluate` runs the injected source in jsdom.
 *
 * Responsibility: `installBoxes` makes an element's box its `data-box="left top width height"`, its
 *                 text's boxes its `data-text` (one per line, commas between), every element visible;
 *                 what a missing attribute means is the option of each test. `evalPage` is the
 *                 Playwright page of a probe test that runs what it is given as a browser would.
 *                 One stand-in, so a fix of it (as the padding-box change was) is made once.
 * Depends on:     @playwright/test (types only)
 * Source:         new in the kit; the copies of it in fourteen probe tests, joined (audit 10-14).
 */
import type { Page } from '@playwright/test';

// A box from "left top width height"; a part left out is 0.
export function rect(stated: string): DOMRect {
  const [x = 0, y = 0, w = 0, h = 0] = stated.trim().split(' ').filter(Boolean).map(Number);
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
}

export interface BoxOptions {
  /** The box of an element with no `data-box` (default: no size, at the origin). */
  readonly box?: string;
  /** The text box of an element with no `data-text` (default: no text box at all). */
  readonly text?: string;
  /** Text without `data-text` takes its element's own `data-box`, when it has one. */
  readonly textFromBox?: boolean;
  /** Which elements `checkVisibility` calls visible (default: all). */
  readonly visible?: (el: Element) => boolean;
}

// Put the stand-in on the jsdom prototypes; call it once, in a `beforeAll`.
export function installBoxes(options: BoxOptions = {}): void {
  const { box = '', text, textFromBox = false, visible = () => true } = options;
  Element.prototype.getBoundingClientRect = function boxOf(this: Element) {
    return rect(this.getAttribute('data-box') ?? box);
  };
  Element.prototype.checkVisibility = function seen(this: Element) {
    return visible(this);
  };
  Range.prototype.getClientRects = function rects(this: Range) {
    const node = this.startContainer;
    const el = node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as Element);
    const own = textFromBox ? el?.getAttribute('data-box') : null;
    const stated = el?.getAttribute('data-text') ?? own ?? text;
    return (stated === undefined ? [] : stated.split(',').map(rect)) as unknown as DOMRectList;
  };
}

// A page whose `evaluate` runs injected source in jsdom (a function it is given is not run).
export function evalPage(): Page {
  return {
    evaluate: (code: string | (() => unknown)) =>
      Promise.resolve(typeof code === 'function' ? null : ((0, eval)(code) as unknown)),
  } as unknown as Page;
}
