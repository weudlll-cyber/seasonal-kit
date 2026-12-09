import { jsx as _jsx } from "react/jsx-runtime";
/**
 * @file   src/react/SharedCall.tsx
 * @brief  The one call shared with the games: its slot, and the way back to it.
 *
 * Responsibility: `SharedCallSlot` frames the website's view of the shared call
 *                 (`/embed/call/shared`, no call number) and keeps the box hidden until the view
 *                 says a call is live (`ready` with status `live`); it hides it again when the
 *                 view says the call ended or is no longer shown, and shows it for the next one.
 *                 The frame stays loaded while hidden, so the view can learn of a share, and is
 *                 told whether it is in sight (`visible`), so a hidden view receives no picture.
 *                 The box takes the call slot's forms (../callSlot) and follows `resize`.
 *                 `onCall` gives the live call's id, or null: the game passes it to
 *                 `BackToCall`, a link to `/calls/<id>` (its words are `callLabel`, since v0.58.0)
 *                 it shows after a round's result; it keeps
 *                 the id nowhere else. There is only ever one shared call. What a member sees
 *                 inside the view (a note, not the picture, when they are in the call elsewhere)
 *                 is the website's. A ./ChatDock given `onSharedCall` puts this slot in its
 *                 place (since v0.37.0); in standalone mode a game gives none.
 *                 The frame is made once: a change of the page's theme is sent to the view as a
 *                 message (./useViewTheme, since v0.47.0) and the address stays, so a listener
 *                 keeps the sound. ./ChatDock keeps the slot at one place in its tree, so a change
 *                 between the desktop and the phone layout does not remount it either.
 * Depends on:     react, ../callSlot, ../callView, ./CallFrame (the sandbox), ./useViewTheme
 * Source:         new in the kit (K77), built on ./CallSlotBox and ./CallFrame.
 * Spec:           Seasonal Entertainment docs/GAME-INTEGRATION.md §9 "The shared call" and
 *                 client/src/embed/EmbedSharedCallPage.jsx at f8f2cdf (merged 2026-11-27);
 *                 docs/concepts/shared-call.md "The games' kit".
 */
import { useEffect, useRef, useState } from 'react';
import { callSlot } from '../callSlot.js';
import { connectSharedCall, sharedCallEmbedUrl } from '../callView.js';
import { viewHeightPx } from '../viewMarks.js';
import { SANDBOX } from './CallFrame.js';
import { useViewMarks } from './dockSight.js';
import { useViewTheme } from './useViewTheme.js';
// The link to the view: the live call it reports, and the form it asks for.
function useSharedView(onCollapsed, callPath) {
    const frame = useRef(null);
    const link = useRef(null);
    const [live, setLive] = useState(null);
    // The address names the theme once; a change goes to the view as a message (v0.47.0), so the
    // view is not loaded anew and keeps the live call it knows of.
    const src = sharedCallEmbedUrl(useViewTheme(link, callPath ?? ''), callPath);
    useEffect(() => {
        const element = frame.current;
        if (element === null)
            return undefined;
        // A new frame address loads the view anew: it knows of no call until it says so.
        setLive(null);
        const open = connectSharedCall({
            frame: element,
            onMessage: (message) => {
                if (message.type === 'resize')
                    onCollapsed(message.mode === 'collapsed');
                if (message.type === 'ended')
                    setLive(null);
                if (message.type !== 'ready')
                    return;
                setLive(message.status === 'live' ? message.call : null);
                open.post({ type: 'visible', visible: message.status === 'live' });
            },
        });
        link.current = open;
        return () => {
            open.close();
            link.current = null;
        };
    }, [onCollapsed, src]);
    useEffect(() => {
        link.current?.post({ type: 'visible', visible: live !== null });
    }, [live]);
    return { frame, live, src };
}
export function SharedCallSlot(p) {
    useViewMarks();
    const [collapsed, setCollapsed] = useState(p.phone);
    const { frame, live, src } = useSharedView(setCollapsed, p.callPath);
    const { onCall, phone } = p;
    useEffect(() => {
        setCollapsed(phone);
    }, [phone]);
    useEffect(() => {
        onCall(live);
    }, [live, onCall]);
    const slot = callSlot({ callId: live, phone, collapsed, windowHeight: viewHeightPx() });
    return (_jsx("div", { className: slot?.className ?? 'sk-call-slot', hidden: slot === null, "data-sk-form": slot?.form, "data-testid": "shared-call-slot", children: _jsx("iframe", { ref: frame, className: "sk-call-frame", title: "Call", src: src, sandbox: SANDBOX, allow: "autoplay; fullscreen", referrerPolicy: "strict-origin", "data-testid": "shared-call-frame" }) }));
}
export function BackToCall(p) {
    if (p.callId === null)
        return null;
    return (_jsx("a", { className: p.className ?? 'sk-bar-button', href: `/calls/${String(p.callId)}`, "data-testid": "back-to-call", children: p.callLabel ?? 'Back to the call' }));
}
