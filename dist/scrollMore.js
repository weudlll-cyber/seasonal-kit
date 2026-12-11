/**
 * @file   src/scrollMore.ts
 * @brief  Marks a scrolling box whose content continues below its bottom edge, without React
 *         (the one watcher behind the kit's "More below" sign, v0.60.0).
 *
 * Responsibility: `watchMore(box, onChange)` keeps `data-sk-more` ("true" or "false") on the box (and, since
 *                 v0.60.3, `data-sk-scrolls`: whether its content, the strip's own line not counted, is
 *                 taller than the box, which keeps that line free; since v0.60.4 the one growth the
 *                 line itself causes in a box that follows its content is held (in the two frames
 *                 after the line came on, and at the height it gave), and no other height,
 *                 so a resized window never keeps a line the content does not need):
 *                 true while some of its content lies below the visible part, so
 *                 ../css/scroll-box.css can draw "More below" on it. Follows scrolling, the box's
 *                 own size, the size of its direct children (rows arriving, a panel growing) and
 *                 content put into the box or replaced deeper inside it. It also marks the box
 *                 `data-sk-scrolling` for a moment after each scroll (./react/scrollingMark), so
 *                 the thin scrollbar shows while it moves (K141). `onChange` hears each answer
 *                 (the hook's state). Without a ResizeObserver (a test's DOM) nothing is watched.
 *                 The returned function stops it and takes the marks off. Used by
 *                 ./react/useScrollHint (a `ScrollBox`) and ./fitScroll (a fitted screen that
 *                 scrolls as a whole, K168).
 * Source:         seasonal-bingo-royale apps/web/src/useScrollHint.ts at 829864a, moved out of
 *                 ./react/useScrollHint.
 */
import { clearScrolling, markScrolling } from './react/scrollingMark.js';
// Less than a pixel of rounding is not "more".
const hasMore = (box) => box.scrollHeight - box.scrollTop - box.clientHeight > 1;
// The height of the strip's line, 0 where the box has none.
const lineOf = (box) => Number.parseFloat(getComputedStyle(box, '::after').height) || 0;
// Whether the box scrolls, its strip's own line not counted (../css/scroll-box.css): the line ends the content
// while the box scrolls, so it is no content, and it stays when the strip goes, so the box never jumps.
// A box whose height follows its content (a card in a column that gives it what is left) grows by the line
// itself, reads as no longer scrolling, loses the line, shrinks and scrolls again: a new size on every
// frame (Cases, "ResizeObserver loop"). The hold covers that growth only, the one the line causes:
// `without` is the box's height when the line came on, `fresh` is true until the layout that answers
// it has run (two frames), and `held` is the height the hold accepted. A height the window or the layout
// gives the box later, with the line long on, is not the line's doing and is judged by the content
// alone: the line stays only while the content really overflows.
function lineHold(box) {
    let without = 0;
    let held = 0;
    let fresh = false;
    return () => {
        const was = box.dataset['skScrolls'] === 'true';
        const line = was ? lineOf(box) : 0;
        const height = box.clientHeight;
        const grown = height - without;
        const over = box.scrollHeight - line - height > 1;
        const own = held > 0 ? height === held : fresh && grown > 0 && grown <= line + 1;
        const holds = !over && was && line > 0 && own;
        held = holds ? height : 0;
        if (over && !was) {
            without = height;
            fresh = true;
            requestAnimationFrame(() => requestAnimationFrame(() => (fresh = false)));
        }
        return over || holds;
    };
}
export function watchMore(box, onChange) {
    if (typeof ResizeObserver === 'undefined')
        return () => undefined;
    const scrolls = lineHold(box);
    const mark = () => {
        box.dataset['skScrolls'] = String(scrolls());
        const now = hasMore(box);
        box.dataset['skMore'] = String(now);
        onChange?.(now);
    };
    const watch = new ResizeObserver(mark);
    const observeChildren = () => {
        // The box's content changes size inside a box that keeps its own.
        for (const child of box.children)
            watch.observe(child);
    };
    watch.observe(box);
    observeChildren();
    // Content that arrives without the box or a watched child changing its size.
    const arrivals = new MutationObserver(() => {
        observeChildren();
        mark();
    });
    arrivals.observe(box, { childList: true, subtree: true });
    box.addEventListener('scroll', mark, { passive: true });
    // The box is being scrolled for a moment: its scrollbar shows (since v0.53.0, K141).
    const scrolled = () => {
        markScrolling(box);
    };
    box.addEventListener('scroll', scrolled, { passive: true });
    mark();
    return () => {
        arrivals.disconnect();
        watch.disconnect();
        box.removeEventListener('scroll', mark);
        box.removeEventListener('scroll', scrolled);
        clearScrolling(box);
        delete box.dataset['skMore'];
        delete box.dataset['skScrolls'];
    };
}
