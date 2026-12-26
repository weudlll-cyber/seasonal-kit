/**
 * @file   src/react/WebsiteChatFrame.tsx
 * @brief  The website's chat in a frame titled "Chat", talking to the page through the
 *         checked `seasonal-chat` link.
 *
 * Responsibility: the frame loads the website's embed page for the game's room, with the
 *                 theme the page shows; a later change of theme is sent to the chat as a message
 *                 (./useViewTheme, as for the call view) and does not load it anew, so the chat keeps
 *                 what it holds (owner decision of 2026-12-26, audit 07-6).
 *                 Its request carries this site's origin as its referrer (`strict-origin`),
 *                 which the embed needs in Firefox to know its parent (GAME-INTEGRATION §5,
 *                 required). Inside a dock (./dockSight) it tells the frame whether it is in
 *                 sight and which view it is (`strip` or `open`, since v0.58.0, K160), again on each
 *                 `ready` (../chatEmbed), and hands the frame's `unread`
 *                 count to the dock's arrivals. Outside a dock it tells the frame its theme and nothing else.
 *                 The frame is always sandboxed with Mini Games' attributes (DECISIONS K17: every
 *                 game sandboxes it): scripts, the site's own cookie, forms and the login popup.
 *                 `OriginChatFrame` (since v0.11.0, Cases 23) frames the website's dev server on
 *                 this PC in local development, with the same checked link on its origin; any
 *                 origin not on a loopback host renders nothing.
 * Source:         seasonal-mini-games apps/web/src/chat/ChatPanel.tsx (`HostChat`) and
 *                 useHostChatFrame.ts at 866df03; seasonal-bingo-royale
 *                 apps/web/src/shell/ChatDock.tsx (its frame) at a43209a. Built on ../chatEmbed
 *                 (reused: chatEmbedUrl, connectChat) and ./useViewTheme; the origin
 *                 frame from seasonal-cases packages/ui/src/pending/OriginChatFrame.tsx at
 *                 cc75504.
 * Spec:           Seasonal Entertainment docs/EMBED.md; docs/GAME-INTEGRATION.md §5
 */
import { useEffect, useRef, type ReactElement } from 'react';

import { chatEmbedUrl, connectChat, type ToChat } from '../chatEmbed.js';
import type { FrameLink } from '../frameMessages.js';
import { useDockSight } from './dockSight.js';
import { useViewTheme } from './useViewTheme.js';

// Mini Games' sandbox: scripts, the site's own cookie, forms and the login popup.
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups';

export interface WebsiteChatFrameProps {
  // The game's room on the website, e.g. `mini-games` or `bingo`.
  readonly room: string;
  // The game's configured embed path; the website's `/embed/chat` by default.
  readonly path?: string;
  readonly className?: string;
}

// The frame both kinds share: the embed page of `room` (on `origin`, this page's when left out), the
// checked link. The theme is named in the address once; a later change goes to the chat as a message
// (./useViewTheme), so the frame is not loaded anew and keeps what it holds.
function ChatFrame(p: {
  readonly room: string;
  readonly path?: string;
  readonly origin?: string;
  readonly className: string | undefined;
}): ReactElement {
  const sight = useDockSight();
  const frame = useRef<HTMLIFrameElement>(null);
  const link = useRef<FrameLink<ToChat> | null>(null);
  const visible = sight?.visible;
  const view = sight?.view;
  const arrivals = sight?.arrivals;
  const { room, path, origin } = p;
  const theme = useViewTheme(link, `${room} ${path ?? ''} ${origin ?? ''}`);
  const embed = chatEmbedUrl(room, theme, path);
  const src = origin === undefined ? embed : new URL(embed, origin).href;
  useEffect(() => {
    const element = frame.current;
    if (element === null) return undefined;
    // Outside a dock the link has no visibility or view to tell: it carries the theme only.
    const open = connectChat({
      frame: element,
      ...(visible === undefined ? {} : { visible }),
      ...(view === undefined ? {} : { view }),
      onMessage: (message) => {
        if (message.type === 'unread') arrivals?.frameUnread(message.count);
      },
      ...(origin === undefined ? {} : { origin }),
    });
    link.current = open;
    return () => {
      open.close();
      link.current = null;
    };
  }, [src, origin, visible, view, arrivals]);
  return (
    <iframe
      ref={frame}
      className={p.className ?? 'sk-chat-frame'}
      title="Chat"
      src={src}
      sandbox={SANDBOX}
      referrerPolicy="strict-origin"
      data-testid="chat-frame"
    />
  );
}

export function WebsiteChatFrame(p: WebsiteChatFrameProps): ReactElement {
  return (
    <ChatFrame
      room={p.room}
      {...(p.path === undefined ? {} : { path: p.path })}
      className={p.className}
    />
  );
}

// The loopback hosts a website's dev server runs on; no other host is ever framed this way.
const LOOPBACK = ['localhost', '127.0.0.1', '[::1]'];

// `origin` as an origin on this PC (http or https, a loopback host, nothing after it), or null.
function localOrigin(origin: string): string | null {
  try {
    const url = new URL(origin);
    const plain = url.origin === origin.replace(/\/$/, '');
    const web = url.protocol === 'http:' || url.protocol === 'https:';
    return plain && web && LOOPBACK.includes(url.hostname) ? url.origin : null;
  } catch {
    return null;
  }
}

export interface OriginChatFrameProps {
  // The website's dev server on this PC, e.g. "http://localhost:5380".
  readonly origin: string;
  readonly room: string;
  readonly className?: string;
}

// The website's chat from another origin, for local development only: a game without the
// website around it frames the website's dev server's embed page. Any origin that is not on
// this PC renders nothing, so no production origin can be framed this way.
export function OriginChatFrame(p: OriginChatFrameProps): ReactElement | null {
  const origin = localOrigin(p.origin);
  if (origin === null) return null;
  return <ChatFrame room={p.room} origin={origin} className={p.className} />;
}
