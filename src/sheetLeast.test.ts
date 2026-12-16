// @vitest-environment jsdom
/**
 * @file   src/sheetLeast.test.ts
 * @brief  The open chat sheet's least height counts what the game puts in it (v0.64.4).
 *
 * Responsibility: `sheetNeed` takes scrolling boxes and frames at one line and the rest as it stands,
 *                 and puts every style back; `watchSheetLeast` sets `--sk-sheet-need`, measures again
 *                 when the content or the width changes, and takes it off when stopped. jsdom has no
 *                 layout: the sheet's height is the sum the stub makes of its parts.
 * Source:         written for the kit.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { sheetNeed, watchSheetLeast } from './sheetLeast.js';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

// Head 44, a list of 600 inside a panel, a hint of 96; the list's height is 24 (1.5rem) once set.
function sheet(listTag = 'ol') {
  const body = document.createElement('div');
  body.style.paddingBottom = '8px';
  body.innerHTML = `<header></header><div class="panel"><${listTag} style="overflow-y: auto"></${listTag}><p></p></div>`;
  document.body.append(body);
  const list = body.querySelector(listTag) as HTMLElement;
  const panel = body.querySelector('.panel') as HTMLElement;
  let hint = 96;
  let wide = 320;
  Object.defineProperty(body, 'offsetWidth', { get: () => wide });
  Object.defineProperty(body, 'offsetHeight', {
    get: () => 44 + (list.style.height === '1.5rem' ? 24 : 600) + hint + 8,
  });
  return {
    body,
    list,
    panel,
    grow: (to: number) => {
      hint = to;
    },
    widen: (to: number) => {
      wide = to;
    },
  };
}

// Frames and the size observer, run by hand.
function stubbed() {
  const frames: FrameRequestCallback[] = [];
  // The sheet's own observer is the first made: the view marks make one for the root font.
  const observers: Array<() => void> = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: () => void) {
        observers.push(cb);
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  const resize = (): void => {
    observers[0]?.();
  };
  const run = (): void => {
    for (const frame of frames.splice(0)) frame(0);
  };
  return { resize, run };
}

describe('the open sheet’s least height', () => {
  it('counts a scrolling list at one line, the rest as it stands, without the padding', () => {
    expect(sheetNeed(sheet().body)).toBe(44 + 24 + 96);
  });

  it('counts a frame as giving way too', () => {
    const s = sheet('iframe');
    s.list.removeAttribute('style');
    expect(sheetNeed(s.body)).toBe(44 + 24 + 96);
  });

  it('puts every style back', () => {
    const s = sheet();
    sheetNeed(s.body);
    expect([s.body.getAttribute('style'), s.panel.getAttribute('style')]).toEqual([
      'padding-bottom: 8px;',
      null,
    ]);
    expect(s.list.getAttribute('style')).toBe('overflow-y: auto');
  });
});

describe('the open sheet on a short phone', () => {
  it('lies over the screen where the flow has no room, and not where it has', () => {
    const s = sheet();
    const dock = document.createElement('section');
    dock.className = 'sk-chat-dock';
    document.body.append(dock);
    const bar = document.createElement('button');
    dock.append(s.body, bar);
    // A sheet in the flow, at least 164 px, with 500 px below it.
    s.body.style.minHeight = '164px';
    s.body.getBoundingClientRect = () => new DOMRect(0, 0, 100, 200);
    bar.getBoundingClientRect = () => new DOMRect(0, 656, 100, 44);
    Object.defineProperty(window, 'innerHeight', { value: 568, configurable: true });
    const stop = watchSheetLeast(s.body);
    expect(dock.hasAttribute('data-sk-sheet-over')).toBe(true);
    stop();
    expect(dock.hasAttribute('data-sk-sheet-over')).toBe(false);
    bar.getBoundingClientRect = () => new DOMRect(0, 256, 100, 44);
    watchSheetLeast(s.body)();
    expect(dock.hasAttribute('data-sk-sheet-over')).toBe(false);
  });
});

describe('the watched sheet', () => {
  it('is set on the sheet, measured again for new content or width, and taken off', async () => {
    const stub = stubbed();
    const s = sheet();
    const need = (): string => s.body.style.getPropertyValue('--sk-sheet-need');
    const stop = watchSheetLeast(s.body);
    expect(need()).toBe('164px');
    s.grow(144);
    s.panel.append(document.createElement('p'));
    await Promise.resolve();
    stub.run();
    expect(need()).toBe('212px');
    s.grow(50);
    stub.resize();
    stub.run();
    expect(need()).toBe('212px');
    s.widen(390);
    stub.resize();
    stub.run();
    expect(need()).toBe('118px');
    stop();
    expect(need()).toBe('');
  });
});
