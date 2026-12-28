/**
 * @file   src/react/ownHeld.ts
 * @brief  "Held": the mark the kit sets on the viewer's own row while it is held at the head or the foot of its box
 *         (v0.68.0, K292, KF-18).
 *
 * Responsibility: `watchOwnHeld(box)` sets `data-sk-own-held` on every own row (`[data-sk-own]`) of the scroll box while
 *                 that row is stuck at the box's top or bottom edge (the row's `position: sticky` holds it there
 *                 because its own place lies past the edge), and takes it off when the row is at its own place.
 *                 ../../css/scroll-box.css draws the row's plate, the ground around it, as the row's own `box-shadow`
 *                 under that mark and only then: a row at its own place in the middle of a scrolling list covers
 *                 nothing. CSS cannot tell "stuck" for the row itself (a container query styles descendants only, and
 *                 a view timeline of a sticky element spans its containing block), so the kit reads it: the row's
 *                 rectangle against the box's inner edge plus the gap (`--sk-own-gap`), at every scroll, resize and
 *                 change of the box's rows. The gap itself is the full one, not the one the held number has reached,
 *                 so the mark does not lag a frame behind the box's scroll-driven animation. A table row is no plate.
 *                 One watcher per box, whoever asks (./ScrollBox, ./useScrollTabStop): it is counted and goes with the
 *                 last of them.
 * Used by:       ./ScrollBox, ./useScrollTabStop
 * Source:        new in the kit (K292).
 */
const MARK = 'data-sk-own-held';
// What a rectangle's rounding may differ by (css px) between "at the edge" and "held there".
const SLACK = 0.5;
// A css length in px, from a custom property's computed text ("3px"), else 0.
const px = (text) => {
    const value = Number.parseFloat(text);
    return Number.isFinite(value) ? value : 0;
};
// Marks or releases every own row of `box` (the rows of a box nested in it belong to that box).
export function markOwnHeld(box) {
    const frame = box.getBoundingClientRect();
    // The viewport pixels of a css px (a scaled screen), so a gap in css px reads against a rectangle.
    const scale = box.offsetHeight === 0 ? 1 : frame.height / box.offsetHeight;
    const innerTop = frame.top + box.clientTop * scale;
    const innerBottom = innerTop + box.clientHeight * scale;
    const below = box.scrollTop > SLACK;
    const above = box.scrollTop + box.clientHeight < box.scrollHeight - SLACK;
    for (const row of box.querySelectorAll('[data-sk-own]')) {
        if (row.closest('.sk-scroll-box') !== box)
            continue;
        const rect = row.getBoundingClientRect();
        const reach = (px(getComputedStyle(row).getPropertyValue('--sk-own-gap')) + SLACK) * scale;
        const held = rect.height > 0 &&
            ((below && rect.top <= innerTop + reach) || (above && rect.bottom >= innerBottom - reach));
        row.toggleAttribute(MARK, held);
    }
}
const watchers = new WeakMap();
function start(box) {
    const look = () => {
        markOwnHeld(box);
    };
    box.addEventListener('scroll', look, { passive: true });
    const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(look);
    sizes?.observe(box, { box: 'border-box' });
    const rows = new MutationObserver(look);
    rows.observe(box, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-sk-own'],
    });
    look();
    return () => {
        box.removeEventListener('scroll', look);
        sizes?.disconnect();
        rows.disconnect();
        for (const row of box.querySelectorAll(`[${MARK}]`))
            row.removeAttribute(MARK);
    };
}
// Watches one box until the returned function is called; a box watched twice is watched once.
export function watchOwnHeld(box) {
    const known = watchers.get(box);
    const watcher = known ?? { count: 0, stop: start(box) };
    watcher.count += 1;
    watchers.set(box, watcher);
    return () => {
        watcher.count -= 1;
        if (watcher.count > 0)
            return;
        watcher.stop();
        watchers.delete(box);
    };
}
