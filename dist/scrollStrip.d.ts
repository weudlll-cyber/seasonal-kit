/**
 * @file   src/scrollStrip.ts
 * @brief  A wheel over a scroll box's strip scrolls the box (v0.66.8).
 *
 * Responsibility: `carryStripWheel(box)` makes the wheel work over the strip, the bottom border the sign's words stand
 *                 on, and over what a whole-rows cut adds to it (./wholeRowsCut). Chromium at a display scale of
 *                 1.5 or 2 (the owner's windows: 1280 x 630 and 1279 x 663 at 1.5, the phone at 2) gives a
 *                 wheel over a scroll box's border to nobody: the event reaches the page, with the box as its
 *                 target, and the list does not move (measured in a page of nothing else: at 1 and 1.25 it
 *                 scrolls, at 1.5 and 2 it does not). A list with a cut band under its rows stood still
 *                 under a pointer over the band. The box carries that wheel itself: the one move the user's
 *                 wheel asked for, the distance the browser would have given it, at once and not a frame
 *                 later; nothing is written when the wheel ends. Only an event on the box itself, below its padding box,
 *                 is carried; one over the rows or the scrollbar is the browser's. The returned function stops it.
 * Used by:        ./scrollMore
 * Source:         new in the kit (BACKLOG 180).
 */
export declare function carryStripWheel(box: HTMLElement): () => void;
