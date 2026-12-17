// @vitest-environment jsdom
/**
 * @file   src/react/dockNeed.test.tsx
 * @brief  The room the docked screen says its dock needs (v0.64.2).
 *
 * Responsibility: `DockedScreen` publishes the dock's height as `--sk-dock-need` on the screen and keeps
 *                 it as the dock changes; an open sheet that takes its room in the flow counts only by
 *                 its least height; it lets go on unmount and without a chat.
 * Source:         new in the kit (Mini Games' 37 px screen with a 108 px dock, 2026-12-15).
 * Depends on:     vitest, jsdom, @testing-library/react
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DockedScreen } from './DockedScreen.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const need = (): string =>
  screen.getByTestId('docked-screen').style.getPropertyValue('--sk-dock-need');

// A resize observer the test fires by hand, and boxes of the heights given.
function observed(heights: { dock: number; sheet?: number }): {
  fire: () => void;
  heights: typeof heights;
} {
  const notify: Array<(reported: unknown[]) => void> = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: (reported: unknown[]) => void) {
        notify.push(callback);
      }
      observe(): void {}
      disconnect(): void {}
    },
  );
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const height = this.classList.contains('sk-chat-dock-body')
      ? (heights.sheet ?? 0)
      : this.classList.contains('sk-chat-dock')
        ? heights.dock
        : 0;
    return new DOMRect(0, 0, 100, height);
  });
  return {
    fire: () => {
      for (const call of notify) call([]);
    },
    heights,
  };
}

// Computed styles the test sets for the sheet and the screen; every other box keeps its own.
function styled(boxes: { sheet: Record<string, string>; screen?: Record<string, string> }): void {
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => {
    if (element.classList.contains('sk-chat-dock-body')) {
      return boxes.sheet as unknown as CSSStyleDeclaration;
    }
    if (boxes.screen && element.classList.contains('sk-docked')) {
      return boxes.screen as unknown as CSSStyleDeclaration;
    }
    return real(element);
  });
}

const screenWith = (): void => {
  render(
    <DockedScreen chat={<p>chat</p>} bar="line" callId={null}>
      <p>round</p>
    </DockedScreen>,
  );
};

describe('--sk-dock-need on the docked screen', () => {
  it('is the dock’s height, and follows it', async () => {
    const watch = observed({ dock: 107.2 });
    screenWith();
    expect(need()).toBe('108px');
    watch.heights.dock = 60;
    watch.fire();
    // Written a frame later, not inside the observer's delivery.
    expect(need()).toBe('108px');
    await new Promise((done) => requestAnimationFrame(done));
    expect(need()).toBe('60px');
  });

  it('counts an open sheet in the flow by its least height only', () => {
    observed({ dock: 300, sheet: 200 });
    styled({ sheet: { position: 'static', minHeight: '104px' } });
    screenWith();
    // The dock without what the sheet can give back: 300 - (200 - 104).
    expect(need()).toBe('204px');
  });

  it('counts the whole dock where its sheet is laid over the screen, not in the flow', () => {
    observed({ dock: 300, sheet: 200 });
    styled({ sheet: { position: 'absolute', minHeight: '104px' } });
    screenWith();
    expect(need()).toBe('300px');
  });

  it.each([
    ['content-box', '222px'],
    ['border-box', '200px'],
  ])('keeps the padding and border of a %s sheet out of what it gives back', (sizing, want) => {
    observed({ dock: 300, sheet: 200 });
    styled({
      sheet: {
        position: 'static',
        minHeight: '100px',
        boxSizing: sizing,
        paddingTop: '10px',
        paddingBottom: '10px',
        borderTopWidth: '1px',
        borderBottomWidth: '1px',
      },
      screen: { boxSizing: 'border-box', paddingTop: '0px', paddingBottom: '0px' },
    });
    screenWith();
    expect(need()).toBe(want);
  });
});

describe('--sk-dock-need: letting go, and what else it counts', () => {
  it('lets go on unmount, and is not set without a chat', () => {
    observed({ dock: 100 });
    const { unmount } = render(<DockedScreen withoutChat>round</DockedScreen>);
    expect(screen.getByTestId('docked-screen').style.getPropertyValue('--sk-dock-need')).toBe('');
    unmount();
    screenWith();
    const box = screen.getByTestId('docked-screen');
    cleanup();
    expect(box.style.getPropertyValue('--sk-dock-need')).toBe('');
  });

  it('counts the dock’s margins and the floor the content keeps, and a part that grows inside it', async () => {
    const watch = observed({ dock: 100 });
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => {
      if (element.classList.contains('sk-docked-main'))
        return { minHeight: '88px', boxSizing: 'border-box' } as CSSStyleDeclaration;
      if (element.classList.contains('sk-chat-dock'))
        return { marginBottom: '10px' } as CSSStyleDeclaration;
      return real(element);
    });
    screenWith();
    expect(need()).toBe('198px');
    // The dock keeps its box while what it holds grows: its scroll height says it.
    const dock = document.querySelector('.sk-chat-dock') as HTMLElement;
    Object.defineProperty(dock, 'scrollHeight', { value: 130, configurable: true });
    dock.querySelector('.sk-chat-dock-row')?.append(document.createElement('p'));
    await new Promise((done) => setTimeout(done, 50));
    watch.fire();
    await new Promise((done) => setTimeout(done, 50));
    expect(need()).toBe('228px');
  });

  it('never makes the screen higher than what is seen for the content kept above the dock', () => {
    observed({ dock: 300 });
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) =>
      element.classList.contains('sk-docked-main')
        ? ({ minHeight: '88px', boxSizing: 'border-box' } as CSSStyleDeclaration)
        : real(element),
    );
    // What an on-screen keyboard leaves: 367 px of 667.
    document.documentElement.style.setProperty('--sk-visible-height', '367px');
    screenWith();
    expect(need()).toBe('367px');
    document.documentElement.style.removeProperty('--sk-visible-height');
  });
});
