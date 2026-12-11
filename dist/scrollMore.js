/**
 * @file   src/scrollMore.ts
 * @brief  Marks a scrolling box whose content continues below its bottom edge, without React
 *         (the one watcher behind the kit's "More below" sign, v0.60.0).
 *
 * Responsibility: `watchMore(box, onChange)` keeps `data-sk-more` ("true" or "false") on the box (and, since
 *                 v0.60.3, `data-sk-scrolls`: whether its content, the strip's own line not counted, is
 *                 taller than the box, which keeps that line free):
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
export function watchMore(box, onChange) {
    if (typeof ResizeObserver === 'undefined')
        return () => undefined;
    // The box's height when its line came on. A box whose height follows its content (a card in a
    // column that gives it what is left) grows by the line itself, reads as no longer scrolling, loses
    // the line, shrinks and scrolls again: a new size on every frame (Cases, "ResizeObserver loop").
    // A box that has grown by no more than the line since it came on still scrolls.
    let without = 0;
    const mark = () => {
        // The strip's own line (../css/scroll-box.css) ends the content while the box scrolls: it is no content,
        // and it stays when the strip goes, so the box never jumps.
        const was = box.dataset['skScrolls'] === 'true';
        const line = was ? lineOf(box) : 0;
        const grown = box.clientHeight - without;
        const over = box.scrollHeight - line - box.clientHeight > 1;
        const scrolls = over || (was && line > 0 && grown > 0 && grown <= line + 1);
        if (scrolls && !was)
            without = box.clientHeight;
        box.dataset['skScrolls'] = String(scrolls);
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
