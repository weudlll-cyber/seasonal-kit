// @vitest-environment jsdom
/**
 * @file   src/testing/probeRules.test.ts
 * @brief  The probe's rules of v0.36.0 on a page whose boxes are given by attributes: boxes past
 *         the top and bottom, overlapping controls, the kit's own ellipsis and dense lists.
 *
 * Responsibility: a box across the page's top is reported, one across the bottom only where
 *                 nothing scrolls to it, one wholly outside or inside a scrolling box never; a
 *                 control lying over a part in the page's flow is reported, but not over a box
 *                 placed out of it, an inline one, or one it only touches; the chat bar's newest
 *                 message may end in an ellipsis and nothing else may; a link or a button in `.sk-dense-list`
 *                 passes at 24 px with 4 px clear, not at 23, not crowded, not outside the list,
 *                 and a field does not.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { probe, runProbe, type Probe } from './probe.js';

// `data-box="left top width height"` is an element's layout; without it, off to the side.
const boxOf = (el: Element): DOMRect => {
  const [x = 0, y = 0, w = 0, h = 0] = (el.getAttribute('data-box') ?? '')
    .split(' ')
    .filter(Boolean)
    .map(Number);
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h } as DOMRect;
};
// The page is 400 x 100; `data-page-height` says how much it scrolls.
const sizes: Record<string, (el: Element) => number> = {
  clientWidth: (el) => (el === document.documentElement ? 400 : 100),
  clientHeight: () => 100,
  scrollWidth: (el) => Number(el.getAttribute('data-scrollwidth') ?? 100),
  scrollHeight: (el) => Number(el.getAttribute('data-page-height') ?? 100),
};

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function box(this: Element) {
    return boxOf(this);
  };
  Element.prototype.checkVisibility = () => true;
  // The text's box is `data-text="left top width height"` of the element that holds it; none, no box.
  Range.prototype.getClientRects = function rects(this: Range) {
    const holder = this.startContainer as Element;
    const el = holder.nodeType === Node.TEXT_NODE ? holder.parentElement : holder;
    const at = el?.getAttribute('data-text');
    if (at === null || at === undefined) return [] as unknown as DOMRectList;
    const holderBox = document.createElement('i');
    holderBox.setAttribute('data-box', at);
    return [boxOf(holderBox)] as unknown as DOMRectList;
  };
  for (const [name, get] of Object.entries(sizes)) {
    Object.defineProperty(Element.prototype, name, {
      configurable: true,
      get(this: Element) {
        return get(this);
      },
    });
  }
});

afterEach(() => {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-page-height');
});

const look = (html: string): Omit<Probe, 'moving'> => {
  document.body.innerHTML = html;
  return runProbe(44);
};

describe('boxes past the top and bottom', () => {
  const page =
    '<i class="top" data-box="0 -18 40 44"></i><i class="low" data-box="0 80 40 44"></i>' +
    '<i class="away" data-box="0 -200 40 44"></i>' +
    '<div style="overflow: auto" data-box="0 0 90 90"><i data-box="0 -30 40 60"></i></div>';

  it('reports both on a page that does not scroll', () => {
    expect(look(page).outside).toEqual(['i.top y -18..26', 'i.low y 80..124']);
  });

  it('lets a scrolling page reach below, but never above', () => {
    document.documentElement.setAttribute('data-page-height', '500');
    expect(look(page).outside).toEqual(['i.top y -18..26']);
    const fixed = '<i class="f" style="position: fixed" data-box="0 80 40 44"></i>';
    expect(look(fixed).outside).toEqual(['i.f y 80..124']);
  });
});

describe('overlapping controls', () => {
  const button = '<button data-box="0 0 50 50">b</button>';

  it('reports a control over a part beside it, or beside a box around it', () => {
    const over = look(`<div data-box="0 0 90 90">${button}<p data-box="0 40 90 40"></p></div>`);
    expect(over.overlaps).toEqual(['button "b" over p']);
    const around = look(
      `<div data-box="0 0 90 40">${button}</div><section data-box="0 40 90 40"></section>`,
    );
    expect(around.overlaps).toEqual(['button "b" over section']);
  });

  it.each([
    '<p style="position: absolute" data-box="0 0 90 90"></p>',
    '<span style="display: inline" data-box="0 0 90 90"></span>',
    '<p data-box="0 48 90 40"></p>',
  ])('leaves a control beside %s', (other) => {
    expect(look(`${button}${other}`).overlaps).toEqual([]);
  });

  it('leaves what a game declared, there only, and still sees what lies behind it', () => {
    const grid =
      '<div class="stage" data-box="0 0 90 90"><button class="log" data-box="0 0 50 50">log</button>' +
      '<p class="board" data-box="0 0 90 90"></p><p class="note" data-box="0 40 90 40"></p></div>';
    document.body.innerHTML = grid;
    const meant = (over: string) =>
      runProbe(44, undefined, undefined, { overlaps: [{ control: '.log', over }] });
    expect(meant('.board').overlaps).toEqual(['button.log "log" over p.note']);
    expect(meant('.elsewhere').overlaps).toEqual(['button.log "log" over p.board']);
    expect(meant('.stage').overlaps).toEqual([]);
  });

  it('refuses a declared overlap without a decision number', async () => {
    const page = { evaluate: () => Promise.resolve(null) } as unknown as Page;
    const bare = { control: '.log', over: '.board', decision: 'the owner said so' };
    await expect(probe(page, 44, [bare])).rejects.toThrow(
      'the intended overlap of ".log" over ".board" names no decision number',
    );
    await expect(probe(page, 44, [{ ...bare, decision: 'O97' }])).resolves.toEqual({
      moving: [],
    });
  });

  it('says nothing of a control in a menu placed over the page', () => {
    const menu = `<div style="position: absolute" data-box="0 0 90 90">${button}</div>`;
    expect(look(`${menu}<p data-box="0 0 90 90"></p>`).overlaps).toEqual([]);
  });
});

describe('the kit’s own ellipsis, and an ellipsis on purpose', () => {
  const clipped = (name: string, style: string): string =>
    `<div class="${name}" style="overflow: hidden; ${style}" data-box="0 0 40 20"><span data-box="0 0 40 20" data-text="0 0 80 20">x</span></div>`;

  it('is the chat bar’s newest message and a clip that has none', () => {
    const seen = look(clipped('sk-chat-bar-newest', '') + clipped('mine', ''));
    expect(seen.cut).toEqual([
      'span "x", cut by div.mine (box 0,0 40x20, overflow hidden/hidden, contain none), text 0,0 80x20, fit none yet',
    ]);
  });

  it('is no cut where the clipping box ends the line in dots on purpose (v0.60.6)', () => {
    expect(look(clipped('dots', 'text-overflow: ellipsis')).cut).toEqual([]);
    // Only the nearest clip counts: a clip inside the dots' box that has none cuts.
    const inner =
      '<div style="overflow: hidden" data-box="0 0 20 20"><span data-box="0 0 20 20" data-text="0 0 60 20">y</span></div>';
    const nested = `<div style="overflow: hidden; text-overflow: ellipsis" data-box="0 0 40 20">${inner}</div>`;
    expect(look(nested).cut).toEqual([
      expect.stringMatching(/^span "y", cut by div \(box 0,0 20x20/),
    ]);
  });
});

describe('boxes inside the kit’s own ellipsis', () => {
  // Mini Games' running round on a phone: the newest message ends in the chat bar's ellipsis,
  // and the box around its words reaches far past the window (their CI at kit v0.38.0).
  const bar = (name: string): string =>
    '<button class="sk-chat-bar" data-box="0 0 390 44">' +
    `<span class="${name}" style="overflow: hidden" data-box="40 10 300 20">` +
    '<span class="sk-chat-bar-last" data-box="80 10 900 20"></span></span></button>';

  it('are not outside the window, there only', () => {
    expect(look(bar('sk-chat-bar-newest')).outside).toEqual([]);
    expect(look(bar('mine')).outside).toEqual(['span.sk-chat-bar-last 80..980']);
  });
});

describe('what is not visible', () => {
  // A cut name in a row on the page, and one in a row clipped away.
  const rows = (): string =>
    '<div style="overflow: hidden" data-box="0 0 40 30">' +
    '<span class="seen" data-box="0 0 40 20" data-text="0 0 80 20">a</span>' +
    '<span class="gone" data-box="0 40 40 20" data-text="0 40 80 20">b</span>' +
    '</div>';

  it('is said at the end of its finding, and nothing else changes', () => {
    expect(look(rows()).cut).toEqual([
      expect.stringMatching(/^span\.seen "a", cut by div .*, fit none yet$/),
      expect.stringMatching(/^span\.gone "b", cut by div .*, fit none yet \(not visible\)$/),
    ]);
  });
});

describe('a row the kit’s whole-row cut holds back', () => {
  // A list box 60 px high that does not scroll: its last 30 px are the cut, the box's bottom border.
  const list = (cut: string): string =>
    `<ol style="overflow: hidden; border-bottom: 30px solid; ${cut}" data-box="0 0 90 60">` +
    '<li data-box="0 0 90 30" data-text="0 5 80 20">shown</li>' +
    '<li data-box="0 30 90 30" data-text="0 35 80 30">held</li></ol>';

  it('is not cut text; under a border without that cut it is', () => {
    expect(look(list('--sk-scroll-cut: 30px')).cut).toEqual([]);
    expect(look(list('')).cut).toEqual([expect.stringMatching(/^li "held" \{row 2\}, cut by ol /)]);
  });
});

describe('a dense list', () => {
  const link = (y: number, height = 24): string =>
    `<li><a href="#p" style="display: block" data-box="0 ${String(y)} 80 ${String(height)}">p</a></li>`;
  const small = (html: string): number => look(html).smallTargets.length;

  it('passes links of 24 px with 4 px between them, there only', () => {
    const rows = `${link(0)}${link(28)}`;
    expect(small(`<ol class="sk-dense-list">${rows}</ol>`)).toBe(0);
    expect(small(`<ol>${rows}</ol>`)).toBe(2);
  });

  it('names the missing stylesheet where the list has none', () => {
    const rows = link(0, 20);
    expect(look(`<ol class="sk-dense-list">${rows}</ol>`).smallTargets).toEqual([
      'a "p" {row 1} 80x20 (.sk-dense-list has no style here: load @seasonal/kit/components.css)',
    ]);
    const styled = `<ol class="sk-dense-list" style="--sk-dense-list: 1">${rows}</ol>`;
    expect(look(styled).smallTargets).toEqual(['a "p" {row 1} 80x20']);
  });

  it('passes a button of 24 px there, and reports it outside such a list', () => {
    const button = '<li><button data-box="0 0 80 24">b</button></li>';
    expect(small(`<ol class="sk-dense-list">${button}</ol>`)).toBe(0);
    expect(look(`<ol>${button}</ol>`).smallTargets).toEqual(['button "b" {row 1} 80x24']);
  });

  it('counts no neighbour that is scrolled out of view', () => {
    // A box 24 px high shows the first link; the next lies 2 px under it, scrolled away.
    const scrolled = `<div style="overflow: auto" data-box="0 0 90 24"><ol class="sk-dense-list">${link(0)}${link(26)}</ol></div>`;
    expect(look(scrolled).smallTargets).toEqual([]);
    // Both in sight, the same 2 px between them are too little for each.
    expect(small(`<ol class="sk-dense-list">${link(0)}${link(26)}</ol>`)).toBe(2);
  });

  it('counts no neighbour below the window while the link is in it', () => {
    // The window is 100 px high.
    expect(look(`<ol class="sk-dense-list">${link(76)}${link(101)}</ol>`).smallTargets).toEqual([]);
  });

  it.each([
    ['a link under 24 px', link(0, 23)],
    ['links with no room between them', `${link(0)}${link(25)}`],
    ['a button under 24 px', '<button data-box="0 0 80 23">b</button>'],
    ['a field', '<input data-box="0 0 80 24">'],
  ])('does not pass %s', (_what, rows) => {
    expect(small(`<ol class="sk-dense-list">${rows}</ol>`)).toBeGreaterThan(0);
  });
});

describe('a control at a scroll edge', () => {
  // A list 40 px high with a button just under it; the window is 100 px high.
  const list = (rows: string): string =>
    `<div style="overflow: auto" data-box="0 0 90 40"><ol class="sk-dense-list">${rows}</ol></div>` +
    '<button data-box="0 40 80 44">dock</button>';
  const link = (y: number, height: number): string =>
    `<li><a href="#p" style="display: block" data-box="0 ${String(y)} 80 ${String(height)}">p</a></li>`;

  it('is not judged while half scrolled out, whatever lies past the edge', () => {
    expect(look(list(link(28, 24))).smallTargets).toEqual([]);
    expect(look(list(link(18, 44))).smallTargets).toEqual([]);
    expect(look(`<ul>${list(link(25, 30))}</ul>`).smallTargets).toEqual([]);
  });

  it('is judged where it is whole', () => {
    expect(look(list(link(0, 20))).smallTargets).toHaveLength(1);
    expect(look(list(link(16, 24))).smallTargets).toEqual([
      'a "p" {row 1} 80x24 (.sk-dense-list has no style here: load @seasonal/kit/components.css)',
    ]);
  });

  it.each([
    ['the window’s lower edge', '0 90 80 20'],
    ['the window’s right edge', '390 0 20 20'],
  ])('is not judged across %s', (_edge, box) => {
    expect(look(`<button data-box="${box}">b</button>`).smallTargets).toEqual([]);
  });

  it('is judged as before where nothing of it is seen', () => {
    expect(look(list(link(60, 20))).smallTargets).toHaveLength(1);
    expect(look('<button data-box="0 200 80 20">b</button>').smallTargets).toEqual([
      'button "b" 80x20 (not visible)',
    ]);
  });
});

describe('declared smaller targets', () => {
  const page = {
    evaluate: (code: string | (() => unknown)) =>
      Promise.resolve(typeof code === 'function' ? null : ((0, eval)(code) as unknown)),
  } as unknown as Page;
  const cell = (size: number, extra = 'class="cell"'): string =>
    `<button ${extra} data-box="0 0 ${String(size)} ${String(size)}">c</button>`;
  const small = async (html: string, selector: string, decision = 'K18') => {
    document.body.innerHTML = html;
    const intendedTargets = [{ selector, decision }];
    return (await probe(page, 44, [], { intendedTargets })).smallTargets;
  };

  it('passes a declared control of 24 px or more, and no other', async () => {
    await expect(small(cell(42) + cell(24), '.cell')).resolves.toEqual([]);
    await expect(small(cell(42, 'class="other"'), '.cell')).resolves.toEqual([
      'button.other "c" 42x42',
    ]);
    // A checkbox is measured by its label, which the selector may name.
    const box = '<label class="cell" data-box="0 0 42 42"><input type="checkbox">x</label>';
    await expect(small(box, '.cell')).resolves.toEqual([]);
  });

  it('never passes a control under 24 px', async () => {
    await expect(small(cell(23), '.cell')).resolves.toEqual(['button.cell "c" 23x23']);
  });

  it('refuses a declaration without a decision number', async () => {
    await expect(small(cell(42), '.cell', 'small cells')).rejects.toThrow(
      'the intended target of ".cell" names no decision number',
    );
  });
});
