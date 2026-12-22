/**
 * @file   src/wholeRowsRoom.ts
 * @brief  The room a cut would leave: the parts around give a little so that a row fits.
 *
 * Responsibility: `giveRoom(box, look)` runs before a box is cut to whole rows (./wholeRows). Where the next row
 *                 misses by less than the room a cut would free, the gaps around the list give that much (the
 *                 box's parent, the list's own; each at most half), then the block paddings of the box's
 *                 neighbours, then those of the frames around it up to the first that scrolls. Where they cannot, the room stays below the rows: a row keeps its own height
 *                 (the shown rows took the freed room, each the same share, until v0.66.11). All of it is inline style through
 *                 the CSSOM, taken back by `takeBack(box)` before every pass and lifted by `liftRoom(box)` while
 *                 the fit measures.
 * Depends on:     ./wholeRowsPlan
 * Used by:        ./wholeRows, ./wholeRowsCut, ./foldHeadings
 * Source:         new in the kit (v0.65.0, reworks v0.64.4's cut).
 */
import type { Row } from './wholeRowsPlan.js';
export interface Look {
    readonly height: number;
    readonly rows: ReadonlyArray<Row & {
        readonly element: Element;
    }>;
    readonly pinBottom: number;
}
export declare function set(box: HTMLElement, element: HTMLElement, property: string, value: string): void;
export declare function takeBack(box: HTMLElement): void;
export declare function liftRoom(box: HTMLElement): () => void;
export declare function giveRoom(box: HTMLElement, look: () => Look): void;
