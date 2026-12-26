// @vitest-environment jsdom
/**
 * @file   src/pinFit.test.tsx
 * @brief  Whether a part fits pinned in the docked screen's room in sight (v0.66.4).
 *
 * Responsibility: `watchPinFit` marks the element and says `{ pinned, height, room }` at once, in the next
 *                 frame after a new size of the element or of the screen, after a fitting and a resize, and
 *                 only where the answer changed; a part over its share is `free`; the room is never more
 *                 than the window shows; `usePinFit` renders the answer and stops with the element.
 *                 jsdom lays nothing out: heights are set by hand. A real browser: showcase/ownPin.spec.ts and showcase/ownPinFits.spec.ts.
 * Depends on:     vitest, jsdom, react
 * Source:         new in the kit.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { watchPinFit, type PinFit } from './pinFit.js';
import { usePinFit } from './react/usePinFit.js';
import { refitted } from './refit.js';

let resize: () => void = () => undefined;
let frames: Array<() => void> = [];
const nextFrame = (): void => {
  const due = frames;
  frames = [];
  for (const run of due) run();
};

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(run: () => void) {
        resize = run;
      }
      observe(): void {}
      disconnect(): void {
        resize = () => undefined;
      }
    },
  );
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
});

afterEach(() => {
  vi.unstubAllGlobals();
  frames = [];
  document.body.innerHTML = '';
});

// A part of `size.row` px in a docked content box of `size.room` px.
const size = { row: 100, room: 500 };
function docked(): { row: HTMLElement; main: HTMLElement } {
  document.body.innerHTML = '<div class="sk-docked-main"><div></div></div>';
  const main = document.body.firstElementChild as HTMLElement;
  const row = main.firstElementChild as HTMLElement;
  Object.defineProperty(main, 'clientHeight', { configurable: true, get: () => size.room });
  Object.defineProperty(row, 'offsetHeight', { configurable: true, get: () => size.row });
  return { row, main };
}

describe('watchPinFit', () => {
  it('marks the part and says whether it is at most half of the room in sight', () => {
    Object.assign(size, { row: 100, room: 500 });
    const { row } = docked();
    const said: PinFit[] = [];
    watchPinFit(row, {}, (pin) => said.push(pin));
    expect(said).toEqual([{ pinned: true, height: 100, room: 500 }]);
    expect(row.getAttribute('data-sk-pin')).toBe('pinned');
  });

  it('is free where the part is over its share, and says so again when the screen alone changes', () => {
    Object.assign(size, { row: 260, room: 500 });
    const { row } = docked();
    const said: PinFit[] = [];
    watchPinFit(row, {}, (pin) => said.push(pin));
    expect(said.at(-1)).toMatchObject({ pinned: false });
    expect(row.getAttribute('data-sk-pin')).toBe('free');
    size.room = 540;
    resize();
    expect(said).toHaveLength(1);
    nextFrame();
    expect(said).toHaveLength(2);
    expect(said.at(-1)).toEqual({ pinned: true, height: 260, room: 540 });
    expect(row.getAttribute('data-sk-pin')).toBe('pinned');
  });

  it('takes another share, and says nothing where nothing changed', () => {
    Object.assign(size, { row: 300, room: 500 });
    const { row } = docked();
    const said = vi.fn();
    watchPinFit(row, { share: 0.7 }, said);
    expect(said).toHaveBeenCalledWith({ pinned: true, height: 300, room: 500 });
    resize();
    nextFrame();
    expect(said).toHaveBeenCalledTimes(1);
  });

  it('is never more than the window shows, and looks again after a fitting', () => {
    Object.assign(size, { row: 300, room: 2000 });
    const { row, main } = docked();
    const said: PinFit[] = [];
    watchPinFit(row, {}, (pin) => said.push(pin));
    // The window is 768 px high in jsdom: 300 is over half of it.
    expect(said.at(-1)).toEqual({ pinned: true, height: 300, room: 768 });
    size.row = 400;
    refitted(main, main);
    expect(said.at(-1)).toEqual({ pinned: false, height: 400, room: 768 });
  });
});

describe('watchPinFit without a layout or a stop', () => {
  it('says nothing for a part that is not laid out, and stops with the mark taken off', () => {
    Object.assign(size, { row: 0, room: 500 });
    const { row } = docked();
    const said = vi.fn();
    const stop = watchPinFit(row, {}, said);
    expect(said).not.toHaveBeenCalled();
    size.row = 100;
    resize();
    nextFrame();
    expect(said).toHaveBeenCalledTimes(1);
    stop();
    expect(row.hasAttribute('data-sk-pin')).toBe(false);
    size.row = 400;
    window.dispatchEvent(new Event('resize'));
    nextFrame();
    expect(said).toHaveBeenCalledTimes(1);
  });

  it('measures a part in a page that is not docked against the window', () => {
    document.body.innerHTML = '<div></div>';
    const row = document.body.firstElementChild as HTMLElement;
    Object.defineProperty(row, 'offsetHeight', { configurable: true, get: () => 500 });
    const said = vi.fn();
    watchPinFit(row, {}, said);
    expect(said).toHaveBeenCalledWith({ pinned: false, height: 500, room: 768 });
  });
});

describe('usePinFit', () => {
  it('renders the answer and stops watching with the element', async () => {
    Object.assign(size, { row: 100, room: 500 });
    const seen: Array<PinFit | null> = [];
    function Row() {
      const { ref, pin } = usePinFit();
      seen.push(pin);
      return <div ref={ref} data-testid="row" />;
    }
    document.body.innerHTML = '<div class="sk-docked-main"><div id="root"></div></div>';
    const main = document.body.firstElementChild as HTMLElement;
    Object.defineProperty(main, 'clientHeight', { configurable: true, get: () => size.room });
    const root = createRoot(document.getElementById('root') as HTMLElement);
    const original = HTMLElement.prototype;
    Object.defineProperty(original, 'offsetHeight', {
      configurable: true,
      get: () => size.row,
    });
    await act(async () => {
      root.render(<Row />);
      await Promise.resolve();
    });
    expect(seen.at(-1)).toEqual({ pinned: true, height: 100, room: 500 });
    act(() => {
      root.unmount();
    });
    delete (original as { offsetHeight?: number }).offsetHeight;
    expect(document.querySelector('[data-sk-pin]')).toBeNull();
  });
});

describe('usePinFit and an element that is gone', () => {
  it('ignores a null element and an answer that comes after the element stopped', async () => {
    Object.assign(size, { row: 100, room: 500 });
    let ref: ReturnType<typeof usePinFit>['ref'] | null = null;
    const seen: Array<PinFit | null> = [];
    function Probe() {
      const hook = usePinFit();
      ref = hook.ref;
      seen.push(hook.pin);
      return null;
    }
    document.body.innerHTML = '<div class="sk-docked-main"><div id="row"></div></div>';
    const main = document.body.firstElementChild as HTMLElement;
    Object.defineProperty(main, 'clientHeight', { configurable: true, get: () => size.room });
    const original = HTMLElement.prototype;
    Object.defineProperty(original, 'offsetHeight', { configurable: true, get: () => size.row });
    const root = createRoot(document.createElement('div'));
    await act(async () => {
      root.render(<Probe />);
      await Promise.resolve();
    });
    const take = ref as unknown as (el: HTMLDivElement | null) => (() => void) | undefined;
    expect(take(null)).toBeUndefined();
    const stop = take(document.getElementById('row') as HTMLDivElement);
    // The element stops before the microtask that would have rendered the answer.
    stop?.();
    await act(async () => {
      await Promise.resolve();
    });
    expect(seen.every((pin) => pin === null)).toBe(true);
    delete (original as { offsetHeight?: number }).offsetHeight;
    act(() => {
      root.unmount();
    });
  });
});
