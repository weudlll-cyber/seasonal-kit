/**
 * @file   src/dockRoom.ts
 * @brief  What the docked screen's two reckonings of the dock's room both read: edges, box model, the height seen
 *         (K261).
 *
 * Responsibility: `edges(style)` is a box's padding and border on both sides, `outside(style)` what a
 *                 `min-height` leaves out of that (nothing for a `border-box`), `seenHeight()` the height the
 *                 viewer sees: what an on-screen keyboard leaves (`--sk-visible-height`, published by
 *                 ./react/DockedScreen), else the window's. The screen's least height (`--sk-dock-need`,
 *                 ./react/DockedScreen) and the open sheet's (`--sk-sheet-need`, ./sheetLeast) are two
 *                 reckonings that differ in what they hold the content above the dock to, and share these.
 *                 The names of those properties and of the content's selector are here too (`VISIBLE_HEIGHT`,
 *                 `DOCK_NEED`, `DOCKED_MAIN`).
 * Used by:        ./sheetLeast, ./react/DockedScreen
 * Source:         new in the kit; it was in both of them (v0.64.2, v0.64.4).
 */
import { px } from './px.js';

// What the two reckonings share by name: the height seen and the screen's least height as properties, and the
// docked screen's content as a selector from the screen (the content's box stands in `.sk-docked-content`, the one
// positioned wrapper it shares with the overlay layer, K263).
export const VISIBLE_HEIGHT = '--sk-visible-height';
export const DOCK_NEED = '--sk-dock-need';
export const DOCKED_MAIN = ':scope > .sk-docked-content > .sk-docked-main';

// A box's padding and border, top and bottom.
export function edges(style: CSSStyleDeclaration): number {
  return [
    style.paddingTop,
    style.paddingBottom,
    style.borderTopWidth,
    style.borderBottomWidth,
  ].reduce((sum, side) => sum + px(side), 0);
}

// The padding and border that `height` and `min-height` leave out: a `border-box` page's lengths include them.
export function outside(style: CSSStyleDeclaration): number {
  return style.boxSizing === 'border-box' ? 0 : edges(style);
}

// The height that is seen: what an on-screen keyboard leaves (`--sk-visible-height`), else the window's.
export function seenHeight(): number {
  const published = px(document.documentElement.style.getPropertyValue(VISIBLE_HEIGHT));
  return published || (window.visualViewport?.height ?? window.innerHeight);
}
