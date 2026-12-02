// @vitest-environment jsdom
/**
 * @file   src/react/callKept.test.tsx
 * @brief  The call view is kept across a change of theme and of layout (v0.47.0, BACKLOG 74).
 *
 * Responsibility: a change of the page's theme leaves the frame's address and element as they are
 *                 and sends the view the `theme` message (to its origin, checked fields only), in
 *                 the shared slot and in the linked call's frame; a call id that changes later
 *                 names the theme the view was last told; and a change between the desktop and
 *                 the phone layout of the docked chat keeps the very same frame element, for the
 *                 shared call and for a linked one, so a listener keeps the sound. The real
 *                 frame in a browser: showcase/dock-call.spec.ts.
 * Depends on:     vitest, @testing-library/react
 * Source:         new in the kit.
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CallFrame } from './CallFrame.js';
import { ChatDock } from './ChatDock.js';
import { SharedCallSlot } from './SharedCall.js';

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
  it('is sent to the shared view and does not load it anew', async () => {
    const onCall = vi.fn();
    const view = render(<SharedCallSlot phone={false} onCall={onCall} />);
    const frame = screen.getByTestId<HTMLIFrameElement>('shared-call-frame');
    const posted = recording(frame);
    await themed('dark');
    expect(screen.getByTestId('shared-call-frame')).toBe(frame);
    expect(frame.getAttribute('src')).toBe('/embed/call/shared?theme=auto');
    // A later render for another reason (a layout change) leaves the address alone, too.
    view.rerender(<SharedCallSlot phone onCall={onCall} />);
    expect(frame.getAttribute('src')).toBe('/embed/call/shared?theme=auto');
    expect(posted).toContainEqual({ type: 'theme', theme: 'dark', source: 'seasonal-call-host' });
    // The same theme again sends nothing more.
    posted.length = 0;
    await themed('dark');
    expect(posted).toEqual([]);
  });

  it('is sent to a linked call’s view, and a later call opens in the theme it was told', async () => {
    const props = { onCollapsed: vi.fn(), onEnded: vi.fn() };
    const view = render(<CallFrame callId={7} {...props} />);
    const frame = screen.getByTestId<HTMLIFrameElement>('call-frame');
    const posted = recording(frame);
    await themed('dark');
    expect(frame.getAttribute('src')).toBe('/embed/call/7?theme=auto');
    expect(posted).toContainEqual({ type: 'theme', theme: 'dark', source: 'seasonal-call-host' });
    view.rerender(<CallFrame callId={8} {...props} />);
    expect(screen.getByTestId('call-frame').getAttribute('src')).toBe('/embed/call/8?theme=dark');
  });
});

describe('a change between the desktop and the phone layout', () => {
  it('keeps the shared view’s frame element', () => {
    const onCall = vi.fn();
    const dock = (phone: boolean) => (
      <ChatDock chat={null} bar="line" callId={null} phone={phone} onSharedCall={onCall} />
    );
    const view = render(dock(false));
    const frame = screen.getByTestId('shared-call-frame');
    view.rerender(dock(true));
    expect(screen.getByTestId('shared-call-frame')).toBe(frame);
    view.rerender(dock(false));
    expect(screen.getByTestId('shared-call-frame')).toBe(frame);
  });

  it('keeps a linked call’s frame element', () => {
    const dock = (phone: boolean) => <ChatDock chat={null} bar="line" callId={5} phone={phone} />;
    const view = render(dock(false));
    const frame = screen.getByTestId('call-frame');
    view.rerender(dock(true));
    expect(screen.getByTestId('call-frame')).toBe(frame);
  });
});
