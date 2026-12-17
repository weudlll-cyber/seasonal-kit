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
import { type RefCallback } from 'react';
export declare function useOwnPin<E extends HTMLElement = HTMLElement>(): RefCallback<E>;
