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
import { useCallback, type RefCallback } from 'react';

import { shownEnd, watchLeastRows } from '../leastRows.js';
import { PLACING_ROWS } from '../placingRows.js';
import { whenFonts } from '../refit.js';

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

// The rows of the others a placings box always shows: the first three (K138).
const PLACINGS_SHOWN = 3;

// Where the third row of the others ends, with the room of the viewer's own row held at the edge on top (K261, owner
// decision of 2026-12-26): the same reading as a list's least rows (../leastRows), from the box's top edge in the
// content's own coordinates, whole pixels up.
function floorOf(box: HTMLElement, selector: string): number | null {
  const end = shownEnd(box, PLACINGS_SHOWN, selector);
  return end === null ? null : Math.ceil(end);
}

function watch(box: HTMLElement, selector: string): (() => void) | undefined {
  const first = box.parentElement;
  if (first === null) return undefined;
  const measure = (): void => {
    const floor = floorOf(box, selector);
    const next = floor === null ? '' : `${String(floor)}px`;
    if (first.style.getPropertyValue('--sk-places-min') === next) return;
    if (next === '') first.style.removeProperty('--sk-places-min');
    else first.style.setProperty('--sk-places-min', next);
  };
  measure();
  if (typeof ResizeObserver === 'undefined') return undefined;
  const sizes = new ResizeObserver(measure);
  const watchChildren = (): void => {
    sizes.disconnect();
    sizes.observe(box, { box: 'border-box' });
    for (const child of box.children) sizes.observe(child);
  };
  watchChildren();
  const content = new MutationObserver(() => {
    watchChildren();
    measure();
  });
  content.observe(box, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-sk-own'],
  });
  // Web fonts change the lines a row takes without any size of the box's own changing first.
  const stopFonts = whenFonts(measure);
  return () => {
    stopFonts();
    sizes.disconnect();
    content.disconnect();
    first.style.removeProperty('--sk-places-min');
  };
}

export function usePlacingsFloor(selector = PLACING_ROWS): RefCallback<HTMLElement> {
  return useCallback(
    (box: HTMLElement | null) => (box === null ? undefined : watch(box, selector)),
    [selector],
  );
}
