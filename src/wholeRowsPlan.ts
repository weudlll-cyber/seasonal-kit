/**
 * @file   src/wholeRowsPlan.ts
 * @brief  Whole rows in a scrolling box, the arithmetic: how much to cut at the foot and where to rest.
 *
 * Responsibility: `planRows(rows, room)` answers, for a box that has scrolled to `room.scrollTop`, how many px
 *                 more than its strip its bottom border takes (`cut`) and the scroll position whose top edge
 *                 cuts no row (`scrollTop`). A cut line is good where no row lies across it, so rows of one
 *                 height, rows of mixed height and grids of cards need no case of their own. A heading is
 *                 never the last thing shown. Stop point (K172): where not one whole row fits, nothing is
 *                 cut; a row taller than the view is left to be scrolled through. No DOM: ./wholeRows
 *                 measures and writes.
 * Used by:        ./wholeRows
 * Source:         seasonal-bingo-royale apps/web/src/components/useWholeRows.ts at b1e3c7e (branch
 *                 fix/kit-0.57.1): the same rule (the last whole row, no heading last), generalised to any
 *                 layout and to the top edge after a scroll (K173).
 */

// One row or card, in the content's own coordinates (0 is the top of the scrolled content).
export interface Row {
  readonly top: number;
  readonly bottom: number;
  readonly head: boolean;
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
  // The way the last scroll went.
  readonly downward: boolean;
}

export interface Plan {
  readonly cut: number;
  readonly scrollTop: number;
}

// Less than this is a rounding, not a cut row.
const SLACK = 0.75;

// The rows that lie across the line `y`.
const across = (rows: readonly Row[], y: number): readonly Row[] =>
  rows.filter((row) => row.top < y - SLACK && row.bottom > y + SLACK);

// The scroll position whose top edge cuts no row: the next row's start in the scroll's direction.
function alignTop(rows: readonly Row[], room: Room): number {
  const edge = room.scrollTop + room.pinTop;
  const cutRows = room.scrollTop > SLACK ? across(rows, edge) : [];
  const view = room.height - room.pinTop - room.pinBottom;
  if (cutRows.length === 0 || cutRows.some((row) => row.bottom - row.top > view)) {
    return room.scrollTop;
  }
  const tops = rows.map((row) => row.top).filter((top) => across(rows, top).length === 0);
  const after = tops.filter((top) => top > edge);
  const before = tops.filter((top) => top < edge);
  const next = after.length > 0 ? Math.min(...after) : undefined;
  const prev = before.length > 0 ? Math.max(...before) : undefined;
  const pick = room.downward ? (next ?? prev) : (prev ?? next);
  return pick === undefined ? room.scrollTop : Math.max(0, pick - room.pinTop);
}

// How far above the view's foot the last whole row ends.
function footCut(rows: readonly Row[], room: Room, scrollTop: number): number {
  const limit = scrollTop + room.height - room.pinBottom;
  if (rows.every((row) => row.bottom <= limit + SLACK)) return 0;
  const start = scrollTop + room.pinTop;
  const ends = rows
    .filter((row) => !row.head && row.bottom <= limit + SLACK && row.bottom > start + SLACK)
    .map((row) => row.bottom)
    .filter((end) => across(rows, end).length === 0);
  return ends.length === 0 ? 0 : Math.max(0, limit - Math.max(...ends));
}

export function planRows(rows: readonly Row[], room: Room): Plan {
  const scrollTop = alignTop(rows, room);
  // A position near the end stays reachable only while the view is short enough for it: without this
  // the browser would pull the scroll back and the top row would be cut again.
  const reach = scrollTop > SLACK ? scrollTop + room.height - room.contentEnd : 0;
  const cut = Math.max(footCut(rows, room, scrollTop), reach, 0);
  return { cut: Math.round(cut * 100) / 100, scrollTop };
}
