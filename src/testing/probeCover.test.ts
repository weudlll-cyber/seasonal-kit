// @vitest-environment jsdom
/**
 * @file   src/testing/probeCover.test.ts
 * @brief  The probe's three faults of v0.64.0: a part over text or a control, an empty panel, a row
 *         shown twice; and the row's place in an element's name.
 *
 * Responsibility: an opaque part over a text or a control is named, also one that takes no pointer;
 *                 a clear part, a layer that lies over by design, a sticky part and a declared overlap
 *                 are not; a panel with a heading and controls and nothing seen beside them is named,
 *                 one with content or with neither rows nor a list is not; a row seen both in a list
 *                 and pinned is named once, and not where the list does not show it.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (BACKLOG 174).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { placeOf } from './playPlace.js';
import { BASE } from './probeBase.js';
import { runProbe, type Probe } from './probe.js';
import { COVER } from './probeCover.js';
import { RULES } from './probeRules.js';

// `data-box="left top width height"` is an element's layout; without it, a box with no size. Text takes
// its element's box.
const boxOf = (el: Element): DOMRect => {
  const [x = 0, y = 0, w = 0, h = 0] = (el.getAttribute('data-box') ?? '')
    .split(' ')
    .filter(Boolean)
    .map(Number);
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
};

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function box(this: Element) {
    return boxOf(this);
  };
  Element.prototype.checkVisibility = () => true;
  Range.prototype.getClientRects = function rects(this: Range) {
    const node = this.startContainer;
    const el = node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as Element);
    return (el?.hasAttribute('data-box') ? [boxOf(el)] : []) as unknown as DOMRectList;
  };
  for (const [name, value] of [
    ['clientWidth', 1000],
    ['clientHeight', 800],
  ] as const) {
    Object.defineProperty(document.documentElement, name, { configurable: true, value });
  }
  // What is painted at a point: the last element in the page's order that holds it and takes a pointer.
  document.elementFromPoint = (x: number, y: number) =>
    [...document.body.querySelectorAll('*')].reverse().find((el) => {
      const r = boxOf(el);
      const takes = getComputedStyle(el).pointerEvents !== 'none';
      return takes && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }) ?? null;
});

afterEach(() => {
  document.body.innerHTML = '';
});

const look = (html: string): Omit<Probe, 'moving'> => {
  document.body.innerHTML = html;
  return runProbe(44);
};

const TEXT = '<p data-box="100 100 200 20">a sentence</p>';
const over = (cover: string): readonly string[] => look(TEXT + cover).coveredParts;
const BALL = 'data-box="90 90 150 40"';

describe('coveredParts', () => {
  it('names a picture, a drawing or a solid box lying over a text', () => {
    for (const cover of [
      `<img alt="" ${BALL}>`,
      `<svg ${BALL}></svg>`,
      `<i style="background-color: rgb(1, 2, 3)" ${BALL}></i>`,
      `<i style="background-image: url(x.png)" ${BALL}></i>`,
    ]) {
      const found = over(cover);
      expect(found, cover).toHaveLength(1);
      expect(found[0]).toContain('lies over p "a sentence"');
    }
  });

  it('names one that takes no pointer, and gives the page its own rule back', () => {
    expect(over(`<img alt="" style="pointer-events: none" ${BALL}>`)).toHaveLength(1);
    expect(document.querySelector('img')?.style.pointerEvents).toBe('none');
  });

  it('names one over a control', () => {
    const found = look(`<button data-box="100 100 60 44">Go</button><img alt="" ${BALL}>`);
    expect(found.coveredParts.join()).toContain('lies over button');
  });

  it('is empty for a clear or faint box, a box that only holds the text and one beside it', () => {
    expect(over(`<i ${BALL}></i>`)).toEqual([]);
    expect(over(`<i style="background-color: rgba(1, 2, 3, 0.5)" ${BALL}></i>`)).toEqual([]);
    expect(over(`<i style="background-color: rgb(1, 2, 3); opacity: 0.4" ${BALL}></i>`)).toEqual(
      [],
    );
    expect(
      look(`<div style="background-color: rgb(1, 2, 3)" ${BALL}>${TEXT}</div>`).coveredParts,
    ).toEqual([]);
    expect(over('<img alt="" data-box="600 600 40 40">')).toEqual([]);
  });

  it('says nothing of a text the page took away between two slices of the pass', () => {
    document.body.innerHTML = `<div style="background-color: rgb(1, 2, 3)">${TEXT}</div>`;
    const pass = COVER.coveredParts(BASE, RULES, []);
    // The two elements' slices, then the pause before the hit test.
    for (let slice = 0; slice < 3; slice += 1) pass.next();
    document.querySelector('p')?.remove();
    document.body.style.backgroundColor = 'rgb(1, 2, 3)';
    const painted = document.elementFromPoint.bind(document);
    document.elementFromPoint = () => document.body;
    expect(pass.next().value).toEqual([]);
    document.elementFromPoint = painted;
  });

  it('leaves a layer, a sticky part and a declared overlap alone', () => {
    expect(over(`<div role="dialog"><img alt="" ${BALL}></div>`)).toEqual([]);
    expect(over(`<div style="position: sticky"><img alt="" ${BALL}></div>`)).toEqual([]);
    document.body.innerHTML = `${TEXT}<img alt="" ${BALL}>`;
    const meant = { overlaps: [{ control: 'img', over: 'p' }] };
    expect(runProbe(44, BASE, undefined, meant).coveredParts).toEqual([]);
  });
});

describe('coveredParts and the kit’s own menu', () => {
  it('leaves the kit’s open menu alone, in its header and over the docked chat', () => {
    const menu = (open: boolean): string =>
      `<header style="background-color: rgb(1, 2, 3)" ${BALL}>` +
      `<div class="sk-menu" data-sk-open="${String(open)}" ${BALL}></div></header>`;
    expect(over(menu(true))).toEqual([]);
    const chat = `<div class="sk-chat-dock"><button data-box="100 100 60 44">Chat</button></div>`;
    expect(look(chat + menu(true)).coveredParts).toEqual([]);
    // Closed, the header over a text is a fault like any box.
    expect(over(menu(false))).toHaveLength(1);
  });
});

const panel = (body: string): string =>
  `<section data-box="0 0 300 200"><h2 data-box="0 0 300 20">Patterns</h2>` +
  `<button data-box="0 30 60 44">Close</button>${body}</section>`;
const empty = (body: string): readonly string[] => look(panel(body)).emptyPanels;

describe('emptyPanels', () => {
  it('names a panel whose list is empty, or whose content is not seen', () => {
    expect(empty('<ul></ul>')[0]).toContain('no rows or content');
    expect(empty('<ul><li>row</li></ul>')).toHaveLength(1);
  });

  it('is empty for a panel with a row or a text to see, or one without a list to fill', () => {
    expect(empty('<ul><li data-box="0 80 100 20">row</li></ul>')).toEqual([]);
    expect(empty('<p data-box="0 80 100 20">Ready?</p>')).toEqual([]);
    expect(empty('')).toEqual([]);
  });

  it('says nothing of rows that a box around the panel has scrolled out of view', () => {
    const rows = panel('<ul><li data-box="0 150 100 20">row</li></ul>');
    const page = (high: number): readonly string[] =>
      look(`<main style="overflow: auto" data-box="0 0 300 ${String(high)}">${rows}</main>`)
        .emptyPanels;
    // The page shows the heading and the button, its rows wait below the fold.
    expect(page(100)).toEqual([]);
    // A list of the panel's own that shows none of them is still named.
    const squeezed =
      '<ul style="overflow: auto" data-box="0 90 100 0"><li data-box="0 150 100 20">row</li></ul>';
    expect(empty(squeezed)).toHaveLength(1);
  });

  it('asks only for a panel that has a heading and a control', () => {
    expect(look('<section data-box="0 0 300 200"><ul></ul></section>').emptyPanels).toEqual([]);
    expect(
      look('<section data-box="0 0 300 200"><h2 data-box="0 0 30 20">A</h2><ul></ul></section>')
        .emptyPanels,
    ).toEqual([]);
  });
});

const row = (top: number, name: string): string =>
  `<li class="rank-row" data-box="0 ${String(top)} 200 20"><b>1</b><span>${name}</span></li>`;
const twins = (listed: string, pinned: string): readonly string[] =>
  look(
    `<section data-box="0 0 300 300"><ol style="overflow: auto" data-box="0 0 200 100">${listed}</ol>` +
      `<ol data-box="0 100 200 20">${pinned}</ol></section>`,
  ).twinRows;

describe('twinRows', () => {
  it('names a row seen in the list and pinned below it', () => {
    const found = twins(row(0, 'Anna') + row(20, 'Ben'), row(100, 'Anna'));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('the same row twice');
    expect(found[0]).toContain('{row 1}');
  });

  it('is empty where the list’s copy lies under the list’s "More below" strip', () => {
    // Mini Games' match standings and Bingo's standings: the box is 100 px, its strip the last 22.
    const found = look(
      `<section data-box="0 0 300 300"><ol style="overflow: auto; border-bottom: 22px solid" ` +
        `data-box="0 0 200 100">${row(0, 'Anna')}${row(80, 'Ben')}</ol>` +
        `<ol data-box="0 100 200 20">${row(100, 'Ben')}</ol></section>`,
    );
    expect(found.twinRows).toEqual([]);
  });

  it('is empty where the list does not show the pinned row, and for two plain lists', () => {
    expect(twins(row(400, 'Anna') + row(20, 'Ben'), row(100, 'Anna'))).toEqual([]);
    expect(twins(row(0, 'Anna') + row(20, 'Ben'), row(100, 'Cleo') + row(120, 'Anna'))).toEqual([]);
  });
});

describe('twinRows outside a panel', () => {
  it('names a positioned row seen twice on the page itself, and no row without words', () => {
    const found = look(
      `<ol>${row(0, 'Anna')}<li data-box="0 20 200 20"></li></ol>` +
        `<ol style="position: fixed">${row(100, 'Anna')}<li data-box="0 120 200 20"></li></ol>`,
    ).twinRows;
    expect(found).toHaveLength(1);
  });
});

describe('a row’s place in a name', () => {
  it('is the row’s number among its list’s rows, for the row and what is in it', () => {
    document.body.innerHTML = '<ul><li>a</li><li><b class="name">Ben</b></li></ul>';
    const name = document.querySelector('.name');
    expect(name && BASE.nameOf(name)).toBe('b.name "Ben" {row 2}');
    // ./playPlace reads the same mark back (one spelling, `rowMark`), and `plainName` has none.
    expect(name && placeOf(BASE.nameOf(name))).toBe('b.name  {row 2}');
    expect(name && BASE.plainName(name)).toBe('b.name');
  });
});

describe('the pass over the covered parts (BACKLOG 171)', () => {
  it('tests one target in a step, so no step holds the page for long (BACKLOG 171)', () => {
    const lines = 6;
    document.body.innerHTML = TEXT.repeat(lines);
    const asked = vi.spyOn(document, 'elementFromPoint');
    const pass = COVER.coveredParts(BASE, RULES, []);
    let steps = 0;
    let most = 0;
    for (;;) {
      const before = asked.mock.calls.length;
      const at = pass.next();
      most = Math.max(most, asked.mock.calls.length - before);
      if (at.done === true) break;
      steps += 1;
    }
    asked.mockRestore();
    expect(steps).toBeGreaterThan(lines);
    // Five points of one target, never those of several at once.
    expect(most).toBeLessThanOrEqual(5);
  });
});
