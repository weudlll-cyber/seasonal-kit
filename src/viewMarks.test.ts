// @vitest-environment jsdom
/**
 * @file   src/viewMarks.test.ts
 * @brief  The kit's one decision for every shared switch point, in root-font steps (K167).
 *
 * Responsibility: at a 16 px root font the view and every mark are what v0.58.0 gave at the kit's
 *                 check sizes; at 32 px a 1280 × 720 window is a phone; each switch point flips at
 *                 its rem value; the marks follow a resize and an `sk-root-font` event and go with
 *                 the last watcher.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  readView,
  rootFontPx,
  SWITCH_REM,
  viewHeightPx,
  viewWidthPx,
  watchView,
} from './viewMarks.js';

const on = (width: number, height: number, root = 16): string[] =>
  Object.entries(readView(width, height, root).marks)
    .filter(([, set]) => set)
    .map(([name]) => name);

describe('readView at a 16 px root font (as v0.58.0)', () => {
  it('desktop and phone at the check sizes', () => {
    expect(readView(1280, 720, 16).view).toBe('desktop');
    expect(readView(1024, 600, 16).view).toBe('desktop');
    expect(readView(900, 700, 16).view).toBe('desktop');
    expect(readView(899, 700, 16).view).toBe('phone');
    expect(readView(390, 844, 16).view).toBe('phone');
    // Wide but in portrait, and a square: a phone, as the media query had it.
    expect(readView(1000, 1200, 16).view).toBe('phone');
    expect(readView(1000, 1000, 16).view).toBe('phone');
  });

  it('every mark flips at its px value of before', () => {
    const at = (width: number, mark: string): boolean => on(width, 900).includes(mark);
    expect([at(641, 'data-sk-under-640'), at(640, 'data-sk-under-640')]).toEqual([false, true]);
    expect([at(601, 'data-sk-under-600'), at(600, 'data-sk-under-600')]).toEqual([false, true]);
    expect([at(401, 'data-sk-under-400'), at(400, 'data-sk-under-400')]).toEqual([false, true]);
    expect([at(360, 'data-sk-under-360'), at(359, 'data-sk-under-360')]).toEqual([false, true]);
    expect([at(899, 'data-sk-two-columns'), at(900, 'data-sk-two-columns')]).toEqual([false, true]);
    expect([at(1599, 'data-sk-signed-in-as'), at(1600, 'data-sk-signed-in-as')]).toEqual([
      false,
      true,
    ]);
    const high = (height: number, mark: string): boolean => on(1280, height).includes(mark);
    expect([high(760, 'data-sk-low-strip'), high(759, 'data-sk-low-strip')]).toEqual([false, true]);
    expect([high(641, 'data-sk-low-sheet'), high(640, 'data-sk-low-sheet')]).toEqual([false, true]);
  });

  it('names its switch points in rem', () => {
    expect(SWITCH_REM.phoneWidth * 16).toBe(900);
    expect(SWITCH_REM.lowStrip * 16).toBe(760);
  });
});

describe('readView at a larger root font', () => {
  it('a 1280 × 720 window at 32 px is a phone with the low strip and sheet', () => {
    const reading = readView(1280, 720, 32);
    expect(reading.view).toBe('phone');
    // 40 rem wide and 22.5 rem high: the 640 step, the low strip and the low sheet.
    expect(on(1280, 720, 32)).toEqual([
      'data-sk-under-640',
      'data-sk-low-strip',
      'data-sk-low-sheet',
      'data-sk-large-text',
    ]);
  });

  it('marks large text from a root font over 16 px, not at 16 or under', () => {
    const large = (root: number): boolean => on(1280, 720, root).includes('data-sk-large-text');
    expect([large(15), large(16), large(16.5), large(32)]).toEqual([false, false, true, true]);
  });

  it('each point flips at its rem value, at any root font', () => {
    const root = 24;
    const wide = (rem: number): number => rem * root;
    expect(readView(wide(56.25), 500, root).view).toBe('desktop');
    expect(readView(wide(56.25) - 1, 500, root).view).toBe('phone');
    expect(on(wide(40), 900, root)).toContain('data-sk-under-640');
    expect(on(wide(40) + 1, 900, root)).not.toContain('data-sk-under-640');
    expect(on(wide(100), 900, root)).toContain('data-sk-signed-in-as');
    // The low strip is a height: one px under 47.5 rem high marks it, 47.5 rem does not.
    expect(on(1280, wide(47.5) - 1, root)).toContain('data-sk-low-strip');
    expect(on(1280, wide(47.5), root)).not.toContain('data-sk-low-strip');
  });
});

describe('the root font and the window', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute('style');
  });

  it('reads the root font, 16 where it has none', () => {
    expect(rootFontPx()).toBe(16);
    document.documentElement.style.fontSize = '32px';
    expect(rootFontPx()).toBe(32);
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    expect([viewWidthPx(), viewHeightPx()]).toEqual([640, 360]);
  });

  it('marks <html>, follows a resize and an sk-root-font event, and goes with the last watcher', () => {
    const html = document.documentElement;
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    const heard: string[] = [];
    const stop = watchView((view) => heard.push(view));
    const other = watchView();
    expect(html.getAttribute('data-sk-view')).toBe('desktop');
    expect(html.hasAttribute('data-sk-low-strip')).toBe(true);
    expect(html.hasAttribute('data-sk-under-640')).toBe(false);
    // A root font set on the page, as the sweep and sk-compare do.
    html.style.fontSize = '32px';
    document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: 32 } }));
    expect(html.getAttribute('data-sk-view')).toBe('phone');
    expect(html.hasAttribute('data-sk-low-sheet')).toBe(true);
    html.style.fontSize = '16px';
    window.dispatchEvent(new Event('resize'));
    expect(html.getAttribute('data-sk-view')).toBe('desktop');
    expect(heard.at(-1)).toBe('desktop');
    stop();
    expect(html.getAttribute('data-sk-view')).toBe('desktop');
    other();
    expect(html.hasAttribute('data-sk-view')).toBe(false);
    expect(html.hasAttribute('data-sk-low-strip')).toBe(false);
    // Nothing listens any more.
    html.style.fontSize = '32px';
    document.dispatchEvent(new CustomEvent('sk-root-font'));
    expect(html.hasAttribute('data-sk-view')).toBe(false);
  });
});

describe('the root font gauge', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('style');
  });

  it('hears a root font set by the browser through a 1 rem gauge, and removes the gauge', () => {
    const html = document.documentElement;
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    let deliver: () => void = () => undefined;
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(run: () => void) {
          deliver = run;
        }
        observe(): void {}
        disconnect = disconnect;
      },
    );
    let rem = 16;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ width: rem }) as DOMRect,
    );
    const stop = watchView();
    expect(html.getAttribute('data-sk-view')).toBe('desktop');
    // The first delivery only reports the start: the width is the same.
    deliver();
    expect(html.getAttribute('data-sk-view')).toBe('desktop');
    // A new browser font setting: the gauge is wider and the root font follows.
    html.style.fontSize = '32px';
    rem = 32;
    deliver();
    expect(html.getAttribute('data-sk-view')).toBe('phone');
    stop();
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(document.querySelector('span[aria-hidden]')).toBeNull();
  });
});

describe('what the listeners hear', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute('style');
  });

  it('is every resize, told whether the view or a mark changed by it; a late listener hears at once', () => {
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    const first = vi.fn();
    const stop = watchView(first);
    expect(first).toHaveBeenLastCalledWith('desktop', true);
    // A resize that changes neither the view nor a mark (a scroll bar came): heard, as no change.
    vi.stubGlobal('innerWidth', 1270);
    window.dispatchEvent(new Event('resize'));
    expect(first).toHaveBeenCalledTimes(2);
    expect(first).toHaveBeenLastCalledWith('desktop', false);
    // A mark flips: the height falls under the low strip's step.
    vi.stubGlobal('innerHeight', 500);
    window.dispatchEvent(new Event('resize'));
    expect(first).toHaveBeenLastCalledWith('desktop', true);
    // A listener that comes later hears the view at once.
    const late = vi.fn();
    const stopLate = watchView(late);
    expect(late).toHaveBeenCalledWith('desktop', false);
    stopLate();
    stop();
  });
});
