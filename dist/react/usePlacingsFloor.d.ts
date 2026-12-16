/**
 * @file   src/react/usePlacingsFloor.ts
 * @brief  React hook: the least height the placings box keeps, measured from the game's own first
 *         three rows (v0.50.1, K138).
 *
 * Responsibility: put on the placings box (a ref callback), it measures where the third row of the
 *                 box's content ends (the header above the rows, the gap and the rows themselves
 *                 are in it, whatever number of lines a row has) and sets that as
 *                 `--sk-places-min` on the first part, which css/frames.css uses as the placings
 *                 row's minimum. Rows are the elements the selector names (default: `[data-sk-row]`,
 *                 `li`, `tbody tr`, `[role="row"]`), the first three that are not inside one
 *                 another and are shown; fewer than three give the height of those there are; none
 *                 removes the property, and the CSS falls back to its calculated floor, as before
 *                 the hook and without script. It measures again when the box or any of its
 *                 children changes size (a row wraps, the root font changes, a row comes), when
 *                 the content changes and when web fonts have loaded. The measure sets the property
 *                 only when the value differs, so setting it (which resizes the box) cannot loop.
 *                 Reused: the same ResizeObserver and MutationObserver pair as ./useScrollTabStop,
 *                 and its ref-callback form. A new value has the box’s marks and cut look again
 *                 (../refit, since v0.64.4).
 * Source:         new in the kit.
 */
import { type RefCallback } from 'react';
export declare function usePlacingsFloor(selector?: string): RefCallback<HTMLElement>;
