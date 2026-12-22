/**
 * @file   src/fitGiveWay.ts
 * @brief  A part a game marks as "gives way first": dropped before anything is scaled below 1 (v0.66.11, K207).
 *
 * Responsibility: a game marks a part of a fitted screen with `data-sk-gives-way` (a winners' board, a
 *                 side note: something the screen can do without). `giveWay(root, fitsAtOne)` runs before a
 *                 fitting's search: where the screen fits at scale 1 with every such part shown they all stay;
 *                 where it does not, the last one in document order is dropped, then the one before it, until
 *                 it fits at 1 or none is left, and the search below 1 goes on without those. A dropped part
 *                 carries `data-sk-gave-way`, which ../css/fit.css hides (`display: none`, so the reading
 *                 counts nothing for it). So the part is shown whenever the screen fits at 1 with it, and
 *                 never shrinks with the scale: it is there whole or not at all. The decision is made anew
 *                 by every fitting (`showAgain`, also what `clearFit` does), so it depends on the content and
 *                 the window only, never on the way to them (K203). A screen with no marked part costs
 *                 nothing: no reading is made.
 * Used by:        ./fitSettle, ./fitScroll (`clearFit`)
 * Source:         new in the kit (owner decision of 2026-12-22, K207; Mini Games' Mind Games winners' board).
 */
export declare const GIVES_WAY = "data-sk-gives-way";
export declare const GAVE_WAY = "data-sk-gave-way";
export declare function showAgain(root: HTMLElement): void;
export declare function giveWay(root: HTMLElement, fitsAtOne: () => boolean): boolean;
