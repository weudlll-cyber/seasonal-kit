/**
 * @file   src/react/resultFloors.ts
 * @brief  The result's least heights, and whether its reveal is to show whole, and where (v0.64.5).
 *
 * Responsibility: `floorsHeight(part)` adds up, for the result's first part in a column (a phone), the
 *                 head, the reveal's floor, the placings' floor, the gaps and the padding: the part's
 *                 least height. css/frames.css takes it as `min-height` (`--sk-first-min`, set by
 *                 ./useResultBox), because `min-height: min-content` on that grid is the head alone in
 *                 Firefox, and the rows' floors in Chromium and WebKit. `revealWhole(part, room, goesOn)`
 *                 says whether the reveal is to show whole (css/frames.css, `data-sk-reveal-whole`)
 *                 instead of scrolling in a box of its own inside a page that scrolls, with a second
 *                 "More below": where the least heights alone are over `room`, the box the part was
 *                 given, and, since v0.64.4, wherever the page goes on under the part (`goesOn`) and
 *                 the reveal is higher than the share that room gives it. It adds up figures that do
 *                 not depend on which of the two layouts the part is in (the head, the two floors, the
 *                 gaps, the reveal's content), so the answer cannot switch back and forth with its own
 *                 effect. Since v0.64.5 (K138) the answer is `'after'` where the head, the whole reveal
 *                 and the placings' floor are over `room`: the placings then stand first and the whole
 *                 reveal below them; else `''` (the usual order), and null where it is not to show whole. `--sk-reveal-floor` and `--sk-places-floor` are lengths the stylesheet
 *                 registers, so they read in px.
 * Used by:        ./useResultBox
 * Source:         new in the kit (Seasonal Cases, phone result, 2026-12-15); the height for Firefox
 *                 from the nightly browser run of 2026-12-16 (K186).
 */
export declare function floorsHeight(part: HTMLElement): number | null;
export declare function revealWhole(part: HTMLElement, room: number, goesOn: boolean): string | null;
