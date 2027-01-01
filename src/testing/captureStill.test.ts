// @vitest-environment jsdom
/**
 * @file   src/testing/captureStill.test.ts
 * @brief  `waitStill` reads a page as the browser's own function does, here on jsdom (K309).
 *
 * Responsibility: a page that does not change is still after `STILL_FRAMES` frames; a page that rewrites its text
 *                 every few milliseconds never is, and the answer comes at the limit; a part marked
 *                 `data-sk-volatile` is not read; a change of a part's size, of its colour or of the scroll is a
 *                 change. The page is stood in by a function that runs what `evaluate` is given on this document.
 * Depends on:     vitest, ./captureStill
 * Source:         new in the kit (K309).
 */
import type { Page } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { waitStill } from './captureStill.js';

const page = {
  evaluate: <A, R>(fn: (arg: A) => R, arg: A): Promise<R> => Promise.resolve(fn(arg)),
} as unknown as Page;

const timers: ReturnType<typeof setInterval>[] = [];
const every = (ms: number, fn: () => void): void => {
  timers.push(setInterval(fn, ms));
};

// jsdom has no animations: the page's list of running ones is a list of its own.
let running: { effect: { target: Element } }[] = [];
beforeEach(() => {
  running = [];
  Object.defineProperty(document, 'getAnimations', { value: () => running, configurable: true });
});

afterEach(() => {
  for (const timer of timers.splice(0)) clearInterval(timer);
  document.body.innerHTML = '';
});

describe('waitStill', () => {
  it('answers true for a page that does not change', async () => {
    document.body.innerHTML = '<p>One</p><div style="color: red">Two</div>';
    expect(await waitStill(page, 2000)).toBe(true);
  });

  it('answers false at the limit for a page that rewrites its text all the time', async () => {
    document.body.innerHTML = '<p id="c">0</p>';
    let n = 0;
    every(5, () => {
      n += 1;
      (document.getElementById('c') as HTMLElement).textContent = String(n);
    });
    expect(await waitStill(page, 300)).toBe(false);
  });

  it('does not read a part marked volatile', async () => {
    document.body.innerHTML = '<p>Fixed</p><p id="v" data-sk-volatile>0</p>';
    let n = 0;
    every(5, () => {
      n += 1;
      (document.getElementById('v') as HTMLElement).textContent = String(n);
    });
    expect(await waitStill(page, 2000)).toBe(true);
  });

  it('does not read a part that runs an animation, as the picture is taken with animations disabled', async () => {
    document.body.innerHTML = '<p>Fixed</p><i id="a" style="transform: none">Spinner</i>';
    const spinner = document.getElementById('a') as HTMLElement;
    running.push({ effect: { target: spinner } });
    let n = 0;
    every(5, () => {
      n += 1;
      spinner.style.transform = `rotate(${String(n)}deg)`;
    });
    expect(await waitStill(page, 2000)).toBe(true);
  });

  it('reads a change of colour as a change', async () => {
    document.body.innerHTML = '<p id="c" style="color: rgb(1, 2, 3)">Text</p>';
    let n = 0;
    every(5, () => {
      n += 1;
      (document.getElementById('c') as HTMLElement).style.color = `rgb(${String(n % 250)}, 0, 0)`;
    });
    expect(await waitStill(page, 300)).toBe(false);
  });

  it('reads a change of the scroll as a change', async () => {
    document.body.innerHTML = '<p>Text</p>';
    let n = 0;
    every(5, () => {
      n += 1;
      Object.defineProperty(window, 'scrollY', { value: n, configurable: true });
    });
    expect(await waitStill(page, 300)).toBe(false);
  });
});

describe('waitStill and the page images', () => {
  it('is not still while a picture is on its way, and waits for its decode (K332)', async () => {
    document.body.innerHTML = '<img id="p" width="42" height="37" alt="">';
    const img = document.getElementById('p') as HTMLImageElement;
    let loaded = false;
    let decodes = 0;
    Object.defineProperty(img, 'complete', { get: () => loaded });
    Object.defineProperty(img, 'decode', {
      value: () => {
        decodes += 1;
        return Promise.resolve();
      },
    });
    // The box is the same all the time (width and height are given): only the load tells.
    expect(await waitStill(page, 200)).toBe(false);
    expect(decodes).toBe(0);
    loaded = true;
    expect(await waitStill(page, 2000)).toBe(true);
    expect(decodes).toBe(1);
  });

  it('waits two frames after the decode, for the raster at the drawn size and device scale (K361)', async () => {
    document.body.innerHTML = '<img id="r" width="42" height="37" alt="">';
    const img = document.getElementById('r') as HTMLImageElement;
    Object.defineProperty(img, 'complete', { get: () => true });
    let frame = 0;
    const count = (): void => {
      frame += 1;
      requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
    let atDecode = -1;
    Object.defineProperty(img, 'decode', {
      value: () => {
        atDecode = frame;
        return Promise.resolve();
      },
    });
    expect(await waitStill(page, 2000)).toBe(true);
    // Answered in the decode's own microtask before K361: no frame came between.
    expect(frame - atDecode).toBeGreaterThanOrEqual(2);
  });

  it('does not wait for a lazy picture that was not asked for, nor for one that cannot be decoded', async () => {
    document.body.innerHTML = '<img id="l" loading="lazy" alt=""><img id="b" alt="">';
    const lazy = document.getElementById('l') as HTMLImageElement;
    const broken = document.getElementById('b') as HTMLImageElement;
    Object.defineProperty(lazy, 'complete', { get: () => false });
    Object.defineProperty(lazy, 'decode', { value: () => Promise.resolve() });
    Object.defineProperty(broken, 'complete', { get: () => true });
    Object.defineProperty(broken, 'decode', { value: () => Promise.reject(new Error('broken')) });
    expect(await waitStill(page, 2000)).toBe(true);
  });
});
