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
import { useCallback } from 'react';
import { watchLeastRows } from '../leastRows.js';
export function useLeastRows(rows) {
    return useCallback((part) => {
        if (part === null || rows === undefined)
            return undefined;
        return watchLeastRows(part, rows);
    }, [rows]);
}
