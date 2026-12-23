/**
 * @file   src/react/useLeastRows.ts
 * @brief  Refs that keep a list at least as high as its first rows: `useLeastRows` (../leastRows) and
 *         `usePlacingsFloor`, the result's placings box (v0.50.1, K138; it was ./usePlacingsFloor until v0.67.1).
 *
 * Responsibility: `useLeastRows(rows)` returns a ref callback for the part that holds the list's scroll box,
 *                 or for the box itself; with `rows` undefined it does nothing.
 *                 `usePlacingsFloor(selector)`, put on the placings box (a ref callback), measures where the
 *                 third row of the box's content ends (the header above the rows, the gap and the rows themselves
 *                 are in it, whatever number of lines a row has) and sets that as `--sk-places-min` on the first
 *                 part, which css/frames.css uses as the placings row's minimum. Rows are the elements the
 *                 selector names (default: `[data-sk-row]`, `li`, `tbody tr`, `[role="row"]`), the first three that
 *                 are not inside one another and are shown; fewer than three give the height of those there are;
 *                 none removes the property, and the CSS falls back to its calculated floor, as before the hook and
 *                 without script. It measures again when the box or any of its children changes size (a row wraps,
 *                 the root font changes, a row comes), when the content changes and when web fonts have loaded. The
 *                 measure sets the property only when the value differs, so setting it (which resizes the box)
 *                 cannot loop. A new value has the box’s marks and cut look again (../refit, since v0.64.4).
 * Depends on:     react, ../leastRows, ../placingRows, ../refit
 * Used by:        ./ScrollBox, ./ResultFrame, a game's own list panel
 * Source:         new in the kit.
 */
import { useCallback, type RefCallback } from 'react';

import { watchLeastRows } from '../leastRows.js';
import { PLACING_ROWS } from '../placingRows.js';
import { refitted } from '../refit.js';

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

const KEEP = '--sk-scroll-keep';

// Where the third shown row ends, from the box's top edge in the content's own coordinates.
function floorOf(box: HTMLElement, selector: string): number | null {
  const kept: Element[] = [];
  for (const row of box.querySelectorAll(selector)) {
    if (row.getClientRects().length === 0 || kept.some((k) => k.contains(row))) continue;
    kept.push(row);
    if (kept.length === 3) break;
  }
  const last = kept.at(-1);
  if (last === undefined) return null;
  const origin = box.getBoundingClientRect().top - box.scrollTop;
  return Math.ceil(last.getBoundingClientRect().bottom - origin);
}

function watch(box: HTMLElement, selector: string): (() => void) | undefined {
  const first = box.parentElement;
  if (first === null) return undefined;
  const measure = (): void => {
    const floor = floorOf(box, selector);
    const next = floor === null ? '' : `${String(floor)}px`;
    // The same rows are what the box keeps in sight: its "More below" strip shows only where the
    // box has room for it above them (../scrollMore, since v0.64.0).
    if (next === '') box.style.removeProperty(KEEP);
    else if (box.style.getPropertyValue(KEEP) !== next) {
      box.style.setProperty(KEEP, next);
      // The strip and the cut may have been decided without it (since v0.64.4): both look again,
      // a frame later, since this may run inside a size observer’s delivery.
      requestAnimationFrame(() => {
        refitted(box, box);
      });
    }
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
  content.observe(box, { childList: true, subtree: true, characterData: true });
  // Web fonts change the lines a row takes without any size of the box's own changing first.
  const fonts = (document as { fonts?: FontFaceSet }).fonts;
  void fonts?.ready.then(measure);
  return () => {
    sizes.disconnect();
    content.disconnect();
    first.style.removeProperty('--sk-places-min');
    box.style.removeProperty(KEEP);
  };
}

export function usePlacingsFloor(selector = PLACING_ROWS): RefCallback<HTMLElement> {
  return useCallback(
    (box: HTMLElement | null) => (box === null ? undefined : watch(box, selector)),
    [selector],
  );
}
