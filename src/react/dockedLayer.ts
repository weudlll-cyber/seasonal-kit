/**
 * @file   src/react/dockedLayer.ts
 * @brief  The docked screen's overlay layer: where a part lies over the play area (K262).
 *
 * Responsibility: names the one layer `DockedScreen` renders over its content box
 *                 (../../css/dock.css `.sk-docked-layer`, the same place as the content, by CSS alone) and
 *                 finds it. A part that lies over the play area (the help now, other overlays later) is
 *                 portalled into it, so it takes the content's place without measuring anything; the
 *                 chat strip and the call slot lie outside it. `null` where no docked screen is on the
 *                 page: the part then covers the window itself (`position: fixed`).
 * Depends on:     the DOM
 * Source:         new in the kit (K262); replaces `usePlayAreaBox`, which measured the content's box.
 */

export const DOCKED_LAYER = 'sk-docked-layer';

// The layer of the docked screen on the page (a page has one), or null.
export function dockedLayer(): HTMLElement | null {
  return document.querySelector<HTMLElement>(`.${DOCKED_LAYER}`);
}
