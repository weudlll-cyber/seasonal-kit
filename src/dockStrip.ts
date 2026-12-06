/**
 * @file   src/dockStrip.ts
 * @brief  The docked chat strip's height in a short desktop window, as a game set it (v0.54.0, K142).
 *
 * Responsibility: `lowStripHeight(element)` reads the token `--sk-dock-low-height` (css/dock.css) as
 *                 the page has it, in px, and answers it kept between 100 and 190 (`clampStrip`,
 *                 ./callSlot); unset, or a value that is not in px, is 100, today's strip. The
 *                 stylesheet clamps the same token, so the number a script gets is the strip's real
 *                 height. A game that sets the token passes this number as `callSlot`'s
 *                 `stripHeight`; `useDockReserve` uses it itself.
 * Depends on:     ./callSlot
 * Source:         new in the kit (owner decision of 2026-12-06; Seasonal Bingo Royale wants 150).
 */
import { CALL_SLOT, clampStrip } from './callSlot.js';

const PX = /^\s*(-?\d+(?:\.\d+)?)px\s*$/;

export function lowStripHeight(element: Element = document.documentElement): number {
  const set = getComputedStyle(element).getPropertyValue('--sk-dock-low-height');
  const match = PX.exec(set);
  return match?.[1] === undefined ? CALL_SLOT.lowHeight : clampStrip(Number(match[1]));
}
