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
import {
  isCount,
  isFlag,
  isSize,
  linkFrame,
  type Fields,
  type FrameLink,
} from './frameMessages.js';
import type { Theme } from './theme.js';
import { isLocalPath } from './localPath.js';

// The embed's `theme`: a theme, or `auto` for the site's own rule (as ./theme `shownTheme`).
export type EmbedTheme = Theme | 'auto';

export type FromChat =
  | { readonly type: 'ready'; readonly room: string | null; readonly signedIn: boolean }
  | { readonly type: 'unread'; readonly room: string | null; readonly count: number }
  | { readonly type: 'resize'; readonly height: number };

// What the chat is to the player now: the docked strip (or the phone's closed bar), or open.
export type ChatView = 'strip' | 'open';

export type ToChat =
  | { readonly type: 'visible'; readonly visible: boolean }
  | { readonly type: 'view'; readonly view: ChatView }
  | { readonly type: 'theme'; readonly theme: EmbedTheme };

const EMBED_PATH = '/embed/chat';

// "/embed/chat?room=mini-games&theme=dark"; `path` is the game's configured embed path.
export function chatEmbedUrl(room: string, theme: EmbedTheme, path: string = EMBED_PATH): string {
  if (!isLocalPath(path)) throw new TypeError(`Not a path on this site: ${path}`);
  return `${path}?${new URLSearchParams({ room, theme }).toString()}`;
}

const isRoom = (value: unknown): value is string | null =>
  value === null || typeof value === 'string';

// One reader per message type, each checking only its own fields (as ./callView does).
const READERS: Readonly<Record<string, (d: Fields) => FromChat | null>> = {
  ready: ({ room, signedIn }) =>
    isRoom(room) && isFlag(signedIn) ? { type: 'ready', room, signedIn } : null,
  unread: ({ room, count }) =>
    isRoom(room) && isCount(count) ? { type: 'unread', room, count } : null,
  resize: ({ height }) => (isSize(height) ? { type: 'resize', height } : null),
};

export function parseChat(data: Fields): FromChat | null {
  const type = data.type;
  if (typeof type !== 'string' || !Object.hasOwn(READERS, type)) return null;
  return READERS[type]?.(data) ?? null;
}

// Only the fields EMBED.md names for each message.
function encodeChat(message: ToChat): Fields {
  switch (message.type) {
    case 'visible':
      return { type: 'visible', visible: message.visible };
    case 'view':
      return { type: 'view', view: message.view };
    case 'theme':
      return { type: 'theme', theme: message.theme };
  }
}

export interface ChatLinkOptions {
  readonly frame: HTMLIFrameElement;
  // Whether the chat is in sight now (the frame counts unread messages while it is not); none:
  // no `visible` message is sent, as outside a dock, where only the theme goes to the frame.
  readonly visible?: boolean;
  // What the chat is now (since v0.58.0); none: no `view` message is sent.
  readonly view?: ChatView;
  readonly onMessage: (message: FromChat) => void;
  // The chat's origin; the website's own embed is on this page's origin.
  readonly origin?: string;
}

export function connectChat(options: ChatLinkOptions): FrameLink<ToChat> {
  let { visible, view } = options;
  const link = linkFrame<FromChat, ToChat>({
    frame: options.frame,
    origin: options.origin ?? window.location.origin,
    source: 'seasonal-chat',
    hostSource: 'seasonal-chat-host',
    parse: parseChat,
    encode: encodeChat,
    onMessage(message) {
      if (message.type === 'ready') {
        if (visible !== undefined) link.post({ type: 'visible', visible });
        if (view !== undefined) link.post({ type: 'view', view });
      }
      options.onMessage(message);
    },
  });
  const post = (message: ToChat): void => {
    if (message.type === 'visible') visible = message.visible;
    if (message.type === 'view') view = message.view;
    link.post(message);
  };
  if (visible !== undefined) post({ type: 'visible', visible });
  if (view !== undefined) post({ type: 'view', view });
  return { post, close: link.close };
}
