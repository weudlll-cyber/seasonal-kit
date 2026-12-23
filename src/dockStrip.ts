/**
 * @file   src/dockStrip.ts
 * @brief  The docked chat strip's height as a game set it: at every desktop height
 *         (`--sk-dock-strip-height`, K159; the deprecated `--sk-dock-low-height` of v0.54.0 is gone since v0.67.0).
 *
 * Responsibility: `dockStripHeight(windowHeight, element)` is the strip's real height on a desktop:
 *                 the token `--sk-dock-strip-height` (css/dock.css) as the page has it, in px, kept
 *                 between 100 and 190 (`clampStrip`, ./callSlot), at every window height; unset, 100 in a
 *                 window under 760 px high, else the 190 px of a tall window. A value that is not in px
 *                 counts as unset. The stylesheet clamps the same token the same way, so the number a script
 *                 gets is the strip's real height. A game sets the token on `:root` or on any parent of the
 *                 docked screen (a screen of its own: Bingo's result page alone), and passes that parent as
 *                 `element`; it passes the number as `callSlot`'s `stripHeight`.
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

export function dockStripHeight(
  windowHeight: number,
  element: Element = document.documentElement,
): number {
  const set = pxOf(element, '--sk-dock-strip-height');
  if (set !== undefined) return clampStrip(set);
  return windowHeight < CALL_SLOT.lowBelow ? CALL_SLOT.lowHeight : CALL_SLOT.height;
}
