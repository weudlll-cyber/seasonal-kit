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
export interface Row {
    readonly top: number;
    readonly bottom: number;
    readonly head: boolean;
    readonly block?: boolean;
}
export interface Room {
    readonly scrollTop: number;
    readonly height: number;
    readonly pinTop: number;
    readonly pinBottom: number;
    readonly contentEnd: number;
}
export interface Plan {
    readonly cut: number;
    readonly scrollTop: number;
}
export declare function bandFits(band: number, row: number, view: number): boolean;
export declare function rowsPast<R extends Row>(rows: readonly R[], room: Room, cut: number): readonly R[];
export declare function planRows(rows: readonly Row[], room: Room, align?: boolean): Plan;
