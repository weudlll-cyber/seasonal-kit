// @vitest-environment jsdom
/**
 * @file   src/testing/sweepResult.test.ts
 * @brief  The sweep's looks at a result's rows (v0.50.1, K138).
 *
 * Responsibility: `scrollToRows` brings the third row's place into the window by scrolling what
 *                 scrolls the result, the box the rows are in staying at its top, and
 *                 `restoreScroll` puts every scroll position back; `rowsMeasure` and `partFacts`
 *                 measure the kit's result (rows, head, padding, gaps, the scroller's room), and
 *                 `resultLines` finds nothing for a page without it, for a wide layout, for a first
 *                 part that ends inside the screen and for one whose head, reveal floor and three
 *                 real rows need more than the screen has (the accepted scroll), and finds the
 *                 first part that runs past a screen it could have fitted, on the page and in a
 *                 docked scroller, but none in the phone's page, where the part is as high as its
 *                 content (K261). A panel result (v0.52.1) has its first three rows counted cut where
 *                 the panel, or a box inside it that clips, ends above them; no panel, a page result
 *                 and no rows give null. jsdom lays nothing out: boxes are what their data attributes say.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { partFacts, restoreScroll, resultLines, rowsMeasure, scrollToRows } from './sweepResult.js';

const num = (el: Element, name: string): number => Number(el.getAttribute(name) ?? 0);

// The two measures of `rowsMeasure`: where the first three rows end, and how many of them a panel cuts.
const floorOf = (): number | null => rowsMeasure({ rows: 'li', panel: false, count: 3 });
const cutOf = (): number | null => rowsMeasure({ rows: 'li', panel: true, count: 3 });

// A page whose `evaluate` runs the function here, in jsdom.
const page = {
  evaluate: (run: (arg?: unknown) => unknown, arg?: unknown) => Promise.resolve(run(arg)),
} as unknown as Page;

beforeEach(() => {
  document.documentElement.style.fontSize = '16px';
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(function shown(this: Element) {
    return (this.hasAttribute('data-hidden') ? [] : [{}]) as unknown as DOMRectList;
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function box(
    this: Element,
  ) {
    const top = num(this, 'data-top');
    const bottom = num(this, 'data-bottom');
    return { top, bottom, height: bottom - top } as DOMRect;
  });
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
        <div class="sk-result-first">
          <div id="box" style="overflow-y:auto" data-scroll-height="${content}" data-client-height="100">
            <ol><li>1</li><li>2</li><li id="three">3</li><li>4</li></ol>
          </div>
        </div>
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

  it('takes the last row there is for fewer than asked, and nothing with none', () => {
    build(false);
    const into: Element[] = [];
    record(into);
    scrollToRows({ selector: 'li', least: 9 });
    expect(into.map((el) => el.textContent)).toEqual(['4']);
    scrollToRows({ selector: '.none', least: 3 });
    expect(into).toHaveLength(1);
  });
});

// One result: head 100 px, a reveal, the placings; the third row ends `floor` below the placings' top.
function result(o: {
  readonly stacked?: boolean;
  readonly floor?: number;
  readonly firstBottom: number;
  readonly docked?: boolean;
  readonly phonePage?: boolean;
  readonly panel?: boolean;
  readonly reveal?: boolean;
  // The reveal's floor in px as the page gives it (`--sk-reveal-floor`); 4 rem at 16 px by default.
  readonly revealFloor?: number;
}): void {
  const placesTop = o.stacked === false ? 120 : 220;
  const floor = o.floor ?? 0;
  const rows =
    o.floor === undefined
      ? ''
      : [1, 2, 3]
          .map((n) => `<li data-bottom="${String(placesTop + (floor * n) / 3)}">row</li>`)
          .join('');
  const reveal =
    o.reveal === false
      ? ''
      : '<div class="sk-result-reveal" data-top="120" data-bottom="200"></div>';
  const first = `<div class="sk-result-first" style="padding:10px 0;row-gap:8px;--sk-reveal-floor:${String(o.revealFloor ?? 64)}px" data-top="0" data-bottom="${String(o.firstBottom)}">
    <div class="sk-result-head" data-top="10" data-bottom="110"></div>${reveal}
    <div class="sk-result-places" data-top="${String(placesTop)}" data-bottom="500">${rows}</div></div>`;
  const variant = o.panel === true ? 'panel' : 'page';
  document.body.innerHTML =
    o.docked === true
      ? `<div class="sk-result${o.phonePage === true ? ' sk-docked-main' : ''}" data-sk-variant="${variant}" style="overflow-y:auto" data-top="0" data-client-height="600">${first}</div>`
      : `<section class="sk-result" data-sk-variant="${variant}">${first}</section>`;
}

describe('rowsMeasure (the floor) and partFacts', () => {
  it('measure the third row, and the part’s head, padding, gaps and room', () => {
    result({ firstBottom: 700, floor: 200 });
    expect(floorOf()).toBe(200);
    // 10 + 10 padding, 100 head, the reveal floor of 64 px, 2 gaps of 8.
    expect(partFacts()).toEqual({
      others: 20 + 100 + 64 + 16,
      stacked: true,
      height: 700,
      room: window.innerHeight,
      top: 0,
      page: false,
    });
  });

  it('follow the reveal’s floor the page gives, a game’s own included', () => {
    result({ firstBottom: 700, floor: 200, revealFloor: 100 });
    expect(partFacts()?.others).toBe(20 + 100 + 100 + 16);
  });

  it('take the docked scroller’s room, and no reveal as no reveal floor', () => {
    result({ firstBottom: 650, floor: 200, docked: true, reveal: false });
    expect(partFacts()).toMatchObject({ others: 20 + 100 + 8, stacked: true, room: 600, top: 0 });
  });

  it('are none without the kit’s result, for a panel, and without rows', () => {
    document.body.innerHTML = '<p>no result</p>';
    expect([floorOf(), partFacts()]).toEqual([null, null]);
    result({ firstBottom: 700, floor: 200, panel: true });
    expect([floorOf(), partFacts()]).toEqual([null, null]);
    result({ firstBottom: 700 });
    expect(floorOf()).toBeNull();
  });

  it('count neither a hidden row nor one inside another', () => {
    result({ firstBottom: 700, floor: 200 });
    const rows = document.querySelectorAll('li');
    rows[0]?.setAttribute('data-hidden', '');
    rows[1]?.append(Object.assign(document.createElement('li'), { textContent: 'inside' }));
    expect(floorOf()).toBe(200);
  });

  it('say a wide layout is not stacked', () => {
    result({ firstBottom: 700, floor: 200, stacked: false });
    expect(partFacts()?.stacked).toBe(false);
  });
});

describe('resultLines', () => {
  it('finds nothing without the kit’s result, for a wide layout or with no rows', async () => {
    document.body.innerHTML = '<p>no result</p>';
    expect(await resultLines(page, 'li')).toEqual([]);
    result({ firstBottom: 3000, floor: 200, stacked: false });
    expect(await resultLines(page, 'li')).toEqual([]);
    result({ firstBottom: 3000 });
    expect(await resultLines(page, 'li')).toEqual([]);
  });

  it('accepts a first part that ends inside the screen, and one that cannot fit it', async () => {
    // Needs 200 + 200 = 400 of a 768 px screen: it must end inside it.
    result({ firstBottom: 700, floor: 200 });
    expect(await resultLines(page, 'li')).toEqual([]);
    // The three rows make it 1200 px: the result scrolls, and that is accepted there.
    result({ firstBottom: 3000, floor: 1200 });
    expect(await resultLines(page, 'li')).toEqual([]);
  });

  it('finds a first part that runs past a screen it could have fitted', async () => {
    result({ firstBottom: 900, floor: 200 });
    expect(await resultLines(page, 'li')).toEqual([
      "the result's first part runs 132 px past the screen, though head, the reveal's floor and three rows need 400 of 768 px (K138)",
    ]);
  });

  it('measures the docked scroller’s room, not the window’s', async () => {
    // 600 px of room: 400 needed fits, a part of 650 runs 50 px past it.
    result({ firstBottom: 650, floor: 200, docked: true });
    expect((await resultLines(page, 'li'))[0]).toContain('runs 50 px past the screen');
    result({ firstBottom: 650, floor: 600, docked: true });
    expect(await resultLines(page, 'li')).toEqual([]);
  });

  it('finds nothing in the phone’s page, where the part is as high as its content (K261)', async () => {
    document.documentElement.setAttribute('data-sk-view', 'phone');
    try {
      result({ firstBottom: 3000, floor: 200, docked: true, phonePage: true });
      expect(partFacts()?.page).toBe(true);
      expect(await resultLines(page, 'li')).toEqual([]);
      expect(await resultLines(page, 'li', true)).toEqual(['scrolls']);
      // The same docked main outside the phone view is a box of its own again.
      document.documentElement.removeAttribute('data-sk-view');
      result({ firstBottom: 3000, floor: 200, docked: true, phonePage: true });
      expect(await resultLines(page, 'li')).toHaveLength(1);
    } finally {
      document.documentElement.removeAttribute('data-sk-view');
    }
  });

  it('only says fits or scrolls when asked to measure', async () => {
    result({ firstBottom: 900, floor: 200 });
    expect(await resultLines(page, 'li', true)).toEqual(['fits']);
    result({ firstBottom: 900, floor: 1200 });
    expect(await resultLines(page, 'li', true)).toEqual(['scrolls']);
    document.body.innerHTML = '';
    expect(await resultLines(page, 'li', true)).toEqual([]);
  });
});

describe('a panel result (v0.52.1, K138 covers panels too)', () => {
  it('has its first three rows counted cut where the panel ends above them', async () => {
    // Rows end at 287, 353 and 420 (floor 200 under the placings' top of 220).
    result({ firstBottom: 700, floor: 200, panel: true });
    expect(cutOf()).toBe(0);
    expect(await resultLines(page, 'li')).toEqual([]);
    result({ firstBottom: 300, floor: 200, panel: true });
    expect(cutOf()).toBe(2);
    expect(await resultLines(page, 'li')).toEqual([
      'the panel cuts 2 of its first three placings before it scrolls (K138)',
    ]);
  });

  it('counts a row cut by a box inside the panel that clips, and none past the third', () => {
    result({ firstBottom: 700, floor: 200, panel: true });
    document.querySelector('.sk-result-places')?.setAttribute('style', 'overflow-y:auto');
    // The placings box ends at 500, below every row: nothing is cut.
    expect(cutOf()).toBe(0);
    document.querySelector('.sk-result-places')?.setAttribute('data-bottom', '400');
    expect(cutOf()).toBe(1);
    document
      .querySelector('.sk-result-places')
      ?.append(Object.assign(document.createElement('li'), { textContent: 'a fourth, past 400' }));
    expect(cutOf()).toBe(1);
  });

  it('is null for no panel, for a page result and without rows, and is not asked to measure', async () => {
    document.body.innerHTML = '<p>no result</p>';
    expect(cutOf()).toBeNull();
    result({ firstBottom: 700, floor: 200 });
    expect(cutOf()).toBeNull();
    result({ firstBottom: 300, panel: true });
    expect(cutOf()).toBeNull();
    result({ firstBottom: 300, floor: 200, panel: true });
    expect(await resultLines(page, 'li', true)).toEqual([]);
  });
});
