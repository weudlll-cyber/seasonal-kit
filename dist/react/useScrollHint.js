/**
 * @file   src/react/useScrollHint.ts
 * @brief  React hook: marks a scrolling box whose content continues below its bottom edge, for
 *         the kit's "More below" sign (../../css/scroll-box.css).
 *
 * Responsibility: keeps `data-sk-more` ("true" or "false") on the box it watches: true while some
 *                 of its content lies below the visible part, so the stylesheet can draw "More
 *                 below" on it; false at the end or when nothing is cut. Follows scrolling, the
 *                 box's own size, the size of its direct children (rows arriving, a panel
 *                 growing) and content put into the box or replaced deeper inside it (a result
 *                 that arrives on an open page). Answers whether more lies below, as state, for a
 *                 caller that describes it (./ScrollBox). Without a ResizeObserver (a test's DOM)
 *                 the box stays unmarked and the answer is false. The attribute goes with the box
 *                 or the hook. Since v0.53.0 it also marks the box `data-sk-scrolling` for a moment after
 *                 each scroll (./scrollingMark), so the thin scrollbar shows while it moves (K141).
 * Used with:      ResizeObserver, MutationObserver (the browser's)
 * Source:         seasonal-bingo-royale apps/web/src/useScrollHint.ts at 829864a (a ref only here,
 *                 the attribute with the kit's prefix, the answer as state).
 */
import { useEffect, useState } from 'react';
import { clearScrolling, markScrolling } from './scrollingMark.js';
// Less than a pixel of rounding is not "more".
const hasMore = (box) => box.scrollHeight - box.scrollTop - box.clientHeight > 1;
export function useScrollHint(target) {
    const [more, setMore] = useState(false);
    useEffect(() => {
        const box = target.current;
        if (box === null || typeof ResizeObserver === 'undefined')
            return undefined;
        const mark = () => {
            const now = hasMore(box);
            box.dataset['skMore'] = String(now);
            setMore(now);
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
        };
    }, [target]);
    return more;
}
