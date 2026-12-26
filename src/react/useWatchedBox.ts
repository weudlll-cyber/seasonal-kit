/**
 * @file   src/react/useWatchedBox.ts
 * @brief  An element's watched measure as React state: the one hook ./useDrawingBox and ./usePinFit are.
 *
 * Responsibility: `const { ref, value } = useWatchedBox(watch, same)`: `ref` goes on the element; `watch(el,
 *                 onValue)` starts watching it and gives back the function that stops; `value` is null until the
 *                 first answer. A new answer is rendered before the next paint, after the commit or the fitting
 *                 that brought it, and not at all where `same(old, next)` says nothing changed. `watch` must keep
 *                 its identity while what it reads is the same (`useCallback`): a new one starts the watch again.
 * Depends on:     react, react-dom
 * Used by:        ./useDrawingBox, ./usePinFit
 * Source:         new in the kit (audit 2026-12-26, 08-3; the body was in both hooks).
 */
import { useCallback, useState, type RefCallback } from 'react';
import { flushSync } from 'react-dom';

export function useWatchedBox<E extends HTMLElement, V>(
  watch: (el: E, onValue: (value: V) => void) => () => void,
  same: (old: V, next: V) => boolean,
): { readonly ref: RefCallback<E>; readonly value: V | null } {
  const [value, setValue] = useState<V | null>(null);
  const ref = useCallback(
    (el: E | null) => {
      if (el === null) return undefined;
      let live = true;
      const stop = watch(el, (next) => {
        // After the commit or the fitting that brought it, and before the paint.
        queueMicrotask(() => {
          if (live) {
            flushSync(() => {
              setValue((old) => (old !== null && same(old, next) ? old : next));
            });
          }
        });
      });
      return () => {
        live = false;
        stop();
      };
    },
    [watch, same],
  );
  return { ref, value };
}
