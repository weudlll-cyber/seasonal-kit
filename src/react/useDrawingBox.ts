/**
 * @file   src/react/useDrawingBox.ts
 * @brief  The box a game's own drawing may fill, as React state (../drawingBox).
 *
 * Responsibility: `const { ref, box } = useDrawingBox({ least })`: `ref` goes on the element the drawing
 *                 fills, `box` is null until it is measured and then its width, height, scale, least
 *                 height and the height in sight. A new box is rendered before the next paint. A `least` function that reads
 *                 what the game shows is given a new identity when that changes (`useCallback`), and
 *                 the box is measured again.
 * Depends on:     react, react-dom, ../drawingBox
 * Used by:        a game's own drawing
 * Source:         new in the kit.
 */
import { useCallback, useState, type RefCallback } from 'react';
import { flushSync } from 'react-dom';

import { watchDrawingBox, type DrawingBox, type DrawingBoxOptions } from '../drawingBox.js';

const same = (a: DrawingBox | null, b: DrawingBox): boolean =>
  a !== null &&
  a.width === b.width &&
  a.height === b.height &&
  a.fit === b.fit &&
  a.least === b.least &&
  a.inSight === b.inSight;

export function useDrawingBox<E extends HTMLElement = HTMLDivElement>(
  options: DrawingBoxOptions = {},
): { readonly ref: RefCallback<E>; readonly box: DrawingBox | null } {
  const { least } = options;
  const [box, setBox] = useState<DrawingBox | null>(null);
  const ref = useCallback(
    (el: E | null) => {
      if (el === null) return undefined;
      let live = true;
      const stop = watchDrawingBox(el, { least }, (next) => {
        // After the commit or the fitting that brought it, and before the paint.
        queueMicrotask(() => {
          if (live)
            flushSync(() => {
              setBox((old) => (same(old, next) ? old : next));
            });
        });
      });
      return () => {
        live = false;
        stop();
      };
    },
    [least],
  );
  return { ref, box };
}
