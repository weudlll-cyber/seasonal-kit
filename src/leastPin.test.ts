// @vitest-environment jsdom
/**
 * @file   src/leastPin.test.ts
 * @brief  A list's least height is the same whether the own row's copy shows or not (v0.66.7).
 *
 * Responsibility: `watchLeastRows` on a list with a pinned own row: the same least height with the copy shown and
 *                 hidden, the copy's height in it only where the own row lies past the counted lines, a bottom copy
 *                 left out, and the copy's mark put back as it was. jsdom lays nothing out: the places are set by
 *                 hand, the copy's height follows its mark (`data-sk-own-shown`) and moves the rows under it.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { watchLeastRows } from './leastRows.js';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

// A panel (44 px around its box, a strip of 22) over a list: the copy, then three rows of 30 px with 4 between,
// the viewer's own the second. The copy is 40 px high while it shows and then moves the rows under it.
function panelOf(edge: 'top' | 'bottom', shown: boolean) {
  document.body.innerHTML = `<section style="min-height: 0px"><h2></h2><div class="sk-scroll-box" style="--sk-scroll-fade-height: 22px"><ul><li data-sk-own-pin="${edge}" style="position: sticky"></li><li></li><li data-sk-own></li><li></li></ul></div></section>`;
  const part = document.querySelector('section') as HTMLElement;
  const box = document.querySelector('.sk-scroll-box') as HTMLElement;
  const [copy, ...rows] = [...box.querySelectorAll('li')] as HTMLElement[];
  const copyHigh = (): number => (copy?.hasAttribute('data-sk-own-shown') === true ? 40 : 0);
  // Over the rows a top copy moves them down; a bottom copy stands after them.
  const moved = (): number => (edge === 'top' ? copyHigh() : 0);
  if (shown) copy?.setAttribute('data-sk-own-shown', '');
  Object.defineProperty(part, 'offsetHeight', { get: () => 244 });
  Object.defineProperty(box, 'offsetHeight', { get: () => 200 });
  box.getBoundingClientRect = () => new DOMRect(0, 40, 100, 200);
  if (copy !== undefined) copy.getBoundingClientRect = () => new DOMRect(0, 40, 100, copyHigh());
  rows.forEach((row, i) => {
    row.getBoundingClientRect = () => new DOMRect(0, 40 + moved() + i * 34, 100, 30);
  });
  return { part, copy: copy as HTMLElement };
}

const least = (part: HTMLElement, lines: number): number => {
  const stop = watchLeastRows(part, lines);
  const value = Number.parseFloat(part.getAttribute('data-sk-least') ?? '');
  stop();
  return value;
};

// Four rows with 4 between, the viewer's own the one at `ownAt` and three lines high (90 px, the others 30), as
// Mini Games' standings row with its diamonds; `beside` puts the own row on the line of the first row. A top copy
// of 40 px that moves nothing while it is hidden.
function tallPanel(ownAt: number, beside = false) {
  const items = [0, 1, 2, 3].map((i) => `<li${i === ownAt ? ' data-sk-own' : ''}></li>`).join('');
  document.body.innerHTML = `<section style="min-height: 0px"><h2></h2><div class="sk-scroll-box" style="--sk-scroll-fade-height: 22px"><ul><li data-sk-own-pin="top" style="position: sticky"></li>${items}</ul></div></section>`;
  const part = document.querySelector('section') as HTMLElement;
  const box = document.querySelector('.sk-scroll-box') as HTMLElement;
  const [copy, ...rows] = [...box.querySelectorAll('li')] as HTMLElement[];
  Object.defineProperty(part, 'offsetHeight', { get: () => 244 });
  Object.defineProperty(box, 'offsetHeight', { get: () => 200 });
  box.getBoundingClientRect = () => new DOMRect(0, 40, 100, 200);
  (copy as HTMLElement).getBoundingClientRect = () =>
    new DOMRect(0, 40, 100, copy?.hasAttribute('data-sk-own-shown') === true ? 40 : 0);
  let top = 40;
  rows.forEach((row, i) => {
    const high = i === ownAt ? 90 : 30;
    const at = beside && i === ownAt ? 40 : top;
    row.getBoundingClientRect = () => new DOMRect(0, at, 100, high);
    if (!(beside && i === ownAt)) top += high + 4;
  });
  return part;
}

describe("the viewer's own row is counted once, wherever it stands (v0.67.4)", () => {
  // 44 around the box, the first two of the others (30, 4, 30), the strip of 22 and the copy's 40.
  it.each([0, 1, 2, 3])('gives one least height with a tall own row at place %i', (at) => {
    expect(least(tallPanel(at), 2)).toBe(44 + 64 + 22 + 40);
  });

  it('takes nothing out for an own row that shares a line with another', () => {
    // The first line holds the own row beside a row of 30: two lines of the others (30, 4, 30) and the copy's room.
    expect(least(tallPanel(0, true), 1)).toBe(44 + 90 + 22 + 40);
  });

  it('counts a list that holds only the own row as a row, with no copy added', () => {
    document.body.innerHTML = `<section style="min-height: 0px"><div class="sk-scroll-box" style="--sk-scroll-fade-height: 22px"><ul><li data-sk-own-pin="top" style="position: sticky"></li><li data-sk-own></li></ul></div></section>`;
    const part = document.querySelector('section') as HTMLElement;
    const box = document.querySelector('.sk-scroll-box') as HTMLElement;
    const [copy, own] = [...box.querySelectorAll('li')] as HTMLElement[];
    Object.defineProperty(part, 'offsetHeight', { get: () => 244 });
    Object.defineProperty(box, 'offsetHeight', { get: () => 200 });
    box.getBoundingClientRect = () => new DOMRect(0, 40, 100, 200);
    (copy as HTMLElement).getBoundingClientRect = () => new DOMRect(0, 40, 100, 40);
    (own as HTMLElement).getBoundingClientRect = () => new DOMRect(0, 40, 100, 30);
    expect(least(part, 1)).toBe(44 + 30);
  });
});

// Five rows with 4 px between: the viewer's own at `ownAt` and `high` lines of 30 px, the four others one line each. The
// top copy is as high as the own row, as a game's copy of it is, and moves nothing while it is hidden.
function ownLines(high: number, ownAt: number) {
  const items = [0, 1, 2, 3, 4]
    .map((i) => `<li${i === ownAt ? ' data-sk-own' : ''}></li>`)
    .join('');
  document.body.innerHTML = `<section style="min-height: 0px"><h2></h2><div class="sk-scroll-box" style="--sk-scroll-fade-height: 22px"><ul><li data-sk-own-pin="top" style="position: sticky"></li>${items}</ul></div></section>`;
  const part = document.querySelector('section') as HTMLElement;
  const box = document.querySelector('.sk-scroll-box') as HTMLElement;
  const [copy, ...rows] = [...box.querySelectorAll('li')] as HTMLElement[];
  Object.defineProperty(part, 'offsetHeight', { get: () => 400 });
  Object.defineProperty(box, 'offsetHeight', { get: () => 356 });
  box.getBoundingClientRect = () => new DOMRect(0, 40, 100, 356);
  (copy as HTMLElement).getBoundingClientRect = () =>
    new DOMRect(0, 40, 100, copy?.hasAttribute('data-sk-own-shown') === true ? 30 * high : 0);
  let top = 40;
  rows.forEach((row, i) => {
    const own = i === ownAt ? 30 * high : 30;
    const at = top;
    row.getBoundingClientRect = () => new DOMRect(0, at, 100, own);
    top += own + 4;
  });
  return part;
}

describe('the least height does not depend on the own row, for any height or place (v0.67.4)', () => {
  // Two counted lines of the others (30, 4, 30), the 44 around the box, the strip of 22 and the copy's room: the own
  // row at 0 or 1 stands among the counted lines (the two tie orders), at 2 to 4 past them.
  const cases = [1, 2, 3, 4].flatMap((high) => [0, 1, 2, 3, 4].map((at) => [high, at] as const));
  it.each(cases)('own row of %i lines at place %i', (high, at) => {
    expect(least(ownLines(high, at), 2)).toBe(44 + 64 + 22 + 30 * high);
  });
});

describe('a list with a pinned own row (v0.66.7)', () => {
  it('has the same least height with its copy shown and hidden', () => {
    const hidden = least(panelOf('top', false).part, 1);
    const shown = least(panelOf('top', true).part, 1);
    expect(shown).toBe(hidden);
  });

  it('counts the copy where the own row lies past the counted lines', () => {
    // 44 around the box, one row of 30, the strip of 22, the copy's 40.
    expect(least(panelOf('top', false).part, 1)).toBe(44 + 30 + 22 + 40);
  });

  it('counts the copy wherever the own row stands, so the order of tied rows moves nothing (v0.67.1)', () => {
    // 44 around the box, two rows (30, 4, 30), the strip of 22 and the copy's 40: the own row among the
    // counted lines gives the same height as one past them.
    expect(least(panelOf('top', true).part, 2)).toBe(44 + 64 + 22 + 40);
  });

  it('leaves a bottom copy out: it moves no row', () => {
    expect(least(panelOf('bottom', true).part, 1)).toBe(44 + 30 + 22);
  });

  it('puts the copy as it was, shown or hidden', () => {
    const hidden = panelOf('top', false);
    least(hidden.part, 1);
    expect(hidden.copy.hasAttribute('data-sk-own-shown')).toBe(false);
    const shown = panelOf('top', true);
    least(shown.part, 1);
    expect(shown.copy.hasAttribute('data-sk-own-shown')).toBe(true);
  });
});
