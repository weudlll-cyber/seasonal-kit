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
    get: () => 44 + ({ '1.5rem': 24, '4.25rem': 68 }[list.style.height] ?? 600) + hint + 8,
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

  it('counts the padding where the page’s heights include it', () => {
    const s = sheet();
    s.body.style.boxSizing = 'border-box';
    expect(sheetNeed(s.body)).toBe(44 + 24 + 96 + 8);
  });

  it('counts a frame at a line and the field it holds', () => {
    const s = sheet('iframe');
    s.list.removeAttribute('style');
    expect(sheetNeed(s.body)).toBe(44 + 68 + 96);
  });

  // A page with `style-src 'self'` refuses a written style attribute (v0.64.6).
  it('puts every style back, and never writes a style attribute', () => {
    const s = sheet();
    const write = vi.spyOn(Element.prototype, 'setAttribute');
    sheetNeed(s.body);
    expect(write.mock.calls.filter(([name]) => name === 'style')).toEqual([]);
    write.mockRestore();
    expect([s.body.style.cssText, s.list.style.cssText]).toEqual([
      'padding-bottom: 8px;',
      'overflow-y: auto;',
    ]);
    expect(s.panel.hasAttribute('style')).toBe(false);
  });
});

// A sheet of at least 164 px in the flow in a docked screen, 100 px of the dock below it, inside a
// box of its own.
function docked() {
  const s = sheet();
  const around = document.createElement('div');
  const screen = document.createElement('div');
  const content = document.createElement('div');
  const dock = document.createElement('section');
  const bar = document.createElement('button');
  const wrap = document.createElement('div');
  wrap.className = 'sk-docked-content';
  content.className = 'sk-docked-main';
  wrap.append(content);
  dock.className = 'sk-chat-dock';
  dock.append(s.body, bar);
  screen.append(wrap, dock);
  around.append(screen);
  document.body.append(around);
  s.body.style.minHeight = '164px';
  s.body.getBoundingClientRect = () => new DOMRect(0, 0, 100, 200);
  bar.getBoundingClientRect = () => new DOMRect(0, 256, 100, 44);
  return { body: s.body, around, screen, content, dock, bar };
}

const windowOf = (high: number): void => {
  Object.defineProperty(window, 'innerHeight', { value: high, configurable: true });
};

// Whether the sheet lies over the screen, once watched; the watch is stopped again.
function over({ body, dock }: ReturnType<typeof docked>): boolean {
  const stop = watchSheetLeast(body);
  const lies = dock.hasAttribute('data-sk-sheet-over');
  stop();
  return lies;
}

describe('the open sheet on a short phone', () => {
  it('lies over the screen where the flow has no room, and not where it has', () => {
    const d = docked();
    windowOf(568);
    d.bar.getBoundingClientRect = () => new DOMRect(0, 656, 100, 44);
    const stop = watchSheetLeast(d.body);
    expect(d.dock.hasAttribute('data-sk-sheet-over')).toBe(true);
    stop();
    expect(d.dock.hasAttribute('data-sk-sheet-over')).toBe(false);
    d.bar.getBoundingClientRect = () => new DOMRect(0, 256, 100, 44);
    expect(over(d)).toBe(false);
  });

  // 164 px of sheet and 100 px below it: room in a window of 568, not once one of these takes it.
  it('reckons with a scrolling box around the screen that ends higher', () => {
    const d = docked();
    windowOf(568);
    d.around.style.overflowY = 'auto';
    d.around.getBoundingClientRect = () => new DOMRect(0, 0, 100, 240);
    expect(over(d)).toBe(true);
  });

  it('reckons with the height the content above the dock keeps', () => {
    const d = docked();
    windowOf(568);
    d.content.style.minHeight = '320px';
    expect(over(d)).toBe(true);
  });

  it('counts the content’s padding above the dock', () => {
    const d = docked();
    windowOf(280);
    expect(over(d)).toBe(false);
    d.content.style.paddingTop = '30px';
    expect(over(d)).toBe(true);
  });
});

describe('the open sheet over the screen', () => {
  // The box starts at 100 px; the sheet's top over the screen is at 0 or at 120.
  it.each([
    ['is fixed to the window where that box would cut its head off', 0, 'fixed'],
    ['stays above the bar where that box holds it', 120, ''],
  ])('%s', (_what, top, place) => {
    const d = docked();
    windowOf(568);
    d.around.style.overflowY = 'auto';
    d.around.getBoundingClientRect = () => new DOMRect(0, 100, 100, 140);
    d.body.getBoundingClientRect = () => new DOMRect(0, top, 100, 200 - top);
    const stop = watchSheetLeast(d.body);
    expect(d.dock.getAttribute('data-sk-sheet-over')).toBe(place);
    stop();
  });

  // A screen of 240 px: with a least height of its own it grows past that; without one it cannot.
  it('takes the screen’s own end where a page’s rule took its least height', () => {
    const d = docked();
    windowOf(568);
    d.screen.getBoundingClientRect = () => new DOMRect(0, 0, 100, 240);
    d.screen.style.setProperty('--sk-dock-need', '82px');
    d.screen.style.minHeight = '82px';
    expect(over(d)).toBe(false);
    d.screen.style.minHeight = '0px';
    expect(over(d)).toBe(true);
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
