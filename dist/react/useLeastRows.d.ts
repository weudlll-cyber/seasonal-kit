/**
 * @file   src/react/useLeastRows.ts
 * @brief  Refs that keep a list at least as high as its first rows: `useLeastRows` (../leastRows) and
 *         `usePlacingsFloor`, the result's placings box (v0.50.1, K138; it was ./usePlacingsFloor until v0.67.1).
 *
 * Responsibility: `useLeastRows(rows)` returns a ref callback for the part that holds the list's scroll box,
 *                 or for the box itself; with `rows` undefined it does nothing.
 *                 `usePlacingsFloor(selector)`, put on the placings box (a ref callback), measures where the
 *                 third row of the others ends in the box's content (the header above the rows, the gap and the
 *                 rows themselves are in it, whatever number of lines a row has), and the room of the viewer's own
 *                 row (`data-sk-own`) on top where it is held at the edge and not among those three, so a list that
 *                 must show three rows shows three of the others and the own one (the reading is `shownEnd`,
 *                 ../leastRows, the one a list's least rows use), and sets that as `--sk-places-min` on the first
 *                 part, which css/frames.css uses as the placings row's minimum. Rows are the elements the
 *                 selector names (default: `[data-sk-row]`, `li`, `tbody tr`, `[role="row"]`), the first three that
 *                 are not inside one another and are shown, no head row and not the own one; fewer than three give
 *                 the height of those there are;
 *                 none removes the property, and the CSS falls back to its calculated floor, as before the hook and
 *                 without script. It measures again when the box or any of its children changes size (a row wraps,
 *                 the root font changes, a row comes), when the content changes and when web fonts have loaded. The
 *                 measure sets the property only when the value differs, so setting it (which resizes the box)
 *                 cannot loop.
 * Depends on:     react, ../leastRows, ../placingRows, ../refit (the fonts)
 * Used by:        ./ScrollBox, ./ResultFrame, a game's own list panel
 * Source:         new in the kit; the floor takes the own row apart from the three since 2026-12-26 (K261).
 */
import { type RefCallback } from 'react';
export declare function useLeastRows<E extends HTMLElement = HTMLElement>(rows: number | undefined): RefCallback<E>;
export declare function usePlacingsFloor(selector?: string): RefCallback<HTMLElement>;
