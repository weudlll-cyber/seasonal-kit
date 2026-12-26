// @vitest-environment jsdom
/**
 * @file   src/react/dockRequests.test.tsx
 * @brief  Two requests of the games to the docked chat: the unread count for the bar, and a chat frame
 *         from this PC's dev server (v0.11.0).
 *
 * Responsibility: `ChatDock`'s `onUnread` hears each new count. `OriginChatFrame` frames a loopback
 *                 origin's embed page and renders nothing for any other origin, so no production origin
 *                 is framed. Plain DOM queries: role queries are slow in jsdom under load.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         the first and last of the three tests of casesRequests.test.tsx (seasonal-cases
 *                 docs/BACKLOG.md 23, 24 at cc75504); the toggle's is in ./barControls.test.tsx.
 */
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChatDock } from './ChatDock.js';
import { useDockArrivals } from './dockSight.js';
import { OriginChatFrame } from './WebsiteChatFrame.js';

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the unread count for the bar', () => {
  it('hands each new count to the game', () => {
    const onUnread = vi.fn();
    const room: { arrivals: ReturnType<typeof useDockArrivals> } = { arrivals: null };
    function Listening() {
      room.arrivals = useDockArrivals();
      return <p>room</p>;
    }
    render(<ChatDock chat={<Listening />} phone bar="line" callId={null} onUnread={onUnread} />);
    expect(onUnread).toHaveBeenLastCalledWith(0);
    act(() => room.arrivals?.arrived({ author: 'Ana', text: 'gg' }));
    expect(onUnread).toHaveBeenLastCalledWith(1);
  });
});

describe('the chat frame from this PC’s dev server', () => {
  it('frames a loopback origin’s embed page', () => {
    for (const origin of [
      'http://localhost:5380',
      'https://127.0.0.1:5380/',
      'http://[::1]:5380',
    ]) {
      const { container, unmount } = render(<OriginChatFrame origin={origin} room="demo" />);
      const src = container.querySelector('iframe')?.getAttribute('src') ?? '';
      expect(new URL(src).origin).toBe(new URL(origin).origin);
      expect(src).toContain('/embed/chat?room=demo&theme=');
      unmount();
    }
  });

  it('renders nothing for any origin not on this PC, or not an origin at all', () => {
    for (const origin of [
      'https://seasonal.example',
      'https://localhost.seasonal.example',
      'http://localhost:5380/embed',
      'file://localhost/',
      'not a url',
    ]) {
      const { container, unmount } = render(<OriginChatFrame origin={origin} room="demo" />);
      expect(container.querySelector('iframe')).toBeNull();
      unmount();
    }
  });
});
