/**
 * @file   src/react/dockSight.ts
 * @brief  What the docked chat tells the chat inside it: whether it is in sight, and where
 *         arrivals go; and which of the two layouts the viewport gets.
 *
 * Responsibility: `DockSight` is provided by ./ChatDock. The website's chat frame
 *                 (./WebsiteChatFrame) reads it to tell the frame its visibility and to hand
 *                 over the frame's unread count. `useDockSight` is the same for a game's own
 *                 frame inside the dock: whether the sheet is open and the arrivals to pass its
 *                 unread count to (since v0.12.0). A game's own chat room calls `arrived` and
 *                 `latest` through `useDockArrivals`, so the phone bar shows its newest message
 *                 and count. Outside a dock both are null, and a chat there says and counts
 *                 nothing. `useDockView` is the one choice of layout: a landscape viewport at
 *                 least 56.25 rem (900 px at a 16 px root font) wide is the desktop, anything
 *                 narrower or in portrait the phone, followed on resize, rotation and a root font
 *                 change, and marked on the page's root with the kit's other switch marks
 *                 (../viewMarks, since v0.59.0, K167; `data-sk-view` since v0.58.0). `useViewMarks`
 *                 is the marking alone, for a kit component whose CSS has a switch point.
 * Source:         seasonal-mini-games apps/web/src/chat/chatArrivals.ts (`ChatArrivals`,
 *                 `HostChatSight`) and apps/web/src/round/useRoundView.ts at 866df03; the counting
 *                 is ../chatArrivals (reused: ChatArrivals).
 */
import { useCallback, createContext, useContext, useLayoutEffect, useState } from 'react';
import { viewHeightPx, viewNow, watchView } from '../viewMarks.js';
export const DockSight = createContext(null);
// What the dock tells the chat inside it, or null outside a dock (since v0.12.0): a game's own
// frame in the dock reads `visible` (the sheet is open, or a desktop) and hands its unread count
// to `arrivals`, as the website's chat frame does.
export function useDockSight() {
    return useContext(DockSight);
}
export function useDockArrivals() {
    return useDockSight()?.arrivals ?? null;
}
// Marks the page's root for the kit's CSS while the component is mounted, before the browser paints
// (since v0.59.0, K167): `data-sk-view` and the marks of ../viewMarks. A kit component whose CSS has
// a switch point calls it; `listener` hears the view, once at once and on every change.
export function useViewMarks(listener) {
    useLayoutEffect(() => watchView(listener), [listener]);
}
// The window's height in px at a 16 px root font (../viewMarks), followed on everything that moves
// a view: a resize, `sk-root-font` and the root font set in the browser (since v0.64.0, audit F8).
export function useViewHeight() {
    const [height, setHeight] = useState(viewHeightPx);
    const follow = useCallback(() => {
        setHeight(viewHeightPx());
    }, []);
    useViewMarks(follow);
    return height;
}
// The one choice of layout (../viewMarks), followed on resize, rotation and `sk-root-font`, and
// shown on `<html data-sk-view="desktop|phone">` (since v0.58.0) while a component reads it. The
// first render reads the window as it is.
export function useDockView() {
    const [view, setView] = useState(viewNow);
    useViewMarks(setView);
    return view;
}
