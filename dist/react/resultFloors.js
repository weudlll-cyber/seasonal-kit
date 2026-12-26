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
import { px } from '../px.js';
// What the part is made of, apart from the reveal's own content; null where it has no head and
// reveal to add up.
function figures(part) {
    const head = part.querySelector(':scope > .sk-result-head');
    const reveal = part.querySelector(':scope > .sk-result-reveal');
    if (head === null || reveal === null)
        return null;
    const style = getComputedStyle(part);
    const frame = px(style.paddingTop) +
        px(style.paddingBottom) +
        px(style.borderTopWidth) +
        px(style.borderBottomWidth);
    return {
        reveal,
        revealFloor: px(style.getPropertyValue('--sk-reveal-floor')),
        placesFloor: px(style.getPropertyValue('--sk-places-floor')),
        // All but the reveal and the placings.
        rest: head.getBoundingClientRect().height + 2 * px(style.rowGap) + frame,
    };
}
// The reveal's share of the free height beside the placings: css/frames.css gives them 3fr and 2fr
// (resultFloors.test.ts reads the two numbers there and keeps this equal to them).
export const REVEAL_SHARE = 3 / 5;
// The least height of the part, or null where it has no head and reveal to add up.
export function floorsHeight(part) {
    const f = figures(part);
    return f === null ? null : f.rest + f.revealFloor + f.placesFloor;
}
// `room` is the height the part is held to; `goesOn` whether anything stands under the part, so the
// page scrolls whatever height the part has.
export function revealWhole(part, room, goesOn) {
    const f = figures(part);
    if (f === null)
        return null;
    // Whole in its usual place, the reveal would take the placings out of the first view (K138).
    const high = Math.max(f.revealFloor, f.reveal.scrollHeight);
    const place = f.rest + high + f.placesFloor > room + 1 ? 'after' : '';
    if (f.rest + f.revealFloor + f.placesFloor > room + 1)
        return place;
    // The reveal's share of the room, neither under its floor. Its content is higher than the box only
    // where it scrolls in it or shows whole.
    const free = room - f.rest;
    const share = Math.max(f.revealFloor, Math.min(free * REVEAL_SHARE, free - f.placesFloor));
    return goesOn && f.reveal.scrollHeight > share + 1 ? place : null;
}
