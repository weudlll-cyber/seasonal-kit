/**
 * @file   src/foldRoom.ts
 * @brief  What the heading fold (and the least rows) set on elements through the CSSOM, taken back or lifted.
 *
 * Responsibility: `set(box, element, property, value)` writes an inline style and remembers what stood there,
 *                 under the box; `takeBack(box)` restores all of it before every pass; `liftRoom(box)` restores
 *                 it for the moment the fit measures and returns what sets it again (./fitMeasure,
 *                 ./leastRows).
 * Depends on:     nothing
 * Used by:        ./foldHeadings, ./fitMeasure, ./leastRows
 * Source:         ./wholeRowsRoom (v0.65.0), cut down in v0.67.0 to what is left of it once the whole-rows cut
 *                 is gone.
 */
export declare function set(box: HTMLElement, element: HTMLElement, property: string, value: string): void;
export declare function takeBack(box: HTMLElement): void;
export declare function liftRoom(box: HTMLElement): () => void;
export declare function liftAround(root: HTMLElement, box: HTMLElement): () => void;
