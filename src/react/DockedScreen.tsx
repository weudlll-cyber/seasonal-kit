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
 *                 the kit's "More below" (../../css/scroll-box.css, since v0.64.0; up to v0.63.x a
 *                 phone's box scrolled unmarked and a desktop's let it run behind the strip). On a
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
 * Source:         seasonal-mini-games apps/web/src/match/DockedMatch.tsx and docked.css at 866df03
 *                 (`useVisibleHeight` set the app's #root height; here a custom property the
 *                 game's root reads).
 */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';

import { ChatDock, type ChatDockProps } from './ChatDock.js';
import { DockHandOver, type OpenChat } from './dockHandOver.js';
import { useDockView } from './dockSight.js';
import { useScrollTabStop } from './useScrollTabStop.js';
import { watchFold } from '../foldHeadings.js';
import { watchMore } from '../scrollMore.js';

const VISIBLE = '--sk-visible-height';

// On a phone, the visible viewport's height on <html>: when the on-screen keyboard takes part
// of it, the game's root shrinks with it.
function useVisibleHeight(phone: boolean): void {
  useEffect(() => {
    // Null or missing (undefined) in browsers and test DOMs without a visual viewport.
    const vv = window.visualViewport;
    if (!phone || vv == null) return undefined;
    const root = document.documentElement;
    const follow = (): void => {
      root.style.setProperty(VISIBLE, `${String(Math.round(vv.height))}px`);
    };
    follow();
    vv.addEventListener('resize', follow);
    return () => {
      vv.removeEventListener('resize', follow);
      root.style.removeProperty(VISIBLE);
    };
  }, [phone]);
}

const edges = (style: CSSStyleDeclaration): number =>
  [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth].reduce(
    (sum, value) => sum + (parseFloat(value) || 0),
    0,
  );

// What an open sheet in the flow (a short phone) can give back: all but its least height.
function slackOf(dock: Element): number {
  const sheet = dock.querySelector('.sk-chat-dock-body');
  if (sheet === null) return 0;
  const style = getComputedStyle(sheet);
  if (style.position !== 'static') return 0;
  // `min-height` is the content box's unless the sheet is border-box: its padding and border stay.
  const own = style.boxSizing === 'border-box' ? 0 : edges(style);
  return Math.max(
    0,
    sheet.getBoundingClientRect().height - (parseFloat(style.minHeight) || 0) - own,
  );
}

// The room the dock needs, published on the screen as `--sk-dock-need` (since v0.64.2): the screen
// may be given less than that by a page whose other parts take the rest (Mini Games' 37 px against the
// 108 px of a call strip and a chat bar at 320 x 568 and a 32 px font), and the dock would then stand
// out of its box over what is below. With the need as the screen's least height the page scrolls instead.
function useDockNeed(screen: RefObject<HTMLDivElement | null>, withChat: boolean): void {
  useLayoutEffect(() => {
    const box = screen.current;
    const dock = box?.querySelector(':scope > .sk-chat-dock');
    if (box == null || dock == null || typeof ResizeObserver === 'undefined') return undefined;
    const follow = (): void => {
      // An open sheet that takes its room in the flow (a short phone) can give back all but its least
      // height: that is the need, not the height it wishes.
      // The dock, less what its sheet gives back, and what the content box keeps at the least (its
      // padding and border), and the screen's own where `min-height` counts them.
      const main = box.querySelector(':scope > .sk-docked-main');
      const own = main === null ? 0 : edges(getComputedStyle(main));
      const mine = getComputedStyle(box);
      const outer = mine.boxSizing === 'border-box' ? edges(mine) : 0;
      const high = Math.max(dock.getBoundingClientRect().height, dock.scrollHeight);
      const need = Math.ceil(high - slackOf(dock) + own + outer);
      const value = `${String(need)}px`;
      if (box.style.getPropertyValue('--sk-dock-need') !== value) {
        box.style.setProperty('--sk-dock-need', value);
      }
    };
    follow();
    // A change seen in an observer's delivery is written a frame later (K170): the write changes the
    // screen's least height, which its own observers see.
    let frame = 0;
    const soon = (): void => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        follow();
      });
    };
    const watch = new ResizeObserver(soon);
    watch.observe(dock);
    // Its strip border comes and goes with its scrolling, and is part of what the screen keeps for it.
    const content = box.querySelector(':scope > .sk-docked-main');
    if (content !== null) watch.observe(content);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      box.style.removeProperty('--sk-dock-need');
    };
  }, [screen, withChat]);
}

// With the dock's props, or `withoutChat` alone (since v0.12.0): the screen then has no strip
// and no sheet, and still follows the on-screen keyboard. `withoutChat` unset or false is the
// docked layout as before, so no game changes until it names it.
export type DockedScreenProps = { readonly children: ReactNode } & (
  (Omit<ChatDockProps, 'phone'> & { readonly withoutChat?: false }) | { readonly withoutChat: true }
);

export function DockedScreen(p: DockedScreenProps): ReactElement {
  const view = useDockView();
  useVisibleHeight(view === 'phone');
  // The dock puts "open the chat" here; the game's bar calls it (./dockHandOver, v0.13.0).
  const openChat = useRef<OpenChat>(null);
  const name = useId();
  // The content's box: a Tab stop only while it scrolls (BACKLOG 34 gave it a stop for keyboard
  // access), and marked for "More below" while more lies under its edge (since v0.64.0).
  const main = useRef<HTMLDivElement>(null);
  useScrollTabStop(main);
  // The fold never cuts a part's heading (since v0.65.0, ../foldHeadings).
  useLayoutEffect(() => {
    const box = main.current;
    if (box === null) return undefined;
    const unsigned = watchMore(box, undefined, true);
    const unfolded = watchFold(box);
    return () => {
      unsigned();
      unfolded();
    };
  }, []);
  // Narrowed here: what is left is the dock's own props (and `withoutChat`, which it ignores).
  const screen = useRef<HTMLDivElement>(null);
  useDockNeed(screen, p.withoutChat !== true);
  const dock = p.withoutChat === true ? null : <ChatDock {...p} phone={view === 'phone'} />;
  return (
    <DockHandOver.Provider value={openChat}>
      <div ref={screen} className="sk-docked" data-sk-view={view} data-testid="docked-screen">
        {/* When it scrolls the keyboard must reach it (axe scrollable-region-focusable): the
            hook gives it the stop then; a name needs a role, and a group is no landmark around
            the game's own `main` (axe landmark-main-is-top-level, since v0.36.0). */}
        <div
          ref={main}
          className="sk-docked-main sk-scroll-box"
          role="group"
          aria-labelledby={name}
        >
          {p.children}
        </div>
        {/* Hidden: a name's source may be, and nothing of it is read or drawn on its own. */}
        <span id={name} hidden>
          Game screen
        </span>
        {dock}
      </div>
    </DockHandOver.Provider>
  );
}
