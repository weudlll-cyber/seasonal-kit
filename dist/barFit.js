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
 *                 where that helps nothing. It looks again after a resize of the bar or the window, new
 *                 content, and when what stands above the bar moves it: the foot is where the parts before the
 *                 bar end, so the bar's ancestors and the earlier siblings of each (a header that folds) are
 *                 watched too (K363); the returned function stops it.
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
// What the bar's place depends on: the bar, its ancestors and the siblings before each of them.
function above(bar) {
    const found = [];
    for (let node = bar; node !== null; node = node.parentElement) {
        found.push(node);
        for (let s = node.previousElementSibling; s !== null; s = s.previousElementSibling) {
            found.push(s);
        }
    }
    return found;
}
export function watchBar(bar) {
    let frame = 0;
    const later = () => {
        if (frame === 0)
            frame = requestAnimationFrame(now);
    };
    const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    const content = new MutationObserver(later);
    // Watched again at each look, so a part that came above the bar later is watched from then on (K363).
    const watchAbove = () => {
        for (const element of above(bar)) {
            sized?.observe(element);
            if (element !== bar)
                content.observe(element, { childList: true });
        }
    };
    function now() {
        frame = 0;
        give(bar);
        watchAbove();
    }
    now();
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
