/**
 * @file   src/wholeRowsPlan.test.ts
 * @brief  The arithmetic of whole rows in a scrolling box (v0.62.0, K173).
 *
 * Responsibility: the visible part above the strip ends at a whole row for rows of one height at several box
 *                 heights, rows of mixed height and a grid; a heading is never last; a list that fits whole is
 *                 not cut; where not one row fits nothing is cut (the stop point); after a scroll a cut top row
 *                 goes, in the scroll's direction; the end stays reachable; sticky rows cover the view.
 * Depends on:     vitest
 * Source:         new in the kit (BACKLOG 156).
 */
import { describe, expect, it } from 'vitest';

import { bandFits, planRows, rowsPast, type Room, type Row } from './wholeRowsPlan.js';

const stack = (heights: readonly number[], heads: readonly number[] = []): Row[] => {
  let top = 0;
  return heights.map((height, i) => {
    const row = { top, bottom: top + height, head: heads.includes(i) };
    top += height;
    return row;
  });
};
const end = (rows: readonly Row[]): number => Math.max(...rows.map((r) => r.bottom));

const room = (rows: readonly Row[], over: Partial<Room>): Room => ({
  scrollTop: 0,
  height: 100,
  pinTop: 0,
  pinBottom: 0,
  contentEnd: end(rows),
  ...over,
});

// No row lies across the view's top or foot.
function whole(rows: readonly Row[], at: Room): boolean {
  const plan = planRows(rows, at);
  const top = plan.scrollTop + at.pinTop;
  const foot = plan.scrollTop + at.height - plan.cut - at.pinBottom;
  return [top, foot].every((y) => rows.every((r) => !(r.top < y - 1 && r.bottom > y + 1)));
}

describe('the foot of a list', () => {
  const rows = stack(Array.from({ length: 20 }, () => 22));

  it('ends at a whole row at every height, and cuts less than a row', () => {
    for (let height = 23; height <= 200; height += 7) {
      const plan = planRows(rows, room(rows, { height }));
      expect(plan.cut).toBeLessThan(22);
      expect((height - plan.cut) % 22).toBeCloseTo(0, 5);
    }
  });

  it('cuts nothing where the list fits whole, and nothing where not one row fits', () => {
    expect(planRows(rows.slice(0, 3), room(rows.slice(0, 3), {})).cut).toBe(0);
    expect(planRows(rows, room(rows, { height: 15 })).cut).toBe(0);
  });

  it('takes rows of mixed height, one line or two', () => {
    const mixed = stack([22, 40, 22, 40, 40, 22]);
    expect(planRows(mixed, room(mixed, { height: 100 })).cut).toBe(16);
    expect(planRows(mixed, room(mixed, { height: 130 })).cut).toBe(6);
  });

  it('takes a grid of cards: two to a line, lines of different height', () => {
    const grid = stack([60, 60, 45]).flatMap((line) => [line, { ...line }]);
    expect(planRows(grid, room(grid, { height: 150 })).cut).toBe(30);
    expect(whole(grid, room(grid, { height: 100 }))).toBe(true);
  });

  it('never ends on a heading', () => {
    const grouped = stack([20, 30, 30, 20, 40, 30], [0, 3]);
    // The second heading would fit, but nothing under it would: the view ends above it.
    expect(planRows(grouped, room(grouped, { height: 110 })).cut).toBe(30);
  });
});

describe('where a list is laid out with its top cut', () => {
  const rows = stack(Array.from({ length: 20 }, () => 30));

  it('moves a cut top row to the nearest row start, to the next where both are as far', () => {
    expect(planRows(rows, room(rows, { scrollTop: 40 })).scrollTop).toBe(30);
    expect(planRows(rows, room(rows, { scrollTop: 50 })).scrollTop).toBe(60);
    expect(planRows(rows, room(rows, { scrollTop: 45 })).scrollTop).toBe(60);
    expect(whole(rows, room(rows, { scrollTop: 40 }))).toBe(true);
  });

  it('leaves the position alone where it may not align (a list a user has scrolled)', () => {
    const at = room(rows, { scrollTop: 40 });
    expect(planRows(rows, at, false).scrollTop).toBe(40);
    // The foot is still cut to the last whole row of that position.
    expect(planRows(rows, at, false).cut).toBe(planRows(rows, { ...at, scrollTop: 40 }, false).cut);
  });

  it('leaves a whole top row where it is', () => {
    expect(planRows(rows, room(rows, { scrollTop: 60 }))).toEqual({ scrollTop: 60, cut: 10 });
  });

  it('keeps the end reachable: the last rows show whole and the answer stays', () => {
    const at = room(rows, { scrollTop: 500 });
    const plan = planRows(rows, at);
    expect(plan).toEqual({ scrollTop: 510, cut: 10 });
    // The browser's end with that cut is the same position: a second pass changes nothing.
    expect(planRows(rows, room(rows, { scrollTop: 510 }))).toEqual(plan);
  });

  it('leaves a row taller than the view to be scrolled through', () => {
    const tall = stack([30, 200, 30]);
    expect(planRows(tall, room(tall, { scrollTop: 80 })).scrollTop).toBe(80);
  });
});

describe('where a box rests', () => {
  const rows = stack(Array.from({ length: 20 }, () => 30));

  it('scrolls past a heading whose card is too high to follow it', () => {
    // A heading of 20, a card of 57 that fits the view of 68 alone, a second card.
    const cards = stack([30, 20, 57, 57], [1]);
    expect(planRows(cards, room(cards, { height: 68, scrollTop: 30 })).scrollTop).toBe(50);
  });

  it('never cuts down to the end of a row that is half out at the top', () => {
    // The first row is higher than the view and scrolled into; its rest is no whole row.
    const tall = stack([38, 38, 38]);
    expect(planRows(tall, room(tall, { height: 36, scrollTop: 24 }))).toEqual({
      scrollTop: 24,
      cut: 0,
    });
  });

  it('takes the only row start that shows a whole row, before or after', () => {
    const four = stack([30, 30, 30, 30]);
    // Scrolled into the last row: the row above is the only place to rest.
    const last = room(four, { height: 40, scrollTop: 100, contentEnd: 140 });
    expect(planRows(four, last).scrollTop).toBe(90);
    // In the heading at the top, with nothing above it that shows a whole row.
    const under = stack([20, 57, 30], [0]);
    expect(planRows(under, room(under, { height: 40, scrollTop: 10 })).scrollTop).toBe(77);
  });

  it('stays where no position would show a whole row', () => {
    const tall = stack([30, 30]);
    expect(planRows(tall, room(tall, { height: 20, scrollTop: 10 })).scrollTop).toBe(10);
  });

  it('counts what sticky rows cover at the top and the foot', () => {
    const at = room(rows, { scrollTop: 30, pinTop: 20, pinBottom: 15 });
    const plan = planRows(rows, at);
    expect(plan.scrollTop).toBe(40);
    expect(whole(rows, at)).toBe(true);
  });
});

describe('no cut larger than half of the view (v0.66.8)', () => {
  // Bingo's lobby at 1280 x 630: two cards of 115.6 and 177.9 px, 8 px apart, in a view of 299 px.
  const lobby = [
    { top: 0, bottom: 115.6, head: false },
    { top: 123.6, bottom: 301.5, head: false },
  ];
  const view = { scrollTop: 0, height: 299, pinTop: 0, pinBottom: 0, contentEnd: 301.5 };

  it('leaves the second card 2.5 px short instead of blanking 183 px under the first', () => {
    expect(planRows(lobby, view).cut).toBe(0);
  });

  it('still cuts where the band is half of the view or less', () => {
    const rows = stack([30, 30, 30, 30, 30]);
    expect(planRows(rows, room(rows, { height: 100 })).cut).toBe(10);
    // 50 of 100 px: the limit; 51: a band.
    const tall = stack([50, 100]);
    expect(planRows(tall, room(tall, { height: 100 })).cut).toBe(50);
    const wide = stack([49, 100]);
    expect(planRows(wide, room(wide, { height: 100 })).cut).toBe(0);
  });
});

describe('the band is smaller than the row it hides (v0.66.9, one limit with the half of the view)', () => {
  // Mini Games' round at 390 x 844 after the first guess: the last whole row (the input) ends at 598.6, the
  // ranking card's own row is 41.9 px high and starts 40.8 px further down; the view is 655.8 px.
  const round = [
    { top: 0, bottom: 44, head: false },
    { top: 546.6, bottom: 598.6, head: false },
    { top: 639.4, bottom: 681.3, head: false },
  ];
  const view = { scrollTop: 0, height: 655.8, pinTop: 0, pinBottom: 0, contentEnd: 760 };

  it('leaves the box uncut where the band (57.2 px) is bigger than the row it hides (41.9 px)', () => {
    expect(planRows(round, view).cut).toBe(0);
  });

  it('compares the band with the row alone, not with the heading above it', () => {
    // Mini Games' ranking at the same screen: a heading of 16.8 px, then rows of 39 to 40 px; the band of
    // 57.3 px is bigger than the row (39 px) although heading plus row (105 px) is higher.
    const ranked = [
      { top: 546.6, bottom: 598.6, head: false },
      { top: 614.6, bottom: 631.4, head: true },
      { top: 681.3, bottom: 720.1, head: false },
    ];
    expect(planRows(ranked, { ...view, contentEnd: 760 }).cut).toBe(0);
  });

  it('cuts where the band is smaller than the row it hides, and not where it is as high', () => {
    const rows = [
      { top: 0, bottom: 60, head: false },
      { top: 70, bottom: 130, head: false },
    ];
    // 100 px view: the band of 40 px under the first row hides a row of 60; a band of 60 does not.
    expect(planRows(rows, { ...view, height: 100, contentEnd: 130 }).cut).toBe(40);
    expect(planRows(rows, { ...view, height: 120, contentEnd: 130 }).cut).toBe(0);
  });
});

describe('above a pinned row a row is never left half over it (v0.66.11)', () => {
  // Bingo's result_player at 1280 x 630 at 1.5: nine rows, the heading "Out of the match" (22 px), then row #10
  // of 22 px; the pinned own row covers the foot, 14.1 px of #10 stand above it. The band under row 9 (36.1 px)
  // is bigger than the row it hides (22 px), which left the row cut through its text (v0.66.9, v0.66.10).
  const rows = stack([22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22], [9]);
  const view = { scrollTop: 0, height: 234.1, pinTop: 0, pinBottom: 0, contentEnd: 264 };

  it('cuts the band where a pin covers the foot', () => {
    // Nine rows end at 198; the pin covers the last 50 px of 284.1, so rows show to 234.1: the band is the
    // heading (22) and the 14.1 px of the next row, 36.1 px.
    const pinned = { ...view, height: 284.1, pinBottom: 50 };
    expect(planRows(rows, pinned).cut).toBeCloseTo(36.1, 1);
  });

  it('keeps the box uncut without a pin, where the row stands under the strip as the owner accepted', () => {
    expect(planRows(rows, { ...view, height: 234.1 }).cut).toBe(0);
  });
});

describe('bandFits, the one limit of a blank band (v0.66.10)', () => {
  it('holds a band smaller than the row it hides and no more than half of the view', () => {
    expect(bandFits(40, 60, 100)).toBe(true);
    expect(bandFits(60, 60, 200)).toBe(false);
    expect(bandFits(50, 300, 100)).toBe(true);
    expect(bandFits(51, 300, 100)).toBe(false);
  });
});

describe('a row too high to be shown whole or left out (v0.64.4)', () => {
  const room = {
    scrollTop: 0,
    height: 300,
    pinTop: 0,
    pinBottom: 0,
    contentEnd: 800,
  };
  const head = { top: 0, bottom: 100, head: false };

  it('is read by scrolling: a list row higher than the view, a block over half of it', () => {
    expect(planRows([head, { top: 100, bottom: 500, head: false }], room).cut).toBe(0);
    expect(planRows([head, { top: 100, bottom: 400, head: false, block: true }], room).cut).toBe(0);
  });

  it('is cut away where it is a list row or a small block', () => {
    const first = { top: 100, bottom: 250, head: false };
    expect(planRows([head, first, { top: 260, bottom: 460, head: false }], room).cut).toBe(50);
    const block = { top: 260, bottom: 400, head: false, block: true };
    expect(planRows([head, first, block], room).cut).toBe(50);
  });

  it('names the rows a cut takes away', () => {
    const rows = [
      head,
      { top: 100, bottom: 250, head: false },
      { top: 250, bottom: 340, head: false },
    ];
    expect(rowsPast(rows, room, 50)).toEqual([rows[2]]);
    expect(rowsPast(rows, room, 0)).toEqual([]);
  });
});
