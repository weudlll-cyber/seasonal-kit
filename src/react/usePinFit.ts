/**
 * @file   src/react/usePinFit.ts
 * @brief  Whether a part fits pinned in the docked screen's room in sight, as React state (../pinFit).
 *
 * Responsibility: `const { ref, pin } = usePinFit({ share })`: `ref` goes on the part that is to stay above
 *                 the screen's content, `pin` is null until it is measured and then `{ pinned, height,
 *                 room }`. A new answer is rendered before the next paint. The part is marked
 *                 `data-sk-pin="pinned"` or `"free"`.
 * Depends on:     react, react-dom, ../pinFit
 * Used by:        a game's pinned row (Seasonal Cases' prize row)
 * Source:         new in the kit (v0.66.4), after ./useDrawingBox.
 */
import { useCallback, useState, type RefCallback } from 'react';
import { flushSync } from 'react-dom';

import { watchPinFit, type PinFit, type PinFitOptions } from '../pinFit.js';

export function usePinFit<E extends HTMLElement = HTMLDivElement>(
  options: PinFitOptions = {},
): { readonly ref: RefCallback<E>; readonly pin: PinFit | null } {
  const { share } = options;
  const [pin, setPin] = useState<PinFit | null>(null);
  const ref = useCallback(
    (el: E | null) => {
      if (el === null) return undefined;
      let live = true;
      const stop = watchPinFit(el, { share }, (next) => {
        // After the commit or the fitting that brought it, and before the paint.
        queueMicrotask(() => {
          if (live) {
            flushSync(() => {
              setPin(next);
            });
          }
        });
      });
      return () => {
        live = false;
        stop();
      };
    },
    [share],
  );
  return { ref, pin };
}
