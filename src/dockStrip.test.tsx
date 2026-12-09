// @vitest-environment jsdom
/**
 * @file   src/dockStrip.test.tsx
 * @brief  A game's own height for the docked chat strip in a short window: 100 to 190 px, unset 100
 *         (v0.54.0, K142).
 *
 * Responsibility: since v0.58.0 `dockStripHeight` answers `--sk-dock-strip-height` at every window
 *                 height (100 to 190, a bad value as unset), else the deprecated token in a short
 *                 window, else 190; `useDockReserve` follows it and reads another element's token
 *                 (a screen of its own). `lowStripHeight` reads `--sk-dock-low-height` in px and keeps it between 100 and
 *                 190; unset, not in px or not a number it is 100. `callSlot`'s low form takes it as
 *                 `stripHeight` (clamped), and `useDockReserve` in a short window answers it, in a
 *                 tall window still 190, on a phone 0. (css/dock.css clamps the same token to the
 *                 same bounds: tests/call-css.test.ts.)
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CALL_SLOT, callSlot, clampStrip } from './callSlot.js';
import { dockStripHeight, lowStripHeight } from './dockStrip.js';
import { useDockReserve } from './react/useDockReserve.js';

const set = (value: string): void => {
  document.documentElement.style.setProperty('--sk-dock-low-height', value);
};

afterEach(() => {
  document.documentElement.style.removeProperty('--sk-dock-low-height');
  document.documentElement.style.removeProperty('--sk-dock-strip-height');
  vi.unstubAllGlobals();
});

describe('lowStripHeight', () => {
  it('is 100 unset, and what a game sets from 100 to 190', () => {
    expect(lowStripHeight()).toBe(100);
    for (const px of [100, 150, 190]) {
      set(`${String(px)}px`);
      expect(lowStripHeight()).toBe(px);
    }
  });

  it('keeps a value outside 100 to 190 inside it, and a bad value at 100', () => {
    for (const [value, kept] of [
      ['60px', 100],
      ['0px', 100],
      ['-20px', 100],
      ['300px', 190],
      ['150.5px', 150.5],
      ['10rem', 100],
      ['150', 100],
      ['wide', 100],
    ] as const) {
      set(value);
      expect(lowStripHeight(), value).toBe(kept);
    }
  });

  it('reads the element it is given, so a game may set the token on its docked screen', () => {
    const screen = document.createElement('div');
    screen.style.setProperty('--sk-dock-low-height', '150px');
    document.body.append(screen);
    expect(lowStripHeight(screen)).toBe(150);
    screen.remove();
  });
});

describe('clampStrip', () => {
  it('keeps 100 to 190 and answers 100 for what is no number', () => {
    expect([99, 100, 150, 190, 191].map(clampStrip)).toEqual([100, 100, 150, 190, 190]);
    expect([Number.NaN, Number.POSITIVE_INFINITY].map(clampStrip)).toEqual([100, 100]);
  });
});

describe('the call slot in a short window', () => {
  const low = { callId: 7, phone: false, collapsed: false, windowHeight: 700 };

  it('takes the strip height a game gives it, 100 without', () => {
    expect(callSlot(low)?.height).toBe(100);
    expect(callSlot({ ...low, stripHeight: 150 })?.height).toBe(150);
    expect(callSlot({ ...low, stripHeight: 190 })?.height).toBe(190);
    expect(callSlot({ ...low, stripHeight: 400 })?.height).toBe(190);
    expect(callSlot({ ...low, stripHeight: 20 })?.height).toBe(100);
  });

  it('is unchanged in a tall window, where the strip is 190 whatever was set', () => {
    expect(callSlot({ ...low, windowHeight: 900, stripHeight: 150 })?.height).toBe(
      CALL_SLOT.height,
    );
  });
});

describe('useDockReserve with a strip of its own', () => {
  const reserve = (height: number, width = 1280): number => {
    vi.stubGlobal('innerHeight', height);
    vi.stubGlobal('innerWidth', width);
    return renderHook(() => useDockReserve()).result.current;
  };

  it('is the real strip in a short desktop window, 190 in a tall one, 0 on a phone', () => {
    for (const px of [100, 150, 190]) {
      set(`${String(px)}px`);
      expect(reserve(700)).toBe(px);
      expect(reserve(900)).toBe(190);
    }
    expect(reserve(844, 390)).toBe(0);
  });
});

describe('dockStripHeight, the strip token at every window height (v0.58.0)', () => {
  const strip = (value: string, on: HTMLElement = document.documentElement): void => {
    on.style.setProperty('--sk-dock-strip-height', value);
  };

  it('is 190 in a tall window and 100 in a short one while nothing is set', () => {
    expect([dockStripHeight(950), dockStripHeight(759), dockStripHeight(760)]).toEqual([
      190, 100, 190,
    ]);
  });

  it('is what a game sets, in a tall window too, kept between 100 and 190', () => {
    for (const [value, kept] of [
      ['150px', 150],
      ['100px', 100],
      ['60px', 100],
      ['300px', 190],
    ] as const) {
      strip(value);
      expect(dockStripHeight(950), value).toBe(kept);
      expect(dockStripHeight(700), value).toBe(kept);
    }
  });

  it('counts a value that is not in px as unset, and wins over the deprecated token', () => {
    strip('wide');
    expect(dockStripHeight(950)).toBe(190);
    set('150px');
    expect(dockStripHeight(700)).toBe(150);
    expect(dockStripHeight(950)).toBe(190);
    strip('120px');
    expect(dockStripHeight(700)).toBe(120);
  });

  it('reads the element it is given, so a screen sets its own', () => {
    const screen = document.createElement('div');
    strip('140px', screen);
    document.body.append(screen);
    expect(dockStripHeight(950, screen)).toBe(140);
    expect(dockStripHeight(950)).toBe(190);
    expect(renderHook(() => useDockReserve(screen)).result.current).toBe(140);
    screen.remove();
  });

  it('is what useDockReserve answers at 950 px high, and 0 on a phone', () => {
    strip('130px');
    vi.stubGlobal('innerHeight', 950);
    vi.stubGlobal('innerWidth', 1280);
    expect(renderHook(() => useDockReserve()).result.current).toBe(130);
    vi.stubGlobal('innerWidth', 390);
    expect(renderHook(() => useDockReserve()).result.current).toBe(0);
  });
});
