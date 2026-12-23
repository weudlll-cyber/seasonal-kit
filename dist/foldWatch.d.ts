/**
 * @file   src/foldWatch.ts
 * @brief  What calls for another heading-fold pass on a box: its size, content and strip, and what tells the
 *         box a user is scrolling it.
 *
 * Responsibility: `watchUser` and `watchChanges` only listen; ./foldHeadings decides and writes. A scroll
 *                 calls for no pass (v0.66.8, owner decision of 2026-12-21): a list the user scrolls stays
 *                 where the user leaves it, so the box hears the user (a wheel, a touch that moves, a key
 *                 that scrolls, the scrollbar taken hold of) and from then on only its own size and its
 *                 strip lay it out anew; what its rows or their sizes do (a pinned copy coming and going
 *                 with the scroll) is no reason to cut it again.
 * Depends on:     nothing
 * Used by:        ./foldHeadings
 * Source:         moved out of ./wholeRows (v0.64.4; that module is gone since v0.67.0, the fold is all that is left); `watchRest` (a pass when a scroll came to rest) is gone
 *                 since v0.66.8.
 */
export declare function watchUser(box: HTMLElement, used: () => void): () => void;
export interface Passes {
    left: () => number;
    frozen: () => boolean;
    thaw: () => void;
    soon: () => void;
    now: () => void;
    hold: () => void;
}
export declare function watchChanges(box: HTMLElement, calls: Passes): () => void;
