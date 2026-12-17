/**
 * @file   src/react/useOwnPin.ts
 * @brief  A ref for a box that pins the viewer's own row (../ownPin).
 *
 * Responsibility: `useOwnPin()` returns a ref callback for the scroll box: a game's own box; a `ScrollBox` does
 *                 it by itself.
 * Depends on:     react, ../ownPin
 * Used by:        ./ScrollBox, a game's own list box
 * Source:         new in the kit.
 */
import { useCallback, type RefCallback } from 'react';

import { watchOwnPin } from '../ownPin.js';

export function useOwnPin<E extends HTMLElement = HTMLElement>(): RefCallback<E> {
  return useCallback((box: E | null) => (box === null ? undefined : watchOwnPin(box)), []);
}
