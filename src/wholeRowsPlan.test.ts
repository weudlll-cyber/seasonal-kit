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

import { planRows, rowsPast, type Room, type Row } from './wholeRowsPlan.js';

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
  downward: true,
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
    const grouped = stack([20, 30, 30, 20, 30, 30], [0, 3]);
    // The second heading would fit, but nothing under it would: the view ends above it.
    expect(planRows(grouped, room(grouped, { height: 110 })).cut).toBe(30);
  });
});

describe('after a scroll', () => {
  const rows = stack(Array.from({ length: 20 }, () => 30));

  it('moves a cut top row away in the scroll’s direction', () => {
    expect(planRows(rows, room(rows, { scrollTop: 40 })).scrollTop).toBe(60);
    expect(planRows(rows, room(rows, { scrollTop: 40, downward: false })).scrollTop).toBe(30);
    expect(whole(rows, room(rows, { scrollTop: 40 }))).toBe(true);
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

  it('scrolls past a heading whose card is too high to follow it, either way', () => {
    // A heading of 20, a card of 57 that fits the view of 68 alone, a second card.
    const cards = stack([30, 20, 57, 57], [1]);
    expect(planRows(cards, room(cards, { height: 68, scrollTop: 30 })).scrollTop).toBe(50);
    const up = room(cards, { height: 68, scrollTop: 30, downward: false });
    expect(planRows(cards, up).scrollTop).toBe(0);
  });

  it('never cuts down to the end of a row that is half out at the top', () => {
    // The first row is higher than the view and scrolled into; its rest is no whole row.
    const tall = stack([38, 38, 38]);
    expect(planRows(tall, room(tall, { height: 36, scrollTop: 24 }))).toEqual({
      scrollTop: 24,
      cut: 0,
    });
  });

  it('takes the other way where no row starts in the scroll’s own direction', () => {
    const four = stack([30, 30, 30, 30]);
    // Scrolled into the last row going down: the row above is the only place to rest.
    const last = room(four, { height: 40, scrollTop: 100, contentEnd: 140 });
    expect(planRows(four, last).scrollTop).toBe(90);
    // Going up from the heading at the top, with nothing above it that shows a whole row.
    const under = stack([20, 57, 30], [0]);
    const up = room(under, { height: 40, scrollTop: 10, downward: false });
    expect(planRows(under, up).scrollTop).toBe(77);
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

describe('a row too high to be shown whole or left out (v0.64.4)', () => {
  const room = {
    scrollTop: 0,
    height: 300,
    pinTop: 0,
    pinBottom: 0,
    contentEnd: 800,
    downward: true,
  };
  const head = { top: 0, bottom: 100, head: false };

  it('is read by scrolling: a list row higher than the view, a block over half of it', () => {
    expect(planRows([head, { top: 100, bottom: 500, head: false }], room).cut).toBe(0);
    expect(planRows([head, { top: 100, bottom: 400, head: false, block: true }], room).cut).toBe(0);
  });

  it('is cut away where it is a list row or a small block', () => {
    expect(planRows([head, { top: 200, bottom: 400, head: false }], room).cut).toBe(200);
    expect(planRows([head, { top: 200, bottom: 340, head: false, block: true }], room).cut).toBe(
      200,
    );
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
