/**
 * @file   src/react/useDrawingBox.ts
 * @brief  The box a game's own drawing may fill, as React state (../drawingBox).
 *
 * Responsibility: `const { ref, box } = useDrawingBox({ least })`: `ref` goes on the element the drawing
 *                 fills, `box` is null until it is measured and then its width, height, scale, least
 *                 height and the height in sight. A new box is rendered before the next paint. A `least` function that reads
 *                 what the game shows is given a new identity when that changes (`useCallback`), and
 *                 the box is measured again.
 * Depends on:     react, ../drawingBox, ./useWatchedBox
 * Used by:        a game's own drawing
 * Source:         new in the kit.
 */
import { useCallback, type RefCallback } from 'react';

import { watchDrawingBox, type DrawingBox, type DrawingBoxOptions } from '../drawingBox.js';
import { useWatchedBox } from './useWatchedBox.js';

const same = (old: DrawingBox, next: DrawingBox): boolean =>
  old.width === next.width &&
  old.height === next.height &&
  old.fit === next.fit &&
  old.least === next.least &&
  old.inSight === next.inSight;

export function useDrawingBox<E extends HTMLElement = HTMLDivElement>(
  options: DrawingBoxOptions = {},
): { readonly ref: RefCallback<E>; readonly box: DrawingBox | null } {
  const { least } = options;
  const watch = useCallback(
    (el: E, onBox: (box: DrawingBox) => void) => watchDrawingBox(el, { least }, onBox),
    [least],
  );
  const { ref, value } = useWatchedBox(watch, same);
  return { ref, box: value };
}
