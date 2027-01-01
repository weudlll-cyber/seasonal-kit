/**
 * @file   src/testing/reviewSheet.ts
 * @brief  The sheet of a review group: master and branch side by side for every window and theme (picture review, K379).
 *
 * Responsibility: `sheetPages(pairs)` draws one cell for each picture of a group: the master's piece on the left, the
 *                 branch's on the right, cut to the changed region with `PAD` pixels of room, and a bar at the cell's
 *                 left edge (white for the light scheme, black for the dark, cyan for an embedded picture). A piece
 *                 larger than `CELL_W` by `CELL_H` is reduced by a whole factor (the full-size side-by-side image of
 *                 the largest window and of the narrowest phone window is named in the review file for it). The
 *                 cells go left to right in the group's order (the largest window first) in rows up to `SHEET_W`
 *                 wide, and at most `PER_PAGE` cells to a page, so a page stays one picture a person can open. The
 *                 order of the cells is the order of the group's members in `review.md`.
 * Depends on:     ./png (`Raster`), ./reviewDifference (`Region`)
 * Source:         new in the kit (picture review, K379).
 */
import type { Raster } from './png.js';
import type { Region } from './reviewDifference.js';
export interface Pair {
    readonly before: Raster;
    readonly after: Raster;
    readonly region: Region;
    readonly scheme: string;
    readonly mode: string;
}
export declare function sheetPages(pairs: readonly Pair[]): Raster[];
