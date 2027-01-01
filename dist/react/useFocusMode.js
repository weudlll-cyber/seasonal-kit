/**
 * @file   src/react/useFocusMode.ts
 * @brief  React hook: the focus mode, the game's own bar in place of the app header, while the
 *         screen that calls it is shown.
 *
 * Responsibility: sets `data-sk-focus` on <html> while mounted and active, and removes it
 *                 again, so the game's stylesheet gives the screen the whole width with one rule
 *                 (`html[data-sk-focus] .shell-bar { display: none; }` for a header of its own).
 *                 With `hideHeader` (since v0.70.0, K326) it also sets `data-sk-header-hidden`, and the
 *                 kit's own header (`sk-header`, ../../css/header.css) is not drawn: a game that runs its
 *                 own bar says so, and none else changes (off by default, so a game that uses the focus
 *                 mode with the kit's header keeps its header). The kit does not know a game's own
 *                 header, so it never hides one itself. A count per mark keeps it while any screen holding it
 *                 is shown. The marks are set in a layout effect (K367), before the first paint of the
 *                 screen that calls the hook, so a header a game hides with them is never drawn first.
 * Source:         seasonal-mini-games apps/web/src/round/focus.css (`#root:has(.focus-mode)
 *                 .shell-bar`) at 866df03: the same effect, set by the screen instead of found
 *                 by `:has()`; and its `#root:has(.focus-mode) .sk-header { display: none }` at its
 *                 master of 2026-12-30 (KIT-LIST 2026-12-25 row "MG S10-12"). Bingo keeps its header
 *                 during a round (a43209a).
 * Spec:           Mini Games DECISIONS O46
 */
import { useLayoutEffect } from 'react';
const FOCUS = 'data-sk-focus';
const HEADER_HIDDEN = 'data-sk-header-hidden';
// The screens that hold each mark now, so one unmounting leaves the mark for another.
const held = new Map();
function hold(attr) {
    held.set(attr, (held.get(attr) ?? 0) + 1);
    document.documentElement.setAttribute(attr, '');
    return () => {
        const left = (held.get(attr) ?? 1) - 1;
        held.set(attr, left);
        if (left === 0)
            document.documentElement.removeAttribute(attr);
    };
}
export function useFocusMode(active = true, hideHeader = false) {
    useLayoutEffect(() => {
        if (!active)
            return undefined;
        const releases = [hold(FOCUS), ...(hideHeader ? [hold(HEADER_HIDDEN)] : [])];
        return () => {
            for (const release of releases)
                release();
        };
    }, [active, hideHeader]);
}
