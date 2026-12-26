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
import { isCount, isFlag, isSize, linkFrame, } from './frameMessages.js';
import { isLocalPath } from './localPath.js';
const EMBED_PATH = '/embed/chat';
// "/embed/chat?room=mini-games&theme=dark"; `path` is the game's configured embed path.
export function chatEmbedUrl(room, theme, path = EMBED_PATH) {
    if (!isLocalPath(path))
        throw new TypeError(`Not a path on this site: ${path}`);
    return `${path}?${new URLSearchParams({ room, theme }).toString()}`;
}
const isRoom = (value) => value === null || typeof value === 'string';
// One reader per message type, each checking only its own fields (as ./callView does).
const READERS = {
    ready: ({ room, signedIn }) => isRoom(room) && isFlag(signedIn) ? { type: 'ready', room, signedIn } : null,
    unread: ({ room, count }) => isRoom(room) && isCount(count) ? { type: 'unread', room, count } : null,
    resize: ({ height }) => (isSize(height) ? { type: 'resize', height } : null),
};
export function parseChat(data) {
    const type = data.type;
    if (typeof type !== 'string' || !Object.hasOwn(READERS, type))
        return null;
    return READERS[type]?.(data) ?? null;
}
// Only the fields EMBED.md names for each message.
function encodeChat(message) {
    switch (message.type) {
        case 'visible':
            return { type: 'visible', visible: message.visible };
        case 'view':
            return { type: 'view', view: message.view };
        case 'theme':
            return { type: 'theme', theme: message.theme };
    }
}
export function connectChat(options) {
    let { visible, view } = options;
    const link = linkFrame({
        frame: options.frame,
        origin: options.origin ?? window.location.origin,
        source: 'seasonal-chat',
        hostSource: 'seasonal-chat-host',
        parse: parseChat,
        encode: encodeChat,
        onMessage(message) {
            if (message.type === 'ready') {
                if (visible !== undefined)
                    link.post({ type: 'visible', visible });
                if (view !== undefined)
                    link.post({ type: 'view', view });
            }
            options.onMessage(message);
        },
    });
    const post = (message) => {
        if (message.type === 'visible')
            visible = message.visible;
        if (message.type === 'view')
            view = message.view;
        link.post(message);
    };
    if (visible !== undefined)
        post({ type: 'visible', visible });
    if (view !== undefined)
        post({ type: 'view', view });
    return { post, close: link.close };
}
