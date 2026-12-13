/**
 * @file   src/react/useWholeRows.ts
 * @brief  React hook: a scrolling list box shows whole rows only (v0.62.0, K173).
 *
 * Responsibility: runs ../wholeRows `watchWholeRows` on the box of a ref while `on`; the box also needs the
 *                 "More below" marks (./useScrollHint, or ./ScrollBox, whose `wholeRows` prop calls this).
 * Depends on:     react, ../wholeRows
 * Used by:        ./ScrollBox, the games' own scroll boxes
 * Source:         seasonal-bingo-royale apps/web/src/components/useWholeRows.ts at b1e3c7e (branch
 *                 fix/kit-0.57.1), the hook's part.
 */
import { type RefObject } from 'react';
export declare function useWholeRows(box: RefObject<HTMLElement | null>, on?: boolean): void;
