// @vitest-environment jsdom
/**
 * @file   src/fit.test.ts
 * @brief  Watching a fitted screen: when it is fitted again, and that stopping leaves nothing behind (prototype "simple fit").
 *
 * Responsibility: `watchFit` fits once at once, and again in the next frame (once for many reasons) after the box's
 *                 new size, the page's content, the style sheets, an `sk-refit` or `sk-draw` event, a change of the view or
 *                 of a mark (not a resize that changes neither) and the fonts; not after a
 *                 size it gave the box itself; stops cleanly. `boxOf` finds the nearest box that clips or scrolls. `FLOORS`
 *                 are the kit's one set. `settle` is stubbed: ./fitSettle.test.ts has its answers.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const settled = vi.fn((): number => 1);
vi.mock('./fitSettle.js', () => ({ settle: settled }));

const { boxOf, FLOORS, watchFit } = await import('./fit.js');
const { DRAW_EVENT, REFIT_EVENT } = await import('./refit.js');

let sized: Array<() => void> = [];
let frames: Array<() => void> = [];

beforeEach(() => {
  settled.mockClear();
  sized = [];
  frames = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(run: () => void) {
        sized.push(run);
      }
      observe(): void {}
      disconnect(): void {}
    },
  );
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  document.body.innerHTML = '<div id="box" style="overflow-y: auto"><div id="root"></div></div>';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const flush = (): void => {
  const due = frames;
  frames = [];
  for (const run of due) run();
};

// What a mutation observer's delivery and the one `then` that `watchFit` waits on take: two microtasks.
const observed = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('FLOORS and boxOf', () => {
  it('holds the one set', () => {
    expect(FLOORS).toEqual({
      scale: 0.6,
      ceiling: 1.5,
      text: 14,
      display: 24,
      row: 22,
      target: 44,
      badge: 14,
    });
  });

  it('is the nearest box that clips or scrolls, else the page', () => {
    const root = document.getElementById('root') as HTMLElement;
    expect(boxOf(root).id).toBe('box');
    document.getElementById('box')?.setAttribute('style', '');
    expect(boxOf(root)).toBe(document.documentElement);
  });
});

// Each reason alone asks for one fitting in the next frame (a listener that is gone fails its own case),
// and all of them together still ask for one.
const reasons: ReadonlyArray<readonly [string, (root: HTMLElement) => void]> = [
  ['an sk-refit event', () => document.dispatchEvent(new Event(REFIT_EVENT))],
  [
    'a change of the content',
    (root) => {
      root.append('x');
    },
  ],
  [
    'a style element',
    () => {
      document.head.append(document.createElement('style'));
    },
  ],
  ['an sk-draw event', (root) => root.dispatchEvent(new Event(DRAW_EVENT, { bubbles: true }))],
];

describe('watchFit', () => {
  it('fits at once, with the ceiling the options allow', () => {
    const root = document.getElementById('root') as HTMLElement;
    watchFit(root)();
    const { scale, ceiling } = FLOORS;
    expect(settled).toHaveBeenLastCalledWith(root, document.getElementById('box'), scale, ceiling);
    watchFit(root, true, { grow: false })();
    expect(settled).toHaveBeenLastCalledWith(root, root, scale, 1);
  });

  it.each(reasons)('fits again once in the next frame for %s', async (_, ask) => {
    const root = document.getElementById('root') as HTMLElement;
    const stop = watchFit(root);
    settled.mockClear();
    ask(root);
    await observed();
    expect(frames).toHaveLength(1);
    flush();
    expect(settled).toHaveBeenCalledTimes(1);
    stop();
  });

  it('fits again once in the next frame, whatever the reasons were', async () => {
    const root = document.getElementById('root') as HTMLElement;
    const stop = watchFit(root);
    settled.mockClear();
    for (const [, ask] of reasons) ask(root);
    await observed();
    expect(frames).toHaveLength(1);
    flush();
    expect(settled).toHaveBeenCalledTimes(1);
    stop();
  });

  it('fits again after a new size of the box, not after the size it was left at', () => {
    const root = document.getElementById('root') as HTMLElement;
    const box = document.getElementById('box') as HTMLElement;
    const stop = watchFit(root);
    settled.mockClear();
    for (const heard of sized) heard();
    expect(frames).toHaveLength(0);
    Object.defineProperty(box, 'clientHeight', { configurable: true, get: () => 300 });
    for (const heard of sized) heard();
    flush();
    expect(settled).toHaveBeenCalledTimes(1);
    stop();
  });
});

describe('watchFit, the mark of a fitting on its way', () => {
  it('marks the root while a fitting is on its way, to the last one of a chain, and not after the stop (K281)', async () => {
    const root = document.getElementById('root') as HTMLElement;
    const stop = watchFit(root);
    expect(root.hasAttribute('data-sk-fit-pending')).toBe(false);
    document.dispatchEvent(new Event(REFIT_EVENT));
    await observed();
    expect(root.hasAttribute('data-sk-fit-pending')).toBe(true);
    // That fitting asks for another one (a drawing's new least height): the mark stays until the last has run.
    settled.mockImplementationOnce(() => {
      root.dispatchEvent(new Event(DRAW_EVENT, { bubbles: true }));
      return 1;
    });
    flush();
    expect(root.hasAttribute('data-sk-fit-pending')).toBe(true);
    flush();
    expect(root.hasAttribute('data-sk-fit-pending')).toBe(false);
    document.dispatchEvent(new Event(REFIT_EVENT));
    await observed();
    stop();
    expect(root.hasAttribute('data-sk-fit-pending')).toBe(false);
  });
});

describe('watchFit, the window', () => {
  it('fits again for a change of the view or of a mark, not for a resize that changes neither', () => {
    const root = document.getElementById('root') as HTMLElement;
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    const stop = watchFit(root);
    flush();
    settled.mockClear();
    // A scroll bar came: the width moved, the view and the marks did not.
    vi.stubGlobal('innerWidth', 1270);
    window.dispatchEvent(new Event('resize'));
    expect(frames).toHaveLength(0);
    // The window turned into a phone: the view changed.
    vi.stubGlobal('innerWidth', 390);
    vi.stubGlobal('innerHeight', 844);
    window.dispatchEvent(new Event('resize'));
    expect(frames).toHaveLength(1);
    flush();
    expect(settled).toHaveBeenCalledTimes(1);
    stop();
  });
});

describe('watchFit, the fonts and the stop', () => {
  it('fits again when the fonts load, and not after it was stopped', async () => {
    const root = document.getElementById('root') as HTMLElement;
    const loaded: Array<() => void> = [];
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        ready: Promise.resolve(),
        addEventListener: (_: string, run: () => void) => loaded.push(run),
        removeEventListener: () => undefined,
      },
    });
    const stop = watchFit(root);
    await observed();
    expect(frames).toHaveLength(1);
    flush();
    for (const run of loaded) run();
    expect(frames).toHaveLength(1);
    stop();
    flush();
    settled.mockClear();
    for (const run of loaded) run();
    expect(frames).toHaveLength(0);
    Reflect.deleteProperty(document, 'fonts');
  });

  it('leaves no mark on the root when stopped, and works without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const root = document.getElementById('root') as HTMLElement;
    root.dataset['skFit'] = 'scroll';
    const stop = watchFit(root);
    stop();
    expect(root.dataset['skFit']).toBeUndefined();
  });
});
