import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * @file   src/react/GameBar.tsx
 * @brief  The slim game bar during a round, in place of the app header (focus mode), and its
 *         line icons.
 *
 * Responsibility: one row, at most 44 px on a desktop (../../css/bar.css):
 *                 the way back to the website, if the game passes `back` (./BackLink, reused;
 *                 arrow and words on a desktop, the arrow alone on a phone with the words as its
 *                 name; since v0.12.0), the game's lead part (its season pill), its facts ("Shared"; a desktop-only
 *                 fact is read out on a phone), the time ("9:50 left"; a phone shows "9:50" and
 *                 reads " left" out), then the buttons of the panels on demand (./usePanels).
 *                 Each button has its icon and words: a desktop shows both, a phone shows the
 *                 icon and reads the words out. A button may name the panel it opens (`controls`,
 *                 its `aria-controls`, since v0.20.0). A button may carry an unread count, never the
 *                 only sign ("3 unread"). The full-screen toggle shows only where the browser
 *                 offers it (./useFullscreen). A toggle (the sound, since v0.11.0) switches a
 *                 setting in place, `aria-pressed` saying whether it is on. A press button
 *                 (`presses`, since v0.13.0, e.g. "Applaud") only sends a press: no panel, no
 *                 state, the same button and icon parts. Which buttons there
 *                 are (chat, players, host, prefs since v0.12.0) is the game's: a game without a chat passes no chat
 *                 button; the chat button's unread count comes from the dock's `onUnread`
 *                 (./ChatDock, since v0.11.0). `buttonClassName`
 *                 lets a game keep its own button look (Mini Games: `smg-btn`). `help` (K262, ./HelpButton)
 *                 adds the "?" button as the bar's last, which opens the help over the play area.
 * Source:         seasonal-mini-games apps/web/src/round/FocusBar.tsx and FocusIcons.tsx at
 *                 866df03 (its season pill, mode, `barTime` and panel ids stay in the game);
 *                 Bingo has no game bar (a43209a). Built on ./usePanels, ./useFullscreen.
 * Spec:           Mini Games DECISIONS O46, O47, T141
 */
import { useLayoutEffect, useRef } from 'react';
import { watchBar } from '../barFit.js';
import { BackLink } from './BackLink.js';
import { barButtonClass } from './barButtonClass.js';
import { useViewMarks } from './dockSight.js';
import { HelpButton } from './HelpButton.js';
// Each icon's strokes on a 24 × 24 grid: the panel icons a game names for its buttons ...
const PANEL_PATHS = {
    chat: 'M4 5h16v10H9l-4 4v-4H4z',
    players: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 3-5 6-5s6 2 6 5M16 5.5a3 3 0 0 1 0 5.5M18 14c2 .6 3 2.4 3 5',
    host: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 4.5v5M8 14.5v5',
    // Three vertical sliders with their knobs at different heights (since v0.12.0), so it is not
    // taken for `host`'s two horizontal ones.
    prefs: 'M6 4v6M6 14v6M3.5 12h5M12 4v2M12 10v10M9.5 8h5M18 4v10M18 18v2M15.5 16h5',
};
// ... a toggle's, on and off (a speaker with its sound, or crossed out; since v0.11.0) ...
const TOGGLE_PATHS = {
    sound: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
    'sound-off': 'M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6',
};
// ... a press button's (since v0.13.0): two palms meeting and three lines of the clap, from
// Seasonal Cases' "Applaud" (packages/ui/src/pending/BarPress.tsx at 073f9ad) ...
const PRESS_PATHS = {
    applaud: 'M9 21l-3-6 4-8 2 1-2 5 4-7 2 1-3 6 3-4 2 1-4 7-2 4zM14 2v2M18 3l-1 2M20 7h-2',
};
// ... and the full-screen button's own two, which no panel button takes (since v0.10.0).
const PATHS = {
    ...PANEL_PATHS,
    ...TOGGLE_PATHS,
    ...PRESS_PATHS,
    expand: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    shrink: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
};
// A 20 px line drawing in the text colour, hidden from screen readers: the button has words.
function BarIcon({ name }) {
    return (_jsx("svg", { className: "sk-bar-icon", viewBox: "0 0 24 24", width: "20", height: "20", "aria-hidden": "true", focusable: "false", children: _jsx("path", { d: PATHS[name], fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }) }));
}
function BarButton(p) {
    const { action, panels } = p;
    const badge = action.badge ?? 0;
    return (_jsxs("button", { ref: panels.button(action.id), type: "button", className: p.className, "aria-expanded": panels.open === action.id, "aria-controls": action.controls, "data-testid": action.testId, onClick: () => {
            panels.toggle(action.id);
        }, children: [_jsx(BarIcon, { name: action.icon }), _jsx("span", { className: "sk-bar-label", children: action.label }), badge === 0 ? null : (_jsxs("span", { className: "sk-bar-badge", "data-testid": "bar-unread", children: [badge, _jsx("span", { className: "sk-visually-hidden", children: " unread" })] }))] }));
}
function ToggleButton(p) {
    const { toggle } = p;
    return (_jsxs("button", { type: "button", className: p.className, "aria-pressed": toggle.on, "data-testid": toggle.testId, onClick: toggle.onToggle, children: [_jsx(BarIcon, { name: toggle.on ? toggle.icon : `${toggle.icon}-off` }), _jsx("span", { className: "sk-bar-label", children: toggle.label })] }));
}
function PressButton(p) {
    const { press } = p;
    return (_jsxs("button", { type: "button", className: p.className, title: press.tip, "data-testid": press.testId, onClick: press.onPress, children: [_jsx(BarIcon, { name: press.icon }), _jsx("span", { className: "sk-bar-label", children: press.label })] }));
}
function FullscreenButton(p) {
    const { on, toggle } = p.fullscreen;
    return (_jsxs("button", { type: "button", className: p.className, "aria-pressed": on, "data-testid": "bar-fullscreen", onClick: toggle, children: [_jsx(BarIcon, { name: on ? 'shrink' : 'expand' }), _jsx("span", { className: "sk-bar-label", children: on ? 'Leave full screen' : 'Full screen' })] }));
}
export function GameBar(p) {
    useViewMarks();
    const className = barButtonClass(p.buttonClassName);
    // Its foot for a game's sheets, and one row where the words are too many (since v0.65.0, ../barFit).
    const bar = useRef(null);
    useLayoutEffect(() => (bar.current === null ? undefined : watchBar(bar.current)), []);
    return (_jsxs("header", { ref: bar, className: "sk-game-bar", "data-testid": "game-bar", children: [p.back === undefined ? null : _jsx(BackLink, { ...p.back }), p.lead, (p.facts ?? []).map((fact, i) => (_jsx("span", { className: fact.desktopOnly === true ? 'sk-bar-fact sk-bar-desktop' : 'sk-bar-fact', children: fact.text }, String(i)))), p.time === null ? null : (_jsxs("span", { className: "sk-bar-fact sk-bar-time", "data-testid": "bar-time", children: [p.time.text, p.time.left ? _jsx("span", { className: "sk-bar-desktop", children: " left" }) : null] })), _jsxs("span", { className: "sk-bar-actions", children: [(p.toggles ?? []).map((toggle) => (_jsx(ToggleButton, { toggle: toggle, className: className }, toggle.id))), (p.presses ?? []).map((press) => (_jsx(PressButton, { press: press, className: className }, press.id))), p.actions.map((action) => (_jsx(BarButton, { action: action, panels: p.panels, className: className }, action.id))), p.fullscreen?.supported === true ? (_jsx(FullscreenButton, { fullscreen: p.fullscreen, className: className })) : null, p.help === undefined ? null : (_jsx(HelpButton, { content: p.help, ...(p.buttonClassName === undefined ? {} : { buttonClassName: p.buttonClassName }) }))] })] }));
}
