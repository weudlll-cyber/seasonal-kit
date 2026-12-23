/**
 * @file   src/react/useFitScale.ts
 * @brief  React hook: the screen's scale `--fit` on the element the returned ref is put on.
 *
 * Responsibility: fits the screen before the first paint (a layout effect) and again when its
 *                 box's size or the visual viewport changes, or web fonts have loaded, by ../fit `watchFit`,
 *                 with the kit's one set of floors. A new `signature` (the screen's content changed)
 *                 fits from 1 again. `self`: the screen fills a height of its own, so its own box
 *                 is the one to fit. `options.grow: false` keeps the scale at 1 at most; by default a
 *                 screen with room grows to the ceiling (since v0.58.0, K158). Since v0.60.0 it marks the
 *                 root `data-sk-fit` (K168, ../fit). Since v0.67.0 it takes no game and no `afterFonts`.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts `useFitScale` at 866df03, its
 *                 work moved to ../fit (reused: watchFit).
 */
import { useLayoutEffect, useRef, type RefObject } from 'react';

import { watchFit, type FitOptions } from '../fit.js';

export function useFitScale<T extends HTMLElement>(
  signature: string,
  self = false,
  options: FitOptions = {},
): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  // The one flag, not the object: a new object each render must not fit again.
  // Growing is the default (since v0.58.0); only `grow: false` turns it off.
  const grow = options.grow !== false;
  useLayoutEffect(() => {
    const root = ref.current;
    if (root === null) return undefined;
    return watchFit(root, self, { grow });
  }, [signature, self, grow]);
  return ref;
}
