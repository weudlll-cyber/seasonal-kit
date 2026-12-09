// @vitest-environment jsdom
/**
 * @file   src/react/chatView.test.tsx
 * @brief  What the docked chat tells the website's chat frame about its view (K160, v0.58.0).
 *
 * Responsibility: in a desktop dock the frame is told `strip` (with the visibility), as soon as its
 *                 `ready` asks, since a desktop's chat is always the strip; on a phone the closed
 *                 bar is `strip` and the open sheet `open` (the changes themselves are tested in
 *                 ./dock.test.tsx). The frame's window records its posts.
 * Depends on:     vitest, jsdom, @testing-library/react, ../../tests/frame
 * Source:         new in the kit.
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { deliver } from '../../tests/frame.js';
import { ChatDock } from './ChatDock.js';
import { WebsiteChatFrame } from './WebsiteChatFrame.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the website chat frame in a desktop dock', () => {
  it('tells the frame its view is the strip, when its ready asks', () => {
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    render(
      <ChatDock chat={<WebsiteChatFrame room="bingo" />} phone={false} bar="line" callId={null} />,
    );
    const frame = screen.getByTestId<HTMLIFrameElement>('chat-frame');
    const post = vi.fn();
    if (frame.contentWindow !== null) frame.contentWindow.postMessage = post;
    // A frame that loaded has not heard them yet: its ready asks for both again.
    act(() => {
      deliver(frame.contentWindow, {
        source: 'seasonal-chat',
        type: 'ready',
        room: 'bingo',
        signedIn: true,
      });
    });
    const sent: unknown[] = post.mock.calls.map((call: unknown[]) => call[0]);
    expect(sent).toEqual([
      { type: 'visible', visible: true, source: 'seasonal-chat-host' },
      { type: 'view', view: 'strip', source: 'seasonal-chat-host' },
    ]);
  });
});
