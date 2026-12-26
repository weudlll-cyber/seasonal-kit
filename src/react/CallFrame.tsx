/**
 * @file   src/react/CallFrame.tsx
 * @brief  The website's call view in a frame titled "Call", talking to the page through the
 *         checked `seasonal-call` link (since v0.13.0, BACKLOG 8).
 *
 * Responsibility: frames `/embed/call/<id>?theme=` (../callView `callEmbedUrl`) with the theme
 *                 the page shows; a later change of theme is sent to the view as a message
 *                 (./useViewTheme, since v0.47.0) and does not load it anew, and
 *                 only for a valid call id: the slot (./CallSlotBox) renders it only then. The frame itself
 *                 (its sandbox, `allow` and referrer policy) is ./CallViewFrame's, the same for the shared
 *                 call's. `connectCall` hears the view: `ended` and a `resize` to its
 *                 other form are handed on, so the slot can follow; every other message is
 *                 heard and dropped, because the game needs nothing of it today.
 * Depends on:     react, ../callView, ./CallViewFrame, ./useViewTheme
 * Source:         new for the kit; built on ../callView (reused: callEmbedUrl, connectCall) and
 *                 ./useViewTheme, the frame as ./WebsiteChatFrame has it.
 * Spec:           Seasonal Entertainment docs/GAME-INTEGRATION.md §9 "Framing"
 */
import { useEffect, useRef, type ReactElement } from 'react';

import { callEmbedUrl, connectCall, type ToCall } from '../callView.js';
import type { FrameLink } from '../frameMessages.js';
import { CallViewFrame } from './CallViewFrame.js';
import { useViewTheme } from './useViewTheme.js';

export interface CallFrameProps {
  readonly callId: number;
  // The game's configured embed path without the id; the website's `/embed/call` by default.
  readonly path?: string;
  // The view's own switch of form: true is the collapsed form, false the picture.
  readonly onCollapsed: (collapsed: boolean) => void;
  // The call ended on the site, or was deleted: the slot is closed (the game goes on).
  readonly onEnded: () => void;
}

export function CallFrame(p: CallFrameProps): ReactElement {
  const frame = useRef<HTMLIFrameElement>(null);
  const link = useRef<FrameLink<ToCall> | null>(null);
  // The address names the theme once; a change goes to the view as a message (v0.47.0).
  const { callId, onCollapsed, onEnded } = p;
  const theme = useViewTheme(link, `${String(callId)} ${p.path ?? ''}`);
  useEffect(() => {
    const element = frame.current;
    if (element === null) return undefined;
    const open = connectCall({
      frame: element,
      callId,
      onMessage: (message) => {
        if (message.type === 'resize') onCollapsed(message.mode === 'collapsed');
        if (message.type === 'ended') onEnded();
      },
    });
    link.current = open;
    return () => {
      open.close();
      link.current = null;
    };
  }, [callId, onCollapsed, onEnded]);
  return (
    <CallViewFrame frame={frame} src={callEmbedUrl(callId, theme, p.path)} testId="call-frame" />
  );
}
