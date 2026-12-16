import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * @file   src/react/ChatDock.tsx
 * @brief  The docked chat: a strip under the game on a desktop, a bar with a sheet on a phone,
 *         and the reserved call slot beside or above it.
 *
 * Responsibility: on a desktop a full-width strip of fixed height (190 px, 100 px in a window
 *                 under 760 px high, ../../css/dock.css), always in sight, with the chat on the
 *                 left and the call slot at its right end at the strip's full height. On a phone
 *                 the bar at the bottom of the screen, in the layout: "Chat · <newest message>"
 *                 and the unread count, which opens the chat as a sheet above the bar. The sheet
 *                 takes the focus (since v0.10.0); Escape or Close shut it and hand the focus
 *                 back; while open it keeps room for its head, what the game puts in it and one
 *                 message line (../sheetLeast, since v0.64.4). In the bar's form `field` the game's
 *                 own writing field sits under it. The call slot is the 48 px strip directly
 *                 above the bar. The slot is hidden while no call id is set (../callSlot); with one
 *                 it frames the website's call view (./CallSlotBox, since v0.13.0). With
 *                 `onSharedCall` the slot holds the view of the one call shared with the games
 *                 instead (./SharedCall, since v0.37.0), in the same places. The slot is the dock's
 *                 last child in both layouts, placed by ../../css/dock.css, so a change of layout
 *                 does not remount the call view (since v0.47.0).
 *                 Unread counts only while the chat is out of sight (../chatArrivals); the dock
 *                 provides its arrivals to the chat inside (./dockSight). A changed count is
 *                 announced in a polite live region (role status, since v0.10.1), never on the
 *                 first render. `onUnread` hands each new count to the game, for its bar's chat
 *                 button (since v0.11.0). The same element holds
 *                 the chat in both layouts, so turning a phone does not reload it. Inside a
 *                 ./DockedScreen it tells the game what "open the chat" means (./dockHandOver,
 *                 since v0.13.0).
 * Source:         seasonal-mini-games apps/web/src/match/ChatDock.tsx and chatDock.css at 866df03
 *                 (`useArrivals`, `PhoneBar`, `Body`); Bingo's chat is a side panel instead
 *                 (apps/web/src/shell/ChatDock.tsx at a43209a). Built on ../chatArrivals
 *                 (createChatArrivals), ./ChatBarLine, ./CallSlotBox, ./SharedCall and
 *                 ./useDisclosure.
 * Spec:           Seasonal Entertainment docs/GAME-INTEGRATION.md §5 and §9 (at e7b995c)
 */
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, } from 'react';
import { createChatArrivals } from '../chatArrivals.js';
import { watchSheetLeast } from '../sheetLeast.js';
import { CallSlotBox } from './CallSlotBox.js';
import { ChatBarLine, chatBarLabel } from './ChatBarLine.js';
import { DockHandOver } from './dockHandOver.js';
import { DockSight, useViewMarks } from './dockSight.js';
import { SharedCallSlot } from './SharedCall.js';
import { useDisclosure } from './useDisclosure.js';
// The arrivals while the chat is out of sight, as React state.
function useArrivals(visible) {
    const [state, setState] = useState({ unread: 0, newest: null });
    // One counter for the dock's life; its first visibility is the dock's first.
    const [arrivals] = useState(() => createChatArrivals(visible, setState));
    useEffect(() => {
        arrivals.setVisible(visible);
    }, [arrivals, visible]);
    return { visible, arrivals, state };
}
// What the live region says about the unread count: nothing at first, then each new count
// once it changes ("2 unread chat messages"), and nothing again once all is read. The badge
// alone is never re-read by a screen reader (audit 2026-11-22 "Noted", B7 info; v0.10.1).
function useUnreadAnnouncement(unread) {
    const [said, setSaid] = useState('');
    const last = useRef(unread);
    useEffect(() => {
        if (unread === last.current)
            return;
        last.current = unread;
        const plural = unread === 1 ? '' : 's';
        setSaid(unread === 0 ? '' : `${String(unread)} unread chat message${plural}`);
    }, [unread]);
    return said;
}
function PhoneBar(p) {
    return (_jsxs(_Fragment, { children: [_jsxs("button", { ref: p.sheet.button, type: "button", className: "sk-chat-bar", "aria-expanded": p.sheet.open, "aria-label": chatBarLabel(p.state.newest, p.state.unread), "aria-controls": p.sheet.panelId, "data-testid": "chat-bar", onClick: p.sheet.toggle, children: [_jsx(ChatBarLine, { newest: p.state.newest }), p.state.unread === 0 ? null : (_jsxs("span", { className: "sk-chat-bar-badge", "data-testid": "chat-unread", children: [p.state.unread, _jsx("span", { className: "sk-visually-hidden", children: " unread" })] }))] }), p.field] }));
}
function Body(p) {
    // The phone's sheet takes the focus when it opens; Close and Escape give it back to the chat
    // bar (../useDisclosure). WCAG 2.4.3, audit 2026-11-22 B7 finding 6 (DECISIONS K29). Only the
    // opening itself moves it, never a resize into the phone layout with the sheet already open
    // (v0.10.0 security pass, finding 4).
    const closeButton = useRef(null);
    const wasOpen = useRef(p.sheet.open);
    useEffect(() => {
        if (p.phone && p.sheet.open && !wasOpen.current)
            closeButton.current?.focus();
        wasOpen.current = p.sheet.open;
    }, [p.phone, p.sheet.open]);
    // The open sheet's least height counts what the game puts in it, from its first paint.
    useLayoutEffect(() => {
        const sheet = p.element.current;
        return p.phone && p.sheet.open && sheet !== null ? watchSheetLeast(sheet) : undefined;
    }, [p.phone, p.sheet.open, p.element]);
    return (_jsxs("div", { ref: p.element, id: p.sheet.panelId, className: "sk-chat-dock-body", role: p.phone ? 'dialog' : undefined, "aria-label": p.phone ? 'Chat' : undefined, hidden: p.phone && !p.sheet.open, children: [p.phone ? (_jsxs("header", { className: "sk-chat-dock-head", children: [_jsx("h2", { children: "Chat" }), _jsx("button", { ref: closeButton, type: "button", className: "sk-chat-dock-close", onClick: p.sheet.close, children: "Close" })] })) : null, p.children] }));
}
// The first thing in the strip a person can type into or press: the website's frame, or a
// game's own field.
const FIRST_FOCUSABLE = 'iframe, input, textarea, select, button, a[href], [tabindex]';
// Tells a game's `useOpenDockChat` what opening the chat means here (./dockHandOver): the sheet
// on a phone (it takes the focus itself), the focus into the always visible strip on a desktop.
function useHandOver(phone, sheet, body) {
    const slot = useContext(DockHandOver);
    const { show } = sheet;
    useEffect(() => {
        if (slot === null)
            return undefined;
        slot.current = () => {
            if (phone) {
                show();
                return;
            }
            // `focus` scrolls the strip into view itself.
            body.current?.querySelector(FIRST_FOCUSABLE)?.focus();
        };
        return () => {
            slot.current = null;
        };
    }, [slot, phone, show, body]);
}
// The slot's content: the shared call's view where the game asks for it, else the linked call's.
function DockCall(p) {
    const { callId, callPath, onSharedCall } = p.dock;
    const path = callPath === undefined ? {} : { callPath };
    return onSharedCall === undefined ? (_jsx(CallSlotBox, { callId: callId, phone: p.phone, ...path })) : (_jsx(SharedCallSlot, { phone: p.phone, onCall: onSharedCall, ...path }));
}
export function ChatDock(p) {
    useViewMarks();
    const sheet = useDisclosure();
    const body = useRef(null);
    useHandOver(p.phone, sheet, body);
    const sight = useArrivals(!p.phone || sheet.open);
    const announced = useUnreadAnnouncement(sight.state.unread);
    const { onUnread } = p;
    const unread = sight.state.unread;
    useEffect(() => {
        onUnread?.(unread);
    }, [onUnread, unread]);
    const value = useMemo(() => ({
        visible: sight.visible,
        // Open only as the phone's sheet: a desktop's chat is always the strip.
        view: p.phone && sight.visible ? 'open' : 'strip',
        arrivals: sight.arrivals,
    }), [sight.visible, sight.arrivals, p.phone]);
    return (_jsx(DockSight.Provider, { value: value, children: _jsxs("section", { className: "sk-chat-dock", "aria-label": "Chat", "data-sk-view": p.phone ? 'phone' : 'desktop', "data-sk-bar": p.bar, "data-sk-open": sheet.open, "data-testid": "chat-dock", onKeyDown: sheet.onKeyDown, children: [_jsx("p", { className: "sk-visually-hidden", role: "status", "aria-live": "polite", "data-testid": "chat-announce", children: announced }), _jsxs("div", { className: "sk-chat-dock-row", children: [p.phone ? (_jsx(PhoneBar, { sheet: sheet, state: sight.state, field: p.bar === 'field' ? (p.field ?? null) : null })) : null, _jsx(Body, { sheet: sheet, phone: p.phone, element: body, children: p.chat })] }), _jsx(DockCall, { phone: p.phone, dock: p })] }) }));
}
