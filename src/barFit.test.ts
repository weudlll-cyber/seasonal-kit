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
import { afterEach, describe, expect, it } from 'vitest';

import { watchBar } from './barFit.js';

afterEach(() => {
  document.body.innerHTML = '';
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
