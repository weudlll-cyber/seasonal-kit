/**
 * @file   src/react/useScrollHint.ts
 * @brief  React hook: marks a scrolling box whose content continues below its bottom edge, for
 *         the kit's "More below" sign (../../css/scroll-box.css).
 *
 * Responsibility: keeps `data-sk-more` ("true" or "false") on the box it watches (../scrollMore
 *                 `watchMore`, moved there in v0.60.0): true while some of its content lies below
 *                 the visible part, so the stylesheet can draw "More below" on it; false at the end
 *                 or when nothing is cut. Answers whether more lies below, as state, for a caller
 *                 that describes it (./ScrollBox). Without a ResizeObserver (a test's DOM) the box
 *                 stays unmarked and the answer is false. The attribute goes with the box or the
 *                 hook. Since v0.53.0 it also marks the box `data-sk-scrolling` for a moment after
 *                 each scroll, so the thin scrollbar shows while it moves (K141).
 * Used with:      ResizeObserver, MutationObserver (the browser's)
 * Source:         seasonal-bingo-royale apps/web/src/useScrollHint.ts at 829864a (a ref only here,
 *                 the attribute with the kit's prefix, the answer as state).
 */
import { useLayoutEffect, useState, type RefObject } from 'react';

import { watchMore } from '../scrollMore.js';

export function useScrollHint(target: RefObject<HTMLElement | null>): boolean {
  const [more, setMore] = useState(false);
  // Before the first paint (since v0.64.0): no frame shows a cut box without its sign.
  useLayoutEffect(() => {
    const box = target.current;
    return box === null ? undefined : watchMore(box, setMore);
  }, [target]);
  return more;
}
