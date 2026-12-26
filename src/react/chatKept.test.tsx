// @vitest-environment jsdom
/**
 * @file   src/react/chatKept.test.tsx
 * @brief  The chat frame is kept across a change of theme (owner decision of 2026-12-26, audit 07-6).
 *
 * Responsibility: a change of the page's theme leaves the chat frame's address and element as they
 *                 are and sends the chat the `theme` message (to its origin, checked fields only),
 *                 as the call view's frame does (./callKept.test); outside a dock that is the only
 *                 message the frame is sent; a room that changes later names the theme the chat
 *                 was last told. The real frame in a browser: showcase/dock-call.spec.ts.
 * Depends on:     vitest, @testing-library/react
 * Source:         new in the kit.
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { OriginChatFrame, WebsiteChatFrame } from './WebsiteChatFrame.js';

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-theme');
});

// Records what the page posts to a frame's window.
function recording(frame: HTMLIFrameElement): unknown[] {
  const posted: unknown[] = [];
  const own = frame.contentWindow;
  if (own) own.postMessage = ((m: unknown) => posted.push(m)) as typeof own.postMessage;
  return posted;
}

const themed = async (theme: string): Promise<void> => {
  document.documentElement.setAttribute('data-theme', theme);
  await act(() => Promise.resolve());
};

describe('a change of theme', () => {
  it('is sent to the chat, which is not loaded anew, and is all a frame outside a dock is sent', async () => {
    const view = render(<WebsiteChatFrame room="bingo" />);
    const frame = screen.getByTestId<HTMLIFrameElement>('chat-frame');
    const posted = recording(frame);
    await themed('dark');
    expect(screen.getByTestId('chat-frame')).toBe(frame);
    expect(frame.getAttribute('src')).toBe('/embed/chat?room=bingo&theme=auto');
    expect(posted).toEqual([{ type: 'theme', theme: 'dark', source: 'seasonal-chat-host' }]);
    // The same theme again, and a render for another reason, send nothing more.
    posted.length = 0;
    await themed('dark');
    view.rerender(<WebsiteChatFrame room="bingo" className="other" />);
    expect(posted).toEqual([]);
    expect(frame.getAttribute('src')).toBe('/embed/chat?room=bingo&theme=auto');
  });

  it('is sent to the development chat, and a later room opens in the theme it was told', async () => {
    const origin = 'http://localhost:5380';
    const view = render(<OriginChatFrame origin={origin} room="cases" />);
    const frame = screen.getByTestId<HTMLIFrameElement>('chat-frame');
    const posted = recording(frame);
    await themed('dark');
    expect(frame.getAttribute('src')).toBe(`${origin}/embed/chat?room=cases&theme=auto`);
    expect(posted).toEqual([{ type: 'theme', theme: 'dark', source: 'seasonal-chat-host' }]);
    view.rerender(<OriginChatFrame origin={origin} room="bingo" />);
    expect(screen.getByTestId('chat-frame').getAttribute('src')).toBe(
      `${origin}/embed/chat?room=bingo&theme=dark`,
    );
  });
});
