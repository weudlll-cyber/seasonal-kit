/**
 * @file   src/react/useViewTheme.ts
 * @brief  The theme of a call view in a frame: named in its address once, then sent as a message
 *         (since v0.47.0, BACKLOG 74).
 *
 * Responsibility: `useViewTheme(link, address)` returns the theme the frame's address names: the
 *                 page's theme when the frame is first made, and, when `address` (what else the
 *                 address is made of: the call id and path) changes, the last one the view was
 *                 told; for any other render the same value, so the `src` stays.
 *                 When the page's theme changes it posts `{ type: 'theme' }` to the view
 *                 (GAME-INTEGRATION §9 "To the view") through the frame's link and leaves the
 *                 address as it is, so the frame is not loaded anew: a listener who pressed
 *                 Listen keeps the sound, and the view keeps what it knows of the call. An
 *                 address that changes for another reason (another call) names the theme the
 *                 view was last told, so it opens in the theme the page shows.
 * Depends on:     react, ../callView, ../chatEmbed, ../frameMessages, ./theme
 * Source:         new in the kit, from ./CallFrame and ./SharedCall, which put the theme in the
 *                 address until v0.46.0.
 * Spec:           Seasonal Entertainment docs/GAME-INTEGRATION.md §9, the `theme` message
 */
import { useEffect, useMemo, useRef, type RefObject } from 'react';

import type { ToCall } from '../callView.js';
import type { EmbedTheme } from '../chatEmbed.js';
import type { FrameLink } from '../frameMessages.js';
import { useShownTheme } from './theme.js';

export function useViewTheme(
  link: RefObject<FrameLink<ToCall> | null>,
  address: string,
): EmbedTheme {
  const theme = useShownTheme();
  // The theme the view has: the address's at first, then each one sent to it.
  const told = useRef(theme);
  useEffect(() => {
    if (told.current === theme) return;
    told.current = theme;
    link.current?.post({ type: 'theme', theme });
  }, [theme, link]);
  // The address's theme is settled when the address itself changes (another call, another path)
  // and not before, so a render for any other reason (a layout change) leaves the frame's `src`
  // alone: a changed `src` loads the view anew.
  return useMemo(() => told.current, [address]);
}
