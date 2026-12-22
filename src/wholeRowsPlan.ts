/**
 * @file   src/wholeRowsPlan.ts
 * @brief  Whole rows in a scrolling box, the arithmetic: how much to cut at the foot and where to rest.
 *
 * Responsibility: `planRows(rows, room, align)` answers, for a box that stands at `room.scrollTop`, how many px
 *                 more than its strip its bottom border takes (`cut`) and the scroll position whose top edge
 *                 cuts no row (`scrollTop`: the nearest row start, v0.66.8; the box's own where `align` is
 *                 off, for a box a user has scrolled). A cut is a band under the last whole row, and one limit
 *                 holds for it (v0.66.8, v0.66.9): it is smaller than the row it hides and no more than half
 *                 the view, else the box is not cut (only its strip): a band that is as high as the row
 *                 under it, or the half of the view, is blank room, not a cut row. A cut line is good where no row lies across it, so rows of one
 *                 height, rows of mixed height and grids of cards need no case of their own. A heading is
 *                 never the last thing shown, and only a row that shows whole ends the view. Where the
 *                 position would show none but a heading with a card too high to follow it, the box
 *                 rests at the next position that shows a whole row. Stop point (K172): where not one
 *                 whole row fits, nothing is cut; a row taller than the view is left to be scrolled
 *                 through, and so is a block that is no list row and takes more than half the view (a
 *                 board, since v0.64.4): cutting it would hide most of the box and show nothing whole.
 *                 `rowsPast` names the rows a cut takes away. No DOM: ./wholeRows measures and writes.
 * Used by:        ./wholeRows, ./foldHeadings (`bandFits`, the one limit of a blank band, v0.66.10)
 * Source:         seasonal-bingo-royale apps/web/src/components/useWholeRows.ts at b1e3c7e (branch
 *                 fix/kit-0.57.1): the same rule (the last whole row, no heading last), generalised to any
 *                 layout and to the top edge (K173).
 */

// One row or card, in the content's own coordinates (0 is the top of the scrolled content).
export interface Row {
  readonly top: number;
  readonly bottom: number;
  readonly head: boolean;
  // Not a list row: a title, a button, a card, a picture.
  readonly block?: boolean;
}

export interface Room {
  readonly scrollTop: number;
  // The visible height above the strip when nothing is cut.
  readonly height: number;
  // What sticky rows cover at the view's top and foot.
  readonly pinTop: number;
  readonly pinBottom: number;
  // The content's own height (the box's scroll height).
  readonly contentEnd: number;
}

export interface Plan {
  readonly cut: number;
  readonly scrollTop: number;
}

// Less than this is a rounding, not a cut row.
const SLACK = 0.75;

// A band of more than this part of the view is blank room, not a cut row (the half).
const BAND = 2;

// The rows that lie across the line `y`.
const across = (rows: readonly Row[], y: number): readonly Row[] =>
  rows.filter((row) => row.top < y - SLACK && row.bottom > y + SLACK);

// The view's foot in the content, and whether all that follows fits above it.
const limitOf = (room: Room, scrollTop: number): number => scrollTop + room.height - room.pinBottom;
const allFits = (rows: readonly Row[], room: Room, scrollTop: number): boolean =>
  rows.every((row) => row.bottom <= limitOf(room, scrollTop) + SLACK);

// Where the last row that shows whole ends, a heading aside; undefined where not one does.
function lastEnd(rows: readonly Row[], room: Room, scrollTop: number): number | undefined {
  const limit = limitOf(room, scrollTop);
  const start = scrollTop + room.pinTop;
  const ends = rows
    .filter((row) => !row.head && row.top >= start - SLACK && row.bottom <= limit + SLACK)
    .map((row) => row.bottom)
    .filter((end) => across(rows, end).length === 0);
  return ends.length === 0 ? undefined : Math.max(...ends);
}

// What of the view the pins leave.
const viewOf = (room: Room): number => room.height - room.pinTop - room.pinBottom;

// A row too high to be shown whole or left out: it is scrolled through.
const readThrough = (row: Row, view: number): boolean =>
  row.bottom - row.top > (row.block === true ? view / 2 : view);

// The scroll position to rest at: this one, unless its top edge cuts a row or nothing whole shows
// below it (a heading with a card too high to follow it); then the nearest row start from which a
// whole row shows (the one after it where both are as far).
function alignTop(rows: readonly Row[], room: Room): number {
  if (room.scrollTop <= SLACK) return room.scrollTop;
  const edge = room.scrollTop + room.pinTop;
  const cutRows = across(rows, edge);
  const view = viewOf(room);
  const shows = (at: number): boolean =>
    allFits(rows, room, at) || lastEnd(rows, room, at) !== undefined;
  if (cutRows.some((row) => readThrough(row, view))) return room.scrollTop;
  if (cutRows.length === 0 && shows(room.scrollTop)) return room.scrollTop;
  const tops = rows
    .map((row) => row.top)
    .filter((top) => across(rows, top).length === 0 && shows(top - room.pinTop));
  const after = tops.filter((top) => top > edge);
  const before = tops.filter((top) => top < edge);
  const next = after.length > 0 ? Math.min(...after) : undefined;
  const prev = before.length > 0 ? Math.max(...before) : undefined;
  const pick =
    prev === undefined || (next !== undefined && next - edge <= edge - prev) ? next : prev;
  return pick === undefined ? room.scrollTop : Math.max(0, pick - room.pinTop);
}

// The one limit of a blank band above the strip (v0.66.8, v0.66.9, v0.66.10): it is smaller than the row it
// hides and no more than half of the view; else it is blank room, and the box is left as it stands. The cut
// of whole rows and the heading fold (./foldHeadings) both ask it.
export function bandFits(band: number, row: number, view: number): boolean {
  return band < row && band <= view / BAND;
}

// How high the row is that a cut at `end` hides: the first row under it that is no heading (a heading goes
// with the row it heads, and the band is compared with that row alone, not with heading plus row).
function hiddenAfter(rows: readonly Row[], end: number): number {
  const past = rows.filter((row) => row.bottom > end + SLACK).sort((a, b) => a.top - b.top);
  const last = past.find((row) => !row.head) ?? past[past.length - 1];
  return last === undefined ? Infinity : last.bottom - last.top;
}

// How far above the view's foot the last whole row ends, where that band is smaller than the row it hides and
// no more than half of the view; else nothing is cut, as K172's stop point leaves nothing cut where not one
// row fits. Two rows of 116 and 178 px in a view of 299 px: the band of 183 px is bigger than the 178 px row
// it hides (v0.66.8). Mini Games' round at 390 x 844: the last whole row ends at 598.6, the next row is 41.9
// px high and starts 40.8 px further down, the band of 57.3 px is bigger than that row (v0.66.9).
function footCut(rows: readonly Row[], room: Room, scrollTop: number): number {
  if (allFits(rows, room, scrollTop)) return 0;
  const limit = limitOf(room, scrollTop);
  if (across(rows, limit).some((row) => readThrough(row, viewOf(room)))) return 0;
  const end = lastEnd(rows, room, scrollTop);
  if (end === undefined) return 0;
  const cut = Math.max(0, limit - end);
  // Above a pinned row the foot is the pin's top, not the strip: a row left standing half over it is cut through
  // its text, so the band is cut whatever its size within the half of the view (v0.66.11, K207; Bingo's own row).
  const fits =
    room.pinBottom > 0
      ? cut <= viewOf(room) / BAND
      : bandFits(cut, hiddenAfter(rows, end), viewOf(room));
  return fits ? cut : 0;
}

// The rows that end below the last one shown when the foot is cut by `cut`.
export function rowsPast<R extends Row>(rows: readonly R[], room: Room, cut: number): readonly R[] {
  if (cut < 0.5) return [];
  const end = limitOf(room, room.scrollTop) - cut;
  return rows.filter((row) => row.bottom > end + SLACK);
}

// `align` false: the box stays where it is (a list the user has scrolled, never moved by a script).
export function planRows(rows: readonly Row[], room: Room, align = true): Plan {
  const scrollTop = align ? alignTop(rows, room) : room.scrollTop;
  // A position near the end stays reachable only while the view is short enough for it: without this
  // the browser would pull the scroll back and the top row would be cut again.
  const reach = scrollTop > SLACK ? scrollTop + room.height - room.contentEnd : 0;
  const cut = Math.max(footCut(rows, room, scrollTop), reach, 0);
  return { cut: Math.round(cut * 100) / 100, scrollTop };
}
