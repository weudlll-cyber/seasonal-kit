/**
 * @file   src/react/useLeastRows.ts
 * @brief  A ref that keeps a list at least as high as its first rows: `useLeastRows` (../leastRows).
 *
 * Responsibility: `useLeastRows(rows)` returns a ref callback for the part that holds the list's scroll box, or for the box
 *                 itself; with `rows` undefined it does nothing. It is what keeps a list in a fitted game screen from being
 *                 squeezed to nothing. (`usePlacingsFloor`, the result frame's placings box, went with the result frame in step B,
 *                 K371.)
 * Depends on:     react, ../leastRows
 * Used by:        ./ScrollBox, a game's own list panel
 * Source:         new in the kit.
 */
import { useCallback, type RefCallback } from 'react';

import { watchLeastRows } from '../leastRows.js';

export function useLeastRows<E extends HTMLElement = HTMLElement>(
  rows: number | undefined,
): RefCallback<E> {
  return useCallback(
    (part: E | null) => {
      if (part === null || rows === undefined) return undefined;
      return watchLeastRows(part, rows);
    },
    [rows],
  );
}
