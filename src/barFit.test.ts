// @vitest-environment jsdom
/**
 * @file   src/barFit.test.ts
 * @brief  The game bar's foot and its one row (v0.65.0, BACKLOG 151 and 152).
 *
 * Responsibility: `watchBar` publishes the bar's foot on `<html>`, marks a bar whose parts wrap
 *                 `data-sk-compact` where that makes one row and not where it does not, and takes both
 *                 back. jsdom lays nothing out: the places are set by hand. A real browser:
 *                 showcase/barFit.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { watchBar } from './barFit.js';

afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

// A bar of a fact and two buttons; `tops` gives each part's top, by whether the bar is compact.
function barOf(tops: (compact: boolean) => readonly number[]): HTMLElement {
  document.body.innerHTML =
    '<header><span></span><span class="sk-bar-actions"><button></button><button></button></span></header>';
  const bar = document.querySelector('header') as HTMLElement;
  const parts = [bar.firstElementChild, ...bar.querySelectorAll('button')] as HTMLElement[];
  parts.forEach((part, i) => {
    part.getBoundingClientRect = () => {
      const top = tops(bar.hasAttribute('data-sk-compact'))[i] ?? 0;
      return new DOMRect(0, top, 10, 44);
    };
  });
  bar.getBoundingClientRect = () => new DOMRect(0, 4, 100, 52);
  return bar;
}

const foot = (): string => document.documentElement.style.getPropertyValue('--sk-bar-bottom');

describe('watchBar', () => {
  it('publishes how far down the bar reaches, and takes it back', () => {
    const stop = watchBar(barOf(() => [0, 0, 0]));
    expect(foot()).toBe('56px');
    stop();
    expect(foot()).toBe('');
  });

  it('marks a bar that wraps where the words gone make one row', () => {
    const bar = barOf((compact) => (compact ? [0, 0, 0] : [0, 0, 52]));
    watchBar(bar)();
    const stop = watchBar(bar);
    expect(bar.hasAttribute('data-sk-compact')).toBe(true);
    stop();
    expect(bar.hasAttribute('data-sk-compact')).toBe(false);
  });

  it('leaves a bar that wraps either way as it is', () => {
    const bar = barOf(() => [0, 0, 52]);
    const stop = watchBar(bar);
    expect(bar.hasAttribute('data-sk-compact')).toBe(false);
    stop();
  });
});

describe('watchBar on new content', () => {
  it('looks again in the next frame, and without a ResizeObserver', async () => {
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
      run();
      return 0;
    });
    vi.stubGlobal('ResizeObserver', undefined);
    // The new words make the bar wrap, and only the compact form (the words gone) is one row again.
    let top = 0;
    const bar = barOf((compact) => (compact ? [0, 0, 0] : [0, 0, top]));
    const stop = watchBar(bar);
    expect(bar.hasAttribute('data-sk-compact')).toBe(false);
    top = 52;
    bar.firstElementChild?.append('new');
    await Promise.resolve();
    window.dispatchEvent(new Event('resize'));
    expect(bar.hasAttribute('data-sk-compact')).toBe(true);
    expect(foot()).toBe('56px');
    stop();
  });
});

describe('watchBar, several changes in one frame', () => {
  it('asks for one frame, and the next change after it asks again', () => {
    const due: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => due.push(run));
    const bar = barOf(() => [0, 0, 0]);
    const stop = watchBar(bar);
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
    expect(due).toHaveLength(1);
    due[0]?.();
    window.dispatchEvent(new Event('resize'));
    expect(due).toHaveLength(2);
    stop();
  });
});

describe('watchBar with a ResizeObserver', () => {
  it('watches the bar with it', () => {
    const watched: Element[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(element: Element): void {
          watched.push(element);
        }
        disconnect(): void {}
      },
    );
    const bar = barOf(() => [0, 0, 0]);
    watchBar(bar)();
    expect(watched).toEqual([bar]);
  });
});
