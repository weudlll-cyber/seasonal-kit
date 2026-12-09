/**
 * @file   src/dockStrip.ts
 * @brief  The docked chat strip's height as a game set it: at every desktop height since v0.58.0
 *         (`--sk-dock-strip-height`, K159), in a short window before (`--sk-dock-low-height`, v0.54.0,
 *         K142, deprecated).
 *
 * Responsibility: `dockStripHeight(windowHeight, element)` is the strip's real height on a desktop:
 *                 the token `--sk-dock-strip-height` (css/dock.css) as the page has it, in px, kept
 *                 between 100 and 190 (`clampStrip`, ./callSlot), at every window height; unset, the
 *                 deprecated `--sk-dock-low-height` in a window under 760 px high (`lowStripHeight`),
 *                 else the 190 px of a tall window. A value that is not in px counts as unset. The
 *                 stylesheet clamps the same tokens the same way, so the number a script gets is the
 *                 strip's real height; `useDockReserve` uses it. A game sets the token on `:root` or
 *                 on any parent of the docked screen (a screen of its own: Bingo's result page alone),
 *                 and passes that parent as `element`. `lowStripHeight(element)` is the older
 *                 reading of `--sk-dock-low-height` alone, 100 unset (deprecated, removed in a later
 *                 major); a game that sets the token passes it as `callSlot`'s `stripHeight`.
 * Depends on:     ./callSlot
 * Source:         new in the kit (owner decision of 2026-12-06; Seasonal Bingo Royale wants 150;
 *                 the all-heights token: Bingo wishes 5 and c, Mini Games, v0.58.0).
 */
import { CALL_SLOT, clampStrip } from './callSlot.js';

const PX = /^\s*(-?\d+(?:\.\d+)?)px\s*$/;

// A token's value in px as the element has it, or undefined: unset, or not in px.
function pxOf(element: Element, token: string): number | undefined {
  const match = PX.exec(getComputedStyle(element).getPropertyValue(token));
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

// Deprecated since v0.58.0 (use `--sk-dock-strip-height` and `dockStripHeight`).
export function lowStripHeight(element: Element = document.documentElement): number {
  const set = pxOf(element, '--sk-dock-low-height');
  return set === undefined ? CALL_SLOT.lowHeight : clampStrip(set);
}

export function dockStripHeight(
  windowHeight: number,
  element: Element = document.documentElement,
): number {
  const set = pxOf(element, '--sk-dock-strip-height');
  if (set !== undefined) return clampStrip(set);
  return windowHeight < CALL_SLOT.lowBelow ? lowStripHeight(element) : CALL_SLOT.height;
}
