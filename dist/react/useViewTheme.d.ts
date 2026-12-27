/**
 * @file   src/react/useViewTheme.ts
 * @brief  The theme of a framed website view, a call or the chat: named in its address once, then
 *         sent as a message (calls since v0.47.0, BACKLOG 74; the chat too since 2026-12-26).
 *
 * Responsibility: `useViewTheme(link, address)` returns the theme the frame's address names: the
 *                 page's theme when the frame is first made, and, when `address` (what else the
 *                 address is made of: the call id and path) changes, the last one the view was
 *                 told; for any other render the same value, so the `src` stays.
 *                 When the page's theme changes it posts `{ type: 'theme' }` to the view
 *                 (GAME-INTEGRATION §9 "To the view"; EMBED.md "To the chat") through the frame's link and leaves the
 *                 address as it is, so the frame is not loaded anew: a listener who pressed
 *                 Listen keeps the sound, the view keeps what it knows of the call, and the chat
 *                 keeps what it holds (a message being written, its place). An
 *                 address that changes for another reason (another call) names the theme the
 *                 view was last told, so it opens in the theme the page shows.
 * Depends on:     react, ../chatEmbed, ../frameMessages, ./theme
 * Source:         new in the kit, from ./CallFrame and ./SharedCall, which put the theme in the
 *                 address until v0.46.0.
 * Spec:           Seasonal Entertainment docs/GAME-INTEGRATION.md §9, the `theme` message
 */
import { type RefObject } from 'react';
import type { EmbedTheme } from '../chatEmbed.js';
import type { FrameLink } from '../frameMessages.js';
export type ThemeLink = FrameLink<{
    readonly type: 'theme';
    readonly theme: EmbedTheme;
}>;
export declare function useViewTheme(link: RefObject<ThemeLink | null>, address: string): EmbedTheme;
