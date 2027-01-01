/**
 * @file   src/react/pageKind.ts
 * @brief  Whether the screen a part stands in is an "other page": a page that scrolls as a whole (step B, K371).
 *
 * Responsibility: `DockedScreen otherPage` provides `true` to everything inside it; `useOtherPage()` reads it. A `ScrollBox`
 *                 inside an other page is a plain box, so no list scrolls inside the page, no own row is held and no foot
 *                 shadow is drawn: the page is the one thing that scrolls. Outside such a screen it is `false`, so nothing
 *                 changes for a game screen or for a part used on its own.
 * Depends on:     react
 * Used by:        ./DockedScreen, ./ScrollBox
 * Source:         new in the kit (K371, the prototype of step B).
 */
import { createContext, useContext } from 'react';

export const OtherPage = createContext(false);

export function useOtherPage(): boolean {
  return useContext(OtherPage);
}
