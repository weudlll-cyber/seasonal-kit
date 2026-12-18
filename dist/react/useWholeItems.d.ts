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
import { type RefCallback } from 'react';
import { type WholeItemsOptions } from '../wholeItems.js';
export declare function useWholeItems<E extends HTMLElement = HTMLElement>(options?: WholeItemsOptions): RefCallback<E>;
