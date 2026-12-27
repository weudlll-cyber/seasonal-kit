/**
 * @file   src/chatEmbed.ts
 * @brief  The website's chat embed inside a game, game side: its address and its typed
 *         postMessage link (`seasonal-chat` from the frame, `seasonal-chat-host` to it).
 *
 * Responsibility: `chatEmbedUrl` is the embed page on this site, `/embed/chat?room=&theme=`,
 *                 relative as the website's snippet has it for its own pages (the games are
 *                 framed only by the same site, `frame-ancestors 'self'`). `connectChat` links
 *                 the page to the chat's frame (./frameMessages: origin, window and `source`
 *                 checked, posts only at the chat's origin). It parses `ready`, `unread` and
 *                 `resize` with every field EMBED.md names, and ignores anything else. It sends
 *                 `visible` and `theme`. It tells the frame the current visibility on connect,
 *                 on every change and again on every `ready`, because a frame that loaded or
 *                 reloaded has not heard it yet (GAME-INTEGRATION §5). Since v0.58.0 it also sends
 *                 `view` (K160): `strip` while the chat is the docked strip or the phone's closed
 *                 bar, `open` while the full chat window or the phone's sheet is open, so the website
 *                 shows its pin bar only in `open`; sent on connect, on every change and again on every
 *                 `ready`, once a game gives it (it gives none outside a dock, and no `visible` either: a link there carries the theme
 *                 only: owner decision of 2026-12-26). Nothing the page sends
 *                 is secret: only flags and a theme name.
 * Source:         seasonal-mini-games apps/web/src/chat/useHostChatFrame.ts and ChatPanel.tsx
 *                 (`withTheme`) at 91b23bc, without React; seasonal-bingo-royale
 *                 apps/web/src/shell/ChatDock.tsx at c3b76c1 for the address (room and theme).
 * Spec:           Seasonal Entertainment docs/EMBED.md "The embed page", "The postMessage API";
 *                 docs/GAME-INTEGRATION.md §5 (at e7b995c)
 */
import { type Fields, type FrameLink } from './frameMessages.js';
import type { Theme } from './theme.js';
export type EmbedTheme = Theme | 'auto';
export type FromChat = {
    readonly type: 'ready';
    readonly room: string | null;
    readonly signedIn: boolean;
} | {
    readonly type: 'unread';
    readonly room: string | null;
    readonly count: number;
} | {
    readonly type: 'resize';
    readonly height: number;
};
export type ChatView = 'strip' | 'open';
export type ToChat = {
    readonly type: 'visible';
    readonly visible: boolean;
} | {
    readonly type: 'view';
    readonly view: ChatView;
} | {
    readonly type: 'theme';
    readonly theme: EmbedTheme;
};
export declare function chatEmbedUrl(room: string, theme: EmbedTheme, path?: string): string;
export declare function parseChat(data: Fields): FromChat | null;
export interface ChatLinkOptions {
    readonly frame: HTMLIFrameElement;
    readonly visible?: boolean;
    readonly view?: ChatView;
    readonly onMessage: (message: FromChat) => void;
    readonly origin?: string;
}
export declare function connectChat(options: ChatLinkOptions): FrameLink<ToChat>;
