/**
 * @file   src/react/useWholeItems.ts
 * @brief  A ref for a box that shows whole items and counts the rest (../wholeItems).
 *
 * Responsibility: `useWholeItems({ lines, fromEnd })` returns a ref callback for the box; its count line is the
 *                 element marked `data-sk-more-line="+{n} more"`, a child or directly inside one, rendered empty.
 * Depends on:     react, ../wholeItems
 * Used by:        a game's own list
 * Source:         new in the kit.
 */
import { useCallback } from 'react';
import { watchWholeItems } from '../wholeItems.js';
export function useWholeItems(options = {}) {
    const { lines, fromEnd } = options;
    return useCallback((box) => (box === null ? undefined : watchWholeItems(box, { lines, fromEnd })), [lines, fromEnd]);
}
