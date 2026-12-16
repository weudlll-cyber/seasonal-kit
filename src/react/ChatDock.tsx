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
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';

import { createChatArrivals, type ChatArrivalsState } from '../chatArrivals.js';
import { watchSheetLeast } from '../sheetLeast.js';
import { CallSlotBox } from './CallSlotBox.js';
import { ChatBarLine, chatBarLabel } from './ChatBarLine.js';
import { DockHandOver } from './dockHandOver.js';
import { DockSight, useViewMarks, type DockSightValue } from './dockSight.js';
import { SharedCallSlot, type SharedCallSlotProps } from './SharedCall.js';
import { useDisclosure, type Disclosure } from './useDisclosure.js';

export interface ChatDockProps {
  // The chat itself (the website's frame, or a game's own room).
  readonly chat: ReactNode;
  readonly phone: boolean;
  // The phone bar's form: with the game's own field under it, or the one line alone.
  readonly bar: 'field' | 'line';
  // The game's own writing field for the bar's form `field`.
  readonly field?: ReactNode;
  // The call the game's host linked, or null: the slot is hidden then.
  readonly callId: number | null;
  // Hears each new unread count, so the game's bar can show it on its chat button (since
  // v0.11.0, Cases 24): the dock's arrivals reach only the chat inside it.
  readonly onUnread?: (count: number) => void;
  // The game's configured call embed path, without the id; the website's `/embed/call` by
  // default (since v0.13.0).
  readonly callPath?: string;
  // Website mode only (since v0.37.0, K77): the slot holds the shared call's view and `callId`
  // is not read. It hears the live call's id, or null, and must be stable between renders. Unset
  // or undefined (standalone: there is no website) shows nothing of it.
  readonly onSharedCall?: SharedCallSlotProps['onCall'] | undefined;
}

// The arrivals while the chat is out of sight, as React state.
function useArrivals(
  visible: boolean,
): Omit<DockSightValue, 'view'> & { readonly state: ChatArrivalsState } {
  const [state, setState] = useState<ChatArrivalsState>({ unread: 0, newest: null });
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
function useUnreadAnnouncement(unread: number): string {
  const [said, setSaid] = useState('');
  const last = useRef(unread);
  useEffect(() => {
    if (unread === last.current) return;
    last.current = unread;
    const plural = unread === 1 ? '' : 's';
    setSaid(unread === 0 ? '' : `${String(unread)} unread chat message${plural}`);
  }, [unread]);
  return said;
}

function PhoneBar(p: {
  readonly sheet: Disclosure;
  readonly state: ChatArrivalsState;
  readonly field: ReactNode;
}): ReactElement {
  return (
    <>
      <button
        ref={p.sheet.button}
        type="button"
        className="sk-chat-bar"
        aria-expanded={p.sheet.open}
        aria-label={chatBarLabel(p.state.newest, p.state.unread)}
        aria-controls={p.sheet.panelId}
        data-testid="chat-bar"
        onClick={p.sheet.toggle}
      >
        <ChatBarLine newest={p.state.newest} />
        {p.state.unread === 0 ? null : (
          <span className="sk-chat-bar-badge" data-testid="chat-unread">
            {p.state.unread}
            <span className="sk-visually-hidden"> unread</span>
          </span>
        )}
      </button>
      {p.field}
    </>
  );
}

function Body(p: {
  readonly sheet: Disclosure;
  readonly phone: boolean;
  readonly element: RefObject<HTMLDivElement | null>;
  readonly children: ReactNode;
}): ReactElement {
  // The phone's sheet takes the focus when it opens; Close and Escape give it back to the chat
  // bar (../useDisclosure). WCAG 2.4.3, audit 2026-11-22 B7 finding 6 (DECISIONS K29). Only the
  // opening itself moves it, never a resize into the phone layout with the sheet already open
  // (v0.10.0 security pass, finding 4).
  const closeButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(p.sheet.open);
  useEffect(() => {
    if (p.phone && p.sheet.open && !wasOpen.current) closeButton.current?.focus();
    wasOpen.current = p.sheet.open;
  }, [p.phone, p.sheet.open]);
  // The open sheet's least height counts what the game puts in it, from its first paint.
  useLayoutEffect(() => {
    const sheet = p.element.current;
    return p.phone && p.sheet.open && sheet !== null ? watchSheetLeast(sheet) : undefined;
  }, [p.phone, p.sheet.open, p.element]);
  return (
    <div
      ref={p.element}
      id={p.sheet.panelId}
      className="sk-chat-dock-body"
      role={p.phone ? 'dialog' : undefined}
      aria-label={p.phone ? 'Chat' : undefined}
      hidden={p.phone && !p.sheet.open}
    >
      {p.phone ? (
        <header className="sk-chat-dock-head">
          <h2>Chat</h2>
          <button
            ref={closeButton}
            type="button"
            className="sk-chat-dock-close"
            onClick={p.sheet.close}
          >
            Close
          </button>
        </header>
      ) : null}
      {p.children}
    </div>
  );
}

// The first thing in the strip a person can type into or press: the website's frame, or a
// game's own field.
const FIRST_FOCUSABLE = 'iframe, input, textarea, select, button, a[href], [tabindex]';

// Tells a game's `useOpenDockChat` what opening the chat means here (./dockHandOver): the sheet
// on a phone (it takes the focus itself), the focus into the always visible strip on a desktop.
function useHandOver(
  phone: boolean,
  sheet: Disclosure,
  body: RefObject<HTMLDivElement | null>,
): void {
  const slot = useContext(DockHandOver);
  const { show } = sheet;
  useEffect(() => {
    if (slot === null) return undefined;
    slot.current = (): void => {
      if (phone) {
        show();
        return;
      }
      // `focus` scrolls the strip into view itself.
      body.current?.querySelector<HTMLElement>(FIRST_FOCUSABLE)?.focus();
    };
    return () => {
      slot.current = null;
    };
  }, [slot, phone, show, body]);
}

// The slot's content: the shared call's view where the game asks for it, else the linked call's.
function DockCall(p: { readonly phone: boolean; readonly dock: ChatDockProps }): ReactElement {
  const { callId, callPath, onSharedCall } = p.dock;
  const path = callPath === undefined ? {} : { callPath };
  return onSharedCall === undefined ? (
    <CallSlotBox callId={callId} phone={p.phone} {...path} />
  ) : (
    <SharedCallSlot phone={p.phone} onCall={onSharedCall} {...path} />
  );
}

export function ChatDock(p: ChatDockProps): ReactElement {
  useViewMarks();
  const sheet = useDisclosure();
  const body = useRef<HTMLDivElement>(null);
  useHandOver(p.phone, sheet, body);
  const sight = useArrivals(!p.phone || sheet.open);
  const announced = useUnreadAnnouncement(sight.state.unread);
  const { onUnread } = p;
  const unread = sight.state.unread;
  useEffect(() => {
    onUnread?.(unread);
  }, [onUnread, unread]);
  const value = useMemo<DockSightValue>(
    () => ({
      visible: sight.visible,
      // Open only as the phone's sheet: a desktop's chat is always the strip.
      view: p.phone && sight.visible ? 'open' : 'strip',
      arrivals: sight.arrivals,
    }),
    [sight.visible, sight.arrivals, p.phone],
  );
  return (
    <DockSight.Provider value={value}>
      <section
        className="sk-chat-dock"
        aria-label="Chat"
        data-sk-view={p.phone ? 'phone' : 'desktop'}
        data-sk-bar={p.bar}
        data-sk-open={sheet.open}
        data-testid="chat-dock"
        onKeyDown={sheet.onKeyDown}
      >
        {/* In the page from the first render, empty, so its later changes are announced. */}
        <p
          className="sk-visually-hidden"
          role="status"
          aria-live="polite"
          data-testid="chat-announce"
        >
          {announced}
        </p>
        <div className="sk-chat-dock-row">
          {p.phone ? (
            <PhoneBar
              sheet={sheet}
              state={sight.state}
              field={p.bar === 'field' ? (p.field ?? null) : null}
            />
          ) : null}
          <Body sheet={sheet} phone={p.phone} element={body}>
            {p.chat}
          </Body>
        </div>
        {/* One place in both layouts, so the call view is never remounted; the style puts it at the
            strip's right end on a desktop and above the bar on a phone (v0.47.0). */}
        <DockCall phone={p.phone} dock={p} />
      </section>
    </DockSight.Provider>
  );
}
