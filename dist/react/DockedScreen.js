import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * @file   src/react/DockedScreen.tsx
 * @brief  A game screen with the docked chat: what the game shows now on top, the chat under it,
 *         one screen.
 *
 * Responsibility: one box, as high as its container, with the game's content (the start card,
 *                 the round, the result) on top, taking the height the chat leaves, and
 *                 ./ChatDock under it. The dock keeps its place in this box whatever is above it,
 *                 so React keeps it mounted from the round to the result and back: its room and
 *                 what was typed survive. The layout, desktop or phone, is ./dockSight
 *                 `useDockView`. Content taller than its box scrolls there, above the dock, with
 *                 the kit's foot shadow (../../css/scroll-box.css; up to v0.63.x a phone's box scrolled
 *                 unmarked and a desktop's let it run behind the strip). On a
 *                 phone the visible viewport's height is published as `--sk-visible-height` on <html>: the
 *                 game's root (the element a screen high) takes it, so the bar stays directly
 *                 above the on-screen keyboard. With `withoutChat` (since v0.12.0) there is no
 *                 dock at all, no strip and no sheet, and the content still follows the keyboard
 *                 the same way (Mini Games T416). The box itself never takes the viewport's height:
 *                 it may sit under other parts of the page (v0.7.0, found by the showcase). The
 *                 content's box is the group "Game screen", and a Tab stop only while it scrolls
 *                 (`useScrollTabStop`, since v0.58.0; always before, v0.27.0), so a keyboard can
 *                 scroll it and a screen at rest has no extra stop (a group, no landmark, since
 *                 v0.36.0). Its name comes
 *                 from a hidden element (since v0.39.0): axe `region` counts an `aria-label` as
 *                 content of the box itself, outside every landmark, but looks inside a box named
 *                 this way and finds the game's own `main`.
 *                 The content's box and an overlay layer (`sk-docked-layer`, ./dockedLayer) stand in one positioned
 *                 wrapper (`sk-docked-content`), the layer over the box and nothing measured (K263).
 *                 The room it reckons (edges, box model, height seen) is ../dockRoom's, as the
 *                 sheet's least height (../sheetLeast) has it.
 *                 With `markPage` (since v0.70.0, K325) it also marks its page: `sk-docked-page` on `#root` (`true`) or on
 *                 the nearest ancestor a selector names, while mounted (./useDockedPage), which every game did itself before.
 *                 With `otherPage` (step B, K371) the screen is a page that scrolls as a whole: its box is as high as its content
 *                 (`data-sk-page="other"`, ../../css/page.css), its content is no scroll box, no list inside it scrolls and no
 *                 own row is held (./pageKind), the chat strip stays in reach at the window's foot, and `markPage` marks its
 *                 page `sk-other-page` instead of `sk-docked-page`. The game screen (no `otherPage`) is as before.
 * Source:         seasonal-mini-games apps/web/src/match/DockedMatch.tsx and docked.css at 866df03
 *                 (`useVisibleHeight` set the app's #root height; here a custom property the
 *                 game's root reads).
 */
import { useEffect, useId, useLayoutEffect, useRef, } from 'react';
import { ChatDock } from './ChatDock.js';
import { DOCK_NEED, DOCKED_MAIN, edges, outside, seenHeight, VISIBLE_HEIGHT } from '../dockRoom.js';
import { px } from '../px.js';
import { DOCKED_LAYER } from './dockedLayer.js';
import { useDockView } from './dockSight.js';
import { OtherPage } from './pageKind.js';
import { useDockedPage } from './useDockedPage.js';
import { useScrollTabStop } from './useScrollTabStop.js';
// On a phone, the visible viewport's height on <html>: when the on-screen keyboard takes part
// of it, the game's root shrinks with it.
function useVisibleHeight(phone) {
    useEffect(() => {
        // Null or missing (undefined) in browsers and test DOMs without a visual viewport.
        const vv = window.visualViewport;
        if (!phone || vv == null)
            return undefined;
        const root = document.documentElement;
        const follow = () => {
            root.style.setProperty(VISIBLE_HEIGHT, `${String(Math.round(vv.height))}px`);
        };
        follow();
        vv.addEventListener('resize', follow);
        return () => {
            vv.removeEventListener('resize', follow);
            root.style.removeProperty(VISIBLE_HEIGHT);
        };
    }, [phone]);
}
// What an open sheet in the flow (a short phone) can give back: all but its least height.
function slackOf(dock) {
    const sheet = dock.querySelector('.sk-chat-dock-body');
    if (sheet === null)
        return 0;
    const style = getComputedStyle(sheet);
    if (style.position !== 'static')
        return 0;
    // `min-height` is the content box's unless the sheet is border-box: its padding and border stay.
    return Math.max(0, sheet.getBoundingClientRect().height - px(style.minHeight) - outside(style));
}
// What the content's box never gives up: its least height (a scrolling box's floor), and its padding
// and borders at the least.
function keptOf(main) {
    if (main === null)
        return 0;
    const style = getComputedStyle(main);
    return Math.max(px(style.minHeight) + outside(style), edges(style));
}
// The dock's height with what it holds, less what its sheet gives back; and, as far as the visible
// height goes, its margins, what the content above keeps and the screen's own edges where
// `min-height` counts them. Past that height a taller screen would put the bar under the keyboard.
function needOf(box, dock) {
    const own = getComputedStyle(dock);
    const margins = px(own.marginTop) + px(own.marginBottom);
    const mine = getComputedStyle(box);
    // The screen's own edges count only where its `min-height` includes them (border-box).
    const outer = mine.boxSizing === 'border-box' ? edges(mine) : 0;
    const high = Math.max(dock.getBoundingClientRect().height, dock.scrollHeight);
    const kept = keptOf(box.querySelector(DOCKED_MAIN));
    const least = high - slackOf(dock);
    return Math.ceil(least + Math.max(0, Math.min(margins + kept + outer, seenHeight() - least)));
}
// The room the dock needs, published on the screen as `--sk-dock-need` (since v0.64.2): the screen
// may be given less than that by a page whose other parts take the rest (37 px against the
// 108 px of a call strip and a chat bar at 320 x 568 and a 32 px font), and the dock would then stand
// out of its box over what is below. With the need as the screen's least height the page scrolls instead.
// The dock may be squeezed below what it holds, so its parts are watched too (since v0.65.1).
function useDockNeed(screen, withChat) {
    useLayoutEffect(() => {
        const box = screen.current;
        const dock = box?.querySelector(':scope > .sk-chat-dock');
        if (box == null || dock == null || typeof ResizeObserver === 'undefined')
            return undefined;
        const follow = () => {
            const value = `${String(needOf(box, dock))}px`;
            if (box.style.getPropertyValue(DOCK_NEED) !== value) {
                box.style.setProperty(DOCK_NEED, value);
            }
        };
        follow();
        // A change seen in an observer's delivery is written a frame later (K170): the write changes the
        // screen's least height, which its own observers see.
        let frame = 0;
        const soon = () => {
            if (frame !== 0)
                return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                follow();
            });
        };
        const watch = new ResizeObserver(soon);
        // The dock, the content (its strip border comes and goes with its scrolling) and each part of the
        // dock's row; a part that comes later is taken up when it comes.
        const watchParts = () => {
            const parts = dock.querySelectorAll(':scope > *, :scope > .sk-chat-dock-row > *');
            for (const part of [dock, box.querySelector(DOCKED_MAIN), ...parts]) {
                if (part !== null)
                    watch.observe(part);
            }
        };
        watchParts();
        // An on-screen keyboard changes what is seen, not the dock.
        window.visualViewport?.addEventListener('resize', soon);
        const content = new MutationObserver(() => {
            watchParts();
            soon();
        });
        content.observe(dock, { childList: true, subtree: true });
        return () => {
            window.visualViewport?.removeEventListener('resize', soon);
            content.disconnect();
            watch.disconnect();
            cancelAnimationFrame(frame);
            box.style.removeProperty(DOCK_NEED);
        };
    }, [screen, withChat]);
}
export function DockedScreen(p) {
    const view = useDockView();
    useVisibleHeight(view === 'phone');
    const name = useId();
    // The content's box: a Tab stop only while it scrolls (BACKLOG 34 gave it a stop for keyboard access).
    const main = useRef(null);
    useScrollTabStop(main);
    const screen = useRef(null);
    useDockedPage(screen, p.markPage ?? false, p.otherPage === true);
    useDockNeed(screen, p.withoutChat !== true);
    const other = p.otherPage === true;
    // Narrowed here: what is left is the dock's own props (and `withoutChat`, which it ignores).
    const dock = p.withoutChat === true ? null : _jsx(ChatDock, { ...p, phone: view === 'phone' });
    return (_jsx(OtherPage, { value: other, children: _jsxs("div", { ref: screen, className: "sk-docked", "data-sk-view": view, "data-sk-page": other ? 'other' : undefined, "data-testid": "docked-screen", children: [_jsxs("div", { className: "sk-docked-content", children: [_jsx("div", { ref: main, className: other ? 'sk-docked-main' : 'sk-docked-main sk-scroll-box', role: "group", "aria-labelledby": name, children: p.children }), _jsx("div", { className: DOCKED_LAYER })] }), _jsx("span", { id: name, hidden: true, children: other ? 'Page' : 'Game screen' }), dock] }) }));
}
