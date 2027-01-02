// @vitest-environment jsdom
/**
 * @file   src/testing/sweepScroll.test.ts
 * @brief  The sweep's scroll to a list's first rows, and the scroll put back (K138, K371).
 *
 * Responsibility: `scrollToRows` brings the third row's place into the window by scrolling what scrolls the list, the list's own box
 *                 staying at its top, and `restoreScroll` puts every scroll position back; with fewer rows than asked it takes the
 *                 last there is, with none it does nothing. jsdom lays nothing out: boxes are what their data attributes say.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit; the scroll part of the former sweepResult test.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { restoreScroll, scrollToRows } from './sweepScroll.js';

const num = (el: Element, name: string): number => Number(el.getAttribute(name) ?? 0);

beforeEach(() => {
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function high(
    this: Element,
  ) {
    return num(this, 'data-scroll-height');
  });
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function client(
    this: Element,
  ) {
    return num(this, 'data-client-height');
  });
});

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('scrollToRows and restoreScroll', () => {
  const build = (boxScrolls: boolean): HTMLElement[] => {
    const content = boxScrolls ? '600' : '100';
    document.body.innerHTML = `
      <div id="outer" style="overflow-y:auto" data-scroll-height="900" data-client-height="400">
        <section>
          <div id="box" class="sk-scroll-box" style="overflow-y:auto" data-scroll-height="${content}" data-client-height="100">
            <ol><li>1</li><li>2</li><li id="three">3</li><li>4</li></ol>
          </div>
        </section>
      </div>`;
    const find = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
    return [find('outer'), find('box'), find('three')];
  };
  const record = (into: Element[]): void => {
    Element.prototype.scrollIntoView = function into_(this: Element) {
      into.push(this);
    };
  };

  it('scrolls the box’s place into view where the box scrolls, and puts every position back', () => {
    const [outer, box] = build(true);
    if (outer === undefined || box === undefined) throw new Error('no build');
    outer.scrollTop = 5;
    const into: Element[] = [];
    Element.prototype.scrollIntoView = function into_(this: Element) {
      into.push(this);
      outer.scrollTop = 300;
    };
    scrollToRows({ selector: 'li', least: 3 });
    expect(into).toEqual([box]);
    expect(outer.scrollTop).toBe(300);
    restoreScroll();
    expect(outer.scrollTop).toBe(5);
    // A second restore has nothing left to put back.
    outer.scrollTop = 9;
    restoreScroll();
    expect(outer.scrollTop).toBe(9);
  });

  it('scrolls the third row itself where the box has nothing more to show', () => {
    const [, , three] = build(false);
    const into: Element[] = [];
    record(into);
    scrollToRows({ selector: 'li', least: 3 });
    expect(into).toEqual([three]);
  });
});

describe('scrollToRows without a box, or with too few rows', () => {
  const record = (into: Element[]): void => {
    Element.prototype.scrollIntoView = function into_(this: Element) {
      into.push(this);
    };
  };

  it('scrolls the row itself where it is in no kit box', () => {
    document.body.innerHTML = '<ol><li>1</li><li id="two">2</li></ol>';
    const into: Element[] = [];
    record(into);
    scrollToRows({ selector: 'li', least: 2 });
    expect(into.map((el) => el.id)).toEqual(['two']);
  });

  it('takes the last row there is for fewer than asked, and nothing with none', () => {
    document.body.innerHTML = '<ol><li>1</li><li>2</li><li>3</li><li>4</li></ol>';
    const into: Element[] = [];
    record(into);
    scrollToRows({ selector: 'li', least: 9 });
    expect(into.map((el) => el.textContent)).toEqual(['4']);
    scrollToRows({ selector: '.none', least: 3 });
    expect(into).toHaveLength(1);
  });
});
