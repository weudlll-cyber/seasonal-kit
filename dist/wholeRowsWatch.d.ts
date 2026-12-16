/**
 * @file   src/wholeRowsWatch.ts
 * @brief  What calls for another whole-rows pass on a box: a scroll coming to rest, its size, content
 *         and strip.
 *
 * Responsibility: `watchRest` and `watchChanges` only listen; ./wholeRows decides and writes.
 * Depends on:     nothing
 * Used by:        ./wholeRows
 * Source:         moved out of ./wholeRows (v0.64.4).
 */
export declare function watchRest(box: HTMLElement, rest: () => void): () => void;
export interface Passes {
    left: () => number;
    soon: () => void;
    now: () => void;
    hold: () => void;
}
export declare function watchChanges(box: HTMLElement, calls: Passes): () => void;
