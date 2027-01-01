// @vitest-environment jsdom
/**
 * @file   src/dockStrip.test.tsx
 * @brief  A game's own height for the docked chat strip: 100 to 190 px (v0.54.0, K142; v0.58.0, K159).
 *
 * Responsibility: `dockStripHeight` answers `--sk-dock-strip-height` at every window height (100 to 190, a bad
 *                 value as unset), else 100 in a short window, else 190, and reads another element's token (a screen
 *                 of its own). `callSlot`'s low form takes the number as `stripHeight` (clamped). (css/dock.css
 *                 clamps the same token to the same bounds: tests/call-css.test.ts.)
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { CALL_SLOT, callSlot, clampStrip } from './callSlot.js';
import { DOCK_STRIP, dockStripHeight } from './dockStrip.js';

afterEach(() => {
  document.documentElement.style.removeProperty('--sk-dock-strip-height');
});

describe('DOCK_STRIP', () => {
  it('names the limits of the strip: the bounds `clampStrip` keeps and the stylesheet clamps to', () => {
    expect(DOCK_STRIP).toEqual({ least: 100, full: 190 });
    expect([DOCK_STRIP.least - 1, DOCK_STRIP.full + 1].map(clampStrip)).toEqual([100, 190]);
    expect(DOCK_STRIP.least).toBe(CALL_SLOT.lowHeight);
    expect(DOCK_STRIP.full).toBe(CALL_SLOT.height);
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

  it('counts a value that is not in px as unset', () => {
    strip('wide');
    expect(dockStripHeight(950)).toBe(190);
    expect(dockStripHeight(700)).toBe(100);
  });

  it('reads the element it is given, so a screen sets its own', () => {
    const screen = document.createElement('div');
    strip('140px', screen);
    document.body.append(screen);
    expect(dockStripHeight(950, screen)).toBe(140);
    expect(dockStripHeight(950)).toBe(190);
    screen.remove();
  });
});
