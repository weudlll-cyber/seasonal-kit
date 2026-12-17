/**
 * @file   src/ownPin.ts
 * @brief  The viewer's own row, pinned at a scrolling box's edge while it is out of sight (BACKLOG 157,
 *         owner decision of 2026-12-17).
 *
 * Responsibility: `watchOwnPin(box)`: the viewer's row in the box carries `data-sk-own`, and the game renders a
 *                 copy of it as a child of the box, `data-sk-own-pin="top"` (the first) or `"bottom"` (the
 *                 last): only that box answers for it. This writes `data-sk-own-seen` on the box: "false" while the row would not show
 *                 whole if there were no copy, "true" while it would; ../css/scroll-box.css shows the copy,
 *                 stuck to that edge, only while "false", so the row is never there twice. The answer is read
 *                 without the copy's own height, so showing it moves nothing that decides it. It writes one
 *                 attribute, never a size. It looks again after a scroll, a resize and new rows; the returned
 *                 function stops it and takes the attribute off.
 * Depends on:     ./wholeRowsCut
 * Used by:        ./react/useOwnPin, ./react/ScrollBox
 * Source:         Bingo apps/web/src/components/useOwnRowPinned.ts and Mini Games
 *                 packages/ui/src/useOwnPin.ts (2026-12-17), one kit part for both.
 */
import { cutOf } from './wholeRowsCut.js';
const SEEN = 'data-sk-own-seen';
// The rounding of a layout.
const SLACK = 1;
// Whether the row shows whole without the copy; null where the box holds no row or no copy.
function seenIn(box) {
    const pin = box.querySelector(':scope > [data-sk-own-pin]');
    const own = [...box.querySelectorAll('[data-sk-own]')].find((row) => pin?.contains(row) === false);
    if (pin === null || own === undefined)
        return null;
    const copy = pin.getBoundingClientRect().height;
    const above = pin.dataset['skOwnPin'] === 'bottom' ? 0 : copy;
    const inner = box.getBoundingClientRect().top + box.clientTop;
    const row = own.getBoundingClientRect();
    // Where the row lies in the content without the copy, and the view without the strip's cut.
    const top = row.top - inner + box.scrollTop - above;
    const view = box.clientHeight + cutOf(box);
    const scrolled = Math.min(box.scrollTop, Math.max(0, box.scrollHeight - copy - view));
    const y = top - scrolled;
    return y >= -SLACK && y + row.height <= view + SLACK;
}
export function watchOwnPin(box) {
    let frame = 0;
    const update = () => {
        frame = 0;
        const seen = seenIn(box);
        if (seen === null)
            box.removeAttribute(SEEN);
        else if (box.getAttribute(SEEN) !== String(seen))
            box.setAttribute(SEEN, String(seen));
    };
    // One pass per frame, whatever called for it.
    const soon = () => {
        if (frame === 0)
            frame = requestAnimationFrame(update);
    };
    update();
    box.addEventListener('scroll', soon, { passive: true });
    const rows = new MutationObserver(soon);
    rows.observe(box, { childList: true, subtree: true, characterData: true });
    const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
    size?.observe(box);
    return () => {
        cancelAnimationFrame(frame);
        box.removeEventListener('scroll', soon);
        rows.disconnect();
        size?.disconnect();
        box.removeAttribute(SEEN);
    };
}
