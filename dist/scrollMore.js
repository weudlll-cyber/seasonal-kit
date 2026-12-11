/**
 * @file   src/scrollMore.ts
 * @brief  Marks a scrolling box whose content continues below its bottom edge, without React
 *         (the one watcher behind the kit's "More below" sign, v0.60.0).
 *
 * Responsibility: `watchMore(box, onChange)` keeps `data-sk-more` ("true" or "false") on the box: true while
 *                 some of its content lies below the visible part, so ../css/scroll-box.css can draw
 *                 "More below" on it. It keeps `data-sk-scrolls` too (since v0.60.3; since v0.60.4, K170):
 *                 whether the content is taller than the box's whole inner height with the sign's strip
 *                 released. The strip is the box's bottom border while it scrolls, outside the scrolled area,
 *                 so the answer does not depend on it: showing or hiding the strip moves nothing but the
 *                 border against the inside, the box's outer height stays (it is `border-box`), and the
 *                 answer stays the same, so a resized window ends as a fresh load does and a box that
 *                 follows its content settles. A change the size observer sees is written a frame later,
 *                 outside its delivery: a size changed inside it is the browser's "ResizeObserver loop"
 *                 notice. Follows scrolling, the box's own size, the size of its direct children (rows
 *                 arriving, a panel growing) and content put into the box or replaced deeper inside it. It
 *                 also marks the box `data-sk-scrolling` for a moment after each scroll
 *                 (./react/scrollingMark), so the thin scrollbar shows while it moves (K141). `onChange`
 *                 hears each answer (the hook's state). Without a ResizeObserver (a test's DOM) nothing is
 *                 watched. The returned function stops it and takes the marks off. Used by
 *                 ./react/useScrollHint (a `ScrollBox`) and ./fitScroll (a fitted screen that scrolls as a
 *                 whole, K168).
 * Source:         seasonal-bingo-royale apps/web/src/useScrollHint.ts at 829864a, moved out of
 *                 ./react/useScrollHint.
 */
import { clearScrolling, markScrolling } from './react/scrollingMark.js';
// Less than a pixel of rounding is not "more".
const hasMore = (box) => box.scrollHeight - box.scrollTop - box.clientHeight > 1;
// The strip's height: the bottom border a scrolling box has (`--sk-scroll-fade-height`, a length
// ../css/scroll-box.css registers, so it is read in px), 0 where there is none.
const stripOf = (box) => Number.parseFloat(getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height')) || 0;
export function watchMore(box, onChange) {
    if (typeof ResizeObserver === 'undefined')
        return () => undefined;
    let later = false;
    let stopped = false;
    // `seen`: called by the size observer, whose delivery must not change the box's size.
    const mark = (seen) => {
        const was = box.dataset['skScrolls'] === 'true';
        const scrolls = box.scrollHeight - (box.clientHeight + (was ? stripOf(box) : 0)) > 1;
        if (!seen) {
            box.dataset['skScrolls'] = String(scrolls);
        }
        else if (scrolls !== was && !later) {
            later = true;
            requestAnimationFrame(() => {
                later = false;
                if (!stopped)
                    mark(false);
            });
        }
        const now = hasMore(box);
        box.dataset['skMore'] = String(now);
        onChange?.(now);
    };
    const watch = new ResizeObserver(() => {
        mark(true);
    });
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
        mark(false);
    });
    arrivals.observe(box, { childList: true, subtree: true });
    const onScroll = () => {
        mark(false);
    };
    box.addEventListener('scroll', onScroll, { passive: true });
    // The box is being scrolled for a moment: its scrollbar shows (since v0.53.0, K141).
    const scrolled = () => {
        markScrolling(box);
    };
    box.addEventListener('scroll', scrolled, { passive: true });
    mark(false);
    return () => {
        stopped = true;
        arrivals.disconnect();
        watch.disconnect();
        box.removeEventListener('scroll', onScroll);
        box.removeEventListener('scroll', scrolled);
        clearScrolling(box);
        delete box.dataset['skMore'];
        delete box.dataset['skScrolls'];
    };
}
