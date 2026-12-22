// @vitest-environment jsdom
/**
 * @file   src/wholeRowsRoom.test.ts
 * @brief  The room a cut would leave (v0.65.0).
 *
 * Responsibility: `giveRoom` halves the gaps, then the neighbours' paddings, where the next row misses by no
 *                 more than a cut would free and the box goes on scrolling; else the room stays below the rows and
 *                 no row is given more height (v0.66.11); `takeBack` and
 *                 `liftRoom` undo it. jsdom lays nothing out: `look` computes the rows from the styles set.
 *                 A real browser: showcase/wholeRowsRoom.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { giveRoom, liftRoom, takeBack, type Look } from './wholeRowsRoom.js';

afterEach(() => {
  document.body.innerHTML = '';
});

interface Setup {
  height: number;
  rows?: number;
  scrolls?: boolean;
}

// A column of two gaps of 8 px around a list of 100 px rows with a gap of 8 px, a line of padding 6 px below.
function column(of: Setup) {
  document.body.innerHTML = `<div style="row-gap: 8px"><p></p><div id="box"><ul style="row-gap: 8px">${'<li></li>'.repeat(of.rows ?? 4)}</ul></div><p style="padding-top: 6px"></p></div>`;
  const box = document.getElementById('box') as HTMLElement;
  const outer = box.parentElement as HTMLElement;
  const list = box.firstElementChild as HTMLElement;
  const beside = outer.lastElementChild as HTMLElement;
  const given = (): number =>
    2 * (8 - parseFloat(outer.style.rowGap)) + (6 - parseFloat(beside.style.paddingTop));
  const gap = (): number => parseFloat(list.style.rowGap);
  const rowHeight = (li: HTMLElement): number => parseFloat(li.style.minHeight) || 100;
  const look = (): Look => {
    let top = 0;
    const rows = [...list.children].map((element) => {
      const height = rowHeight(element as HTMLElement);
      const row = { top, bottom: top + height, head: false, block: false, element };
      top += height + gap();
      return row;
    });
    return { height: of.height + given(), rows, pinBottom: 0 };
  };
  Object.defineProperties(box, {
    clientHeight: { get: () => of.height + given() },
    scrollHeight: { get: () => (of.scrolls === false ? 0 : 10_000) },
  });
  return { box, outer, list, beside, look };
}

describe('giveRoom: the parts around give', () => {
  it('halves the gaps where that brings the next row in', () => {
    // Row 2 ends at 208; 200 show: it misses by 8, which the gaps (8 + 4) give.
    const { box, outer, list, beside, look } = column({ height: 200 });
    giveRoom(box, look);
    expect([outer.style.rowGap, list.style.rowGap, beside.style.paddingTop]).toEqual([
      '4px',
      '4px',
      '6px',
    ]);
  });

  it('halves the paddings beside the box where the gaps are not enough', () => {
    // 193 show: the gaps free 8 of the 11 missing, the padding the other 3.
    const { box, beside, look } = column({ height: 193 });
    giveRoom(box, look);
    expect(beside.style.paddingTop).toBe('3px');
  });

  // Bingo's "My matches" rows (24 px of their own) stood 67 px high with the room spread over them (v0.66.10).
  it('leaves every row its own height where the parts cannot give', () => {
    const { box, outer, list, look } = column({ height: 150 });
    giveRoom(box, look);
    expect([outer.style.rowGap, list.style.rowGap]).toEqual(['8px', '8px']);
    for (const row of list.children) expect((row as HTMLElement).style.minHeight).toBe('');
  });

  it('gives nothing to a box that would then stop scrolling', () => {
    const { box, outer, look } = column({ height: 200, scrolls: false });
    giveRoom(box, look);
    expect(outer.style.rowGap).toBe('8px');
  });

  it('does nothing where every row shows', () => {
    const { box, list, look } = column({ height: 500 });
    giveRoom(box, look);
    expect([list.style.rowGap, box.getAttribute('style')]).toEqual(['8px', null]);
  });
});

describe('giveRoom: the frames around give', () => {
  // The column inside a page of 16 px block padding, inside one that scrolls.
  function framed(height: number) {
    const made = column({ height });
    const page = document.createElement('div');
    page.style.cssText = 'padding-top: 16px; padding-bottom: 16px';
    const scroller = document.createElement('div');
    scroller.style.cssText = 'overflow-y: auto; padding-top: 10px';
    page.append(made.outer);
    scroller.append(page);
    document.body.append(scroller);
    const look = (): Look => {
      const now = made.look();
      const given = 32 - parseFloat(page.style.paddingTop) - parseFloat(page.style.paddingBottom);
      return { ...now, height: now.height + given };
    };
    return { ...made, page, scroller, look };
  }

  it('halves their paddings where the column cannot, up to the one that scrolls', () => {
    // 187 show: the column gives 15 of the 21 missing.
    const { box, page, scroller, look } = framed(187);
    giveRoom(box, look);
    expect([page.style.paddingTop, page.style.paddingBottom]).toEqual(['8px', '8px']);
    expect(scroller.style.paddingTop).toBe('10px');
    takeBack(box);
    expect(page.style.paddingTop).toBe('16px');
  });
});

describe('takeBack and liftRoom', () => {
  it('puts back what stood there, and lifts it only for the moment', () => {
    const { box, outer, list, look } = column({ height: 200 });
    giveRoom(box, look);
    const again = liftRoom(box);
    expect([outer.style.rowGap, list.style.rowGap]).toEqual(['8px', '8px']);
    again();
    expect(outer.style.rowGap).toBe('4px');
    takeBack(box);
    expect([outer.style.rowGap, list.style.rowGap]).toEqual(['8px', '8px']);
  });
});

describe('giveRoom around parts that take no style', () => {
  it('passes by a box without a parent, a drawing beside it and a drawn row', () => {
    const box = document.createElement('div');
    const drawn = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const rows = [drawn, drawn];
    const look = (): Look => ({
      height: 75,
      pinBottom: 0,
      rows: rows.map((element, i) => ({
        element,
        top: i * 40,
        bottom: i * 40 + 40,
        head: false,
        block: false,
      })),
    });
    giveRoom(box, look);
    document.body.append(box.cloneNode());
    const beside = document.createElement('div');
    beside.append(box, drawn);
    giveRoom(box, look);
    expect(box.getAttribute('style')).toBeNull();
    expect(drawn.getAttribute('style')).toBeNull();
  });
});
