// @vitest-environment jsdom
/**
 * @file   src/fitGuarantee.test.ts
 * @brief  The fit's guarantee in the unit tests (K168, v0.60.0): the mark `data-sk-fit`, the scroll
 *         of last resort, the refit on a root font change, the page's fit for the bars.
 *
 * Responsibility: a screen that fits is marked `fit`, one that is over its box at its floor is
 *                 marked `scroll` (root and box), made a kit scroll box and cleaned when the fit
 *                 stops or fits again; a root-font change (`sk-root-font`, and the gauge a browser's
 *                 font setting moves) fits again in the next frame; the fit of a screen that fills
 *                 the page is on `<html>` (`data-sk-fit-page`) and goes with it. What needs real boxes
 *                 is measured in a browser, in showcase/fitGuarantee.spec.ts.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FIT_FLOORS, settle, watchFit } from './fit.js';

const MG = FIT_FLOORS['mini-games'].scale;

// A screen whose one fixed part is `natural` px high at scale 1, in a box `room` high.
function screenOf(natural: number, room: number) {
  const box = document.createElement('div');
  const root = document.createElement('div');
  const part = document.createElement('div');
  part.dataset['skFitFixed'] = '';
  root.append(part);
  box.append(root);
  document.body.append(box);
  // A box that clips, so it is the one the fit measures (else the page is, and jsdom has no size).
  box.style.overflowY = 'hidden';
  Object.defineProperty(box, 'clientHeight', { get: () => room, configurable: true });
  part.getBoundingClientRect = () => {
    const scale = parseFloat(root.style.getPropertyValue('--fit')) || 1;
    return new DOMRect(0, 0, 100, natural * scale);
  };
  return { box, root };
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  document.documentElement.removeAttribute('style');
});

describe('the mark data-sk-fit', () => {
  it('says fit where the parts fit the box, and puts nothing on the box', () => {
    const s = screenOf(300, 400);
    settle(s.root, s.box, MG);
    expect(s.root.dataset['skFit']).toBe('fit');
    expect(s.box.dataset['skFit']).toBeUndefined();
    expect(s.box.classList.contains('sk-scroll-box')).toBe(false);
  });

  it('says scroll only where the content is over the box, not within the pixel kept back', () => {
    const s = screenOf(400.5, 400);
    settle(s.root, s.box, 1);
    expect(s.root.dataset['skFit']).toBe('scroll');
    const fits = screenOf(399.5, 400);
    settle(fits.root, fits.box, 1);
    expect(fits.root.dataset['skFit']).toBe('fit');
  });

  it('says scroll at the floor where the parts are still over, on the root and its box', () => {
    const s = screenOf(2_000, 400);
    expect(settle(s.root, s.box, MG)).toBe(MG);
    expect(s.root.dataset['skFit']).toBe('scroll');
    expect(s.box.dataset['skFit']).toBe('scroll');
    expect(s.box.classList.contains('sk-scroll-box')).toBe(true);
  });

  it('fits again from a clean start: a screen that now fits loses the scroll', () => {
    const s = screenOf(2_000, 400);
    settle(s.root, s.box, MG);
    Object.defineProperty(s.box, 'clientHeight', { get: () => 4_000, configurable: true });
    settle(s.root, s.box, MG);
    expect(s.root.dataset['skFit']).toBe('fit');
    expect(s.box.dataset['skFit']).toBeUndefined();
    expect(s.box.classList.contains('sk-scroll-box')).toBe(false);
  });

  it('keeps a box that is a game’s scroll box one, and takes its own marks off on stop', () => {
    const s = screenOf(2_000, 400);
    s.box.classList.add('sk-scroll-box');
    s.box.style.overflowY = 'auto';
    const stop = watchFit(s.root, 'mini-games', false);
    expect(s.root.dataset['skFit']).toBe('scroll');
    stop();
    expect(s.root.dataset['skFit']).toBeUndefined();
    expect(s.box.dataset['skFit']).toBeUndefined();
    expect(s.box.classList.contains('sk-scroll-box')).toBe(true);
  });

  it('takes the scroll mark and class off a box when the fit stops', () => {
    const s = screenOf(2_000, 400);
    s.box.style.overflowY = 'hidden';
    const stop = watchFit(s.root, 'mini-games', false);
    expect(s.box.dataset['skFit']).toBe('scroll');
    stop();
    expect(s.box.dataset['skFit']).toBeUndefined();
    expect(s.box.classList.contains('sk-scroll-box')).toBe(false);
  });
});

describe('what counts as the screen’s content (K168)', () => {
  it('counts the root’s own padding and border after its last part', () => {
    const plain = screenOf(380, 400);
    expect(settle(plain.root, plain.box, 1)).toBe(1);
    const padded = screenOf(380, 400);
    padded.root.style.paddingBottom = '30px';
    expect(settle(padded.root, padded.box, MG, 1)).toBeLessThan(1);
    const framed = screenOf(380, 400);
    framed.root.style.borderBottom = '30px solid';
    expect(settle(framed.root, framed.box, MG, 1)).toBeLessThan(1);
  });

  it('lets a block fill its box’s width, a fraction past it too, and counts a width over it', () => {
    const exact = screenOf(100, 400);
    Object.defineProperty(exact.box, 'clientWidth', { get: () => 300 });
    const part = exact.root.firstElementChild as HTMLElement;
    part.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
    expect(settle(exact.root, exact.box, MG, 1)).toBe(1);
    expect(exact.root.dataset['skFit']).toBe('fit');
    // A column that ends a fraction past the edge (Bingo's classic result at 1279x663) is rounding:
    // no smaller scale would move it, so it must not send the screen to the floor.
    part.getBoundingClientRect = () => new DOMRect(0, 0, 300.28, 100);
    expect(settle(exact.root, exact.box, MG, 1)).toBe(1);
    expect(exact.root.dataset['skFit']).toBe('fit');
    // Wider than the box at every scale: the floor, and the last resort.
    part.getBoundingClientRect = () => new DOMRect(0, 0, 301.5, 100);
    expect(settle(exact.root, exact.box, MG, 1)).toBe(MG);
    expect(exact.root.dataset['skFit']).toBe('scroll');
  });
});

describe('a root font change fits again (K168)', () => {
  // A ResizeObserver a test fires by hand, one callback per observer.
  const observers: (() => void)[] = [];
  class Hand {
    constructor(callback: () => void) {
      observers.push(callback);
    }
    observe(): void {}
    disconnect(): void {}
  }

  it('on sk-root-font, in the next frame, and not once stopped', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const frames: (() => void)[] = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const s = screenOf(300, 400);
    const stop = watchFit(s.root, 'mini-games', false);
    expect(frames).toHaveLength(0);
    document.dispatchEvent(new Event('sk-root-font'));
    expect(frames).toHaveLength(1);
    frames[0]?.();
    expect(s.root.dataset['skFit']).toBe('fit');
    stop();
    document.dispatchEvent(new Event('sk-root-font'));
    expect(frames).toHaveLength(1);
  });

  it('when the browser’s font setting moves the 1 rem gauge, with no resize', () => {
    observers.length = 0;
    vi.stubGlobal('ResizeObserver', Hand);
    const frames: (() => void)[] = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const s = screenOf(300, 400);
    const stop = watchFit(s.root, 'mini-games', false);
    const gauge = document.body.querySelector<HTMLElement>('span[aria-hidden="true"]');
    expect(gauge).not.toBeNull();
    let width = 16;
    if (gauge !== null) gauge.getBoundingClientRect = () => new DOMRect(0, 0, width, 0);
    // The first reading is the start, not a change; a wider rem is.
    for (const run of observers) run();
    const before = frames.length;
    width = 32;
    for (const run of observers) run();
    expect(frames.length).toBeGreaterThan(before);
    stop();
    expect(document.body.querySelector('span[aria-hidden="true"]')).toBeNull();
  });
});

describe('the page’s fit, for the bars beside the screen', () => {
  const fill = (box: HTMLElement): void => {
    Object.defineProperty(box, 'clientWidth', { get: () => window.innerWidth });
  };

  it('is on <html> while a screen that fills the page is fitted, and goes with it', async () => {
    const s = screenOf(300, window.innerHeight);
    fill(s.box);
    const stop = watchFit(s.root, 'mini-games', false);
    expect(document.documentElement.dataset['skFitPage']).toBe('1.5');
    stop();
    await Promise.resolve();
    expect(document.documentElement.dataset['skFitPage']).toBeUndefined();
  });

  it('is not published by a part that fills less than half the window', () => {
    const s = screenOf(300, 100);
    Object.defineProperty(s.box, 'clientWidth', { get: () => 100 });
    const stop = watchFit(s.root, 'mini-games', false);
    expect(document.documentElement.dataset['skFitPage']).toBeUndefined();
    stop();
  });

  it('is left to the screen that published it: another’s stop takes nothing off', () => {
    const first = screenOf(300, window.innerHeight);
    fill(first.box);
    const second = screenOf(300, 100);
    const stopFirst = watchFit(first.root, 'mini-games', false);
    const stopSecond = watchFit(second.root, 'mini-games', false);
    stopSecond();
    expect(document.documentElement.dataset['skFitPage']).toBe('1.5');
    stopFirst();
  });
});
