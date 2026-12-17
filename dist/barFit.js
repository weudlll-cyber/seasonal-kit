/**
 * @file   src/barFit.ts
 * @brief  What the game bar tells the page: its foot, and one row where its buttons' words are too many
 *         (v0.65.0, BACKLOG 151 and 152).
 *
 * Responsibility: `watchBar(bar)` keeps `--sk-bar-bottom` on `<html>`: how far down the page the bar
 *                 reaches, in px, so a game's sheet under it takes the height that is left
 *                 (`calc(var(--sk-visible-height, 100dvh) - var(--sk-bar-bottom, 0px))`). Where the bar's
 *                 parts stand on more than one row it marks the bar `data-sk-compact` (../css/bar.css:
 *                 the buttons show their icons alone, their words still read out) and takes the mark off
 *                 where that helps nothing. It looks again after a resize of the bar or the window and new
 *                 content; the returned function stops it.
 * Depends on:     nothing
 * Used by:        ./react/GameBar
 * Source:         new in the kit.
 */
const BOTTOM = '--sk-bar-bottom';
const COMPACT = 'data-sk-compact';
// The bar's parts, a button row's buttons each on its own.
const partsOf = (bar) => [...bar.children].flatMap((child) => child.classList.contains('sk-bar-actions') ? [...child.children] : [child]);
// Whether a part stands under another: below its middle.
function wraps(bar) {
    const boxes = partsOf(bar)
        .map((part) => part.getBoundingClientRect())
        .filter((box) => box.height > 0);
    const middle = Math.min(...boxes.map((box) => box.top + box.height / 2));
    return boxes.some((box) => box.top > middle);
}
function give(bar) {
    bar.removeAttribute(COMPACT);
    if (wraps(bar)) {
        bar.setAttribute(COMPACT, '');
        if (wraps(bar))
            bar.removeAttribute(COMPACT);
    }
    const bottom = Math.max(0, Math.ceil(bar.getBoundingClientRect().bottom + window.scrollY));
    document.documentElement.style.setProperty(BOTTOM, `${String(bottom)}px`);
}
export function watchBar(bar) {
    let frame = 0;
    const now = () => {
        frame = 0;
        give(bar);
    };
    const later = () => {
        if (frame === 0)
            frame = requestAnimationFrame(now);
    };
    now();
    const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    sized?.observe(bar);
    const content = new MutationObserver(later);
    content.observe(bar, { childList: true, subtree: true, characterData: true });
    window.addEventListener('resize', later);
    return () => {
        cancelAnimationFrame(frame);
        sized?.disconnect();
        content.disconnect();
        window.removeEventListener('resize', later);
        bar.removeAttribute(COMPACT);
        document.documentElement.style.removeProperty(BOTTOM);
    };
}
