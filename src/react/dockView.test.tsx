// @vitest-environment jsdom
/**
 * @file   src/react/dockView.test.tsx
 * @brief  `useDockView` marks the page's root: `data-sk-view="desktop|phone"` (v0.58.0).
 *
 * Responsibility: the mark follows the view on a resize, stays while any component reads the view
 *                 and goes when the last one is gone, so a game's CSS can ask for the layout with no
 *                 switch point of its own.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useDockView } from './dockSight.js';

function Reader(): null {
  useDockView();
  return null;
}

const mark = (): string | null => document.documentElement.getAttribute('data-sk-view');

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useDockView marks <html>', () => {
  it('says the view, and follows a resize', () => {
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    render(<Reader />);
    expect(mark()).toBe('desktop');
    vi.stubGlobal('innerWidth', 390);
    vi.stubGlobal('innerHeight', 844);
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(mark()).toBe('phone');
  });

  it('is a phone at a 32 px root font in 1280 × 720, and back at 16 (K167)', () => {
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    let seen = '';
    function Shown(): null {
      seen = useDockView();
      return null;
    }
    render(<Shown />);
    expect(seen).toBe('desktop');
    document.documentElement.style.fontSize = '32px';
    act(() => {
      document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: 32 } }));
    });
    expect(seen).toBe('phone');
    expect(mark()).toBe('phone');
    expect(document.documentElement.hasAttribute('data-sk-under-640')).toBe(true);
    document.documentElement.style.fontSize = '16px';
    act(() => {
      document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: 16 } }));
    });
    expect(seen).toBe('desktop');
    document.documentElement.removeAttribute('style');
  });

  it('stays while any reader is mounted and goes with the last', () => {
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    const one = render(<Reader />);
    const two = render(<Reader />);
    one.unmount();
    expect(mark()).toBe('desktop');
    two.unmount();
    expect(mark()).toBeNull();
  });
});
