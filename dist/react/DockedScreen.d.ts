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
import { type ReactElement, type ReactNode } from 'react';
import { type ChatDockProps } from './ChatDock.js';
export type DockedScreenProps = {
    readonly children: ReactNode;
    readonly markPage?: boolean | string;
    /** A page that scrolls as a whole, not the game screen (step B, K371); off by default. */
    readonly otherPage?: boolean;
} & ((Omit<ChatDockProps, 'phone'> & {
    readonly withoutChat?: false;
}) | {
    readonly withoutChat: true;
});
export declare function DockedScreen(p: DockedScreenProps): ReactElement;
