import { jsx as _jsx } from "react/jsx-runtime";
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
import { useEffect, useRef } from 'react';
import { callEmbedUrl, connectCall } from '../callView.js';
import { CallViewFrame } from './CallViewFrame.js';
import { useViewTheme } from './useViewTheme.js';
export function CallFrame(p) {
    const frame = useRef(null);
    const link = useRef(null);
    // The address names the theme once; a change goes to the view as a message (v0.47.0).
    const { callId, onCollapsed, onEnded } = p;
    const theme = useViewTheme(link, `${String(callId)} ${p.path ?? ''}`);
    useEffect(() => {
        const element = frame.current;
        if (element === null)
            return undefined;
        const open = connectCall({
            frame: element,
            callId,
            onMessage: (message) => {
                if (message.type === 'resize')
                    onCollapsed(message.mode === 'collapsed');
                if (message.type === 'ended')
                    onEnded();
            },
        });
        link.current = open;
        return () => {
            open.close();
            link.current = null;
        };
    }, [callId, onCollapsed, onEnded]);
    return (_jsx(CallViewFrame, { frame: frame, src: callEmbedUrl(callId, theme, p.path), testId: "call-frame" }));
}
