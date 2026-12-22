// @vitest-environment jsdom
/**
 * @file   src/foldWatch.test.ts
 * @brief  What tells the fold a user scrolls the box, and what calls for another pass (v0.64.4, v0.67.0).
 *
 * Responsibility: `watchUser` hears a wheel, a touch that moves, a key that scrolls and a press on the box's own
 *                 scrollbar, and stops; `watchChanges` calls `soon` for a size or content change, `now` for a new
 *                 `data-sk-scrolls`, nothing while frozen, and stops.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { watchChanges, watchUser } from './foldWatch.js';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

function boxOf(): HTMLElement {
  const box = document.createElement('div');
  box.innerHTML = '<p>a</p>';
  document.body.append(box);
  return box;
}

describe('watchUser', () => {
  it('hears a wheel, a touch, a scrolling key and a press on the scrollbar', () => {
    const box = boxOf();
    const used = vi.fn();
    const stop = watchUser(box, used);
    box.dispatchEvent(new Event('wheel'));
    box.dispatchEvent(new Event('touchmove'));
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown' }));
    expect(used).toHaveBeenCalledTimes(3);
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(used).toHaveBeenCalledTimes(3);
    // jsdom lays nothing out: the box's right edge is 0, so a press at 5 is on its scrollbar, one at -5 is not.
    box.dispatchEvent(new MouseEvent('pointerdown', { clientX: 5 }));
    expect(used).toHaveBeenCalledTimes(4);
    box.dispatchEvent(new MouseEvent('pointerdown', { clientX: -5 }));
    expect(used).toHaveBeenCalledTimes(4);
    box.firstElementChild?.dispatchEvent(
      new MouseEvent('pointerdown', { clientX: 5, bubbles: true }),
    );
    expect(used).toHaveBeenCalledTimes(4);
    stop();
    box.dispatchEvent(new Event('wheel'));
    expect(used).toHaveBeenCalledTimes(4);
  });
});

let report: (entries: Array<{ target: Element }>) => void = () => undefined;
class Sizes {
  constructor(callback: typeof report) {
    report = callback;
  }
  observe(): void {}
  disconnect(): void {}
}

function calls(frozen = false, left = 0) {
  return {
    left: () => left,
    frozen: () => frozen,
    thaw: vi.fn(),
    soon: vi.fn(),
    now: vi.fn(),
    hold: vi.fn(),
  };
}

describe('watchChanges, sizes', () => {
  it('asks for a pass after a size change, thawing where the box itself changed', () => {
    vi.stubGlobal('ResizeObserver', Sizes);
    const box = boxOf();
    const c = calls(false, 7);
    const stop = watchChanges(box, c);
    report([{ target: box }]);
    expect([c.thaw.mock.calls.length, c.hold.mock.calls.length, c.soon.mock.calls.length]).toEqual([
      1, 1, 1,
    ]);
    report([{ target: box.firstElementChild as Element }]);
    expect(c.thaw).toHaveBeenCalledTimes(1);
    expect(c.soon).toHaveBeenCalledTimes(2);
    stop();
  });

  it('leaves a size the last pass gave, and a frozen box, alone', () => {
    vi.stubGlobal('ResizeObserver', Sizes);
    const box = boxOf();
    const same = calls(false, box.offsetHeight);
    watchChanges(box, same);
    report([{ target: box }]);
    expect(same.soon).not.toHaveBeenCalled();
    const frozen = calls(true, 99);
    watchChanges(box, frozen);
    report([{ target: box.firstElementChild as Element }]);
    expect(frozen.soon).not.toHaveBeenCalled();
  });
});

describe('watchChanges, content and marks', () => {
  it('asks for a pass after new content unless frozen, and one now for a new scroll mark', async () => {
    vi.stubGlobal('ResizeObserver', Sizes);
    const box = boxOf();
    const c = calls();
    const stop = watchChanges(box, c);
    box.append(document.createElement('i'));
    await Promise.resolve();
    expect(c.soon).toHaveBeenCalledTimes(1);
    box.dataset['skScrolls'] = 'true';
    await Promise.resolve();
    expect([c.thaw.mock.calls.length, c.now.mock.calls.length]).toEqual([1, 1]);
    // The same value written again is no change.
    box.dataset['skScrolls'] = 'true';
    await Promise.resolve();
    expect(c.now).toHaveBeenCalledTimes(1);
    stop();
    const frozen = calls(true);
    const other = boxOf();
    watchChanges(other, frozen);
    other.append(document.createElement('i'));
    await Promise.resolve();
    expect(frozen.soon).not.toHaveBeenCalled();
  });
});
