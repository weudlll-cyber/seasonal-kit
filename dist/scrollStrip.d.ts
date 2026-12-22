/**
 * @file   src/scrollStrip.ts
 * @brief  A wheel or a swipe on a scroll box's strip scrolls the box (v0.66.8, the swipe v0.66.9).
 *
 * Responsibility: `carryStrip(box)` does both below, in Chromium only (v0.66.9): Firefox and WebKit scroll the strip
 *                 themselves and report a wheel's pixels undivided (the nightly: 150 px for a step of 100 at 1.5 where
 *                 the carry was on). `carryStripTouch(box)` does the same for a vertical swipe that starts on the strip: the box follows
 *                 the finger exactly from the browser's touch slop on (as the rows do), stops where the finger
 *                 leaves it, and nothing is written after the touch ends (K204); a sideways swipe is the browser's. The touch's target may be a
 *                 descendant: the browser gives a touch near the strip to a control close by.
 *                 `carryStripWheel(box)` makes the wheel work over the strip, the bottom border the sign's words stand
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
export declare function carryStrip(box: HTMLElement): () => void;
