/**
 * @file   src/react/useLeastRows.ts
 * @brief  A ref that keeps a list's part at least as high as its first rows (../leastRows).
 *
 * Responsibility: `useLeastRows(rows)` returns a ref callback for the part that holds the list's scroll box,
 *                 or for the box itself; with `rows` undefined it does nothing.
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
