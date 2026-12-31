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
// What a reading at the settled scale says (K320): the same as the fitting's, until a test says otherwise.
const same = vi.fn((): boolean => true);
vi.mock('./fitSettle.js', () => ({ settle: settled, unchanged: same }));

const { boxOf, FLOORS, watchFit } = await import('./fit.js');
const { DRAW_EVENT, REFIT_EVENT } = await import('./refit.js');

let sized: Array<() => void> = [];
let frames: Array<() => void> = [];

beforeEach(() => {
  settled.mockClear();
  same.mockReset().mockReturnValue(true);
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
  ['an sk-draw event', (root) => root.dispatchEvent(new Event(DRAW_EVENT, { bubbles: true }))],
];

// What may have moved no size: it asks for a check, and a fitting only where the reading differs (K320).
const maybes: ReadonlyArray<readonly [string, (root: HTMLElement) => void]> = [
  [
    'a change of the content',
    (root) => {
      root.append('x');
    },
  ],
  [
    'a text that changed in place',
    (root) => {
      root.append('x');
      (root.lastChild as Text).data = 'y';
    },
  ],
  [
    'a style element',
    () => {
      document.head.append(document.createElement('style'));
    },
  ],
  ['a <details> toggled', () => document.dispatchEvent(new Event('toggle'))],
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
    expect(same).not.toHaveBeenCalled();
    stop();
  });

  it.each(maybes)(
    'checks once in the next frame for %s, and fits where the reading differs',
    async (_, ask) => {
      const root = document.getElementById('root') as HTMLElement;
      const stop = watchFit(root);
      settled.mockClear();
      ask(root);
      await observed();
      expect(frames).toHaveLength(1);
      expect(root.hasAttribute('data-sk-fit-pending')).toBe(false); // a check raises no mark (K331)
      flush();
      expect(same).toHaveBeenCalledTimes(1);
      expect(settled).not.toHaveBeenCalled();
      same.mockReturnValue(false);
      ask(root);
      await observed();
      flush();
      // The check found a size that moved: it fitted in its frame, and no mark is left behind.
      expect(settled).toHaveBeenCalledTimes(1);
      expect(root.hasAttribute('data-sk-fit-pending')).toBe(false);
      stop();
    },
  );

  it('fits again once in the next frame, whatever the reasons were; a fitting asked for wins over a check', async () => {
    const root = document.getElementById('root') as HTMLElement;
    const stop = watchFit(root);
    settled.mockClear();
    for (const [, ask] of [...maybes, ...reasons]) ask(root);
    await observed();
    expect(frames).toHaveLength(1);
    flush();
    expect(settled).toHaveBeenCalledTimes(1);
    expect(same).not.toHaveBeenCalled();
    stop();
  });
});

describe('watchFit, the sizes it reads', () => {
  it('fits again after a new size of the box, the root or a part, not after the sizes it was left at', () => {
    const root = document.getElementById('root') as HTMLElement;
    root.innerHTML = '<p id="part"></p>';
    const part = document.getElementById('part') as HTMLElement;
    const box = document.getElementById('box') as HTMLElement;
    for (const changed of [box, root, part]) {
      const stop = watchFit(root);
      settled.mockClear();
      for (const heard of sized) heard();
      expect(frames).toHaveLength(0);
      changed.getBoundingClientRect = () => new DOMRect(0, 0, 0, 300);
      for (const heard of sized) heard();
      flush();
      expect(settled).toHaveBeenCalledTimes(1);
      changed.getBoundingClientRect = () => new DOMRect();
      stop();
      sized = [];
    }
  });

  it('watches the parts it has: a part that came is heard, one that went is let go', () => {
    const [observed, left] = [new Set<Element>(), new Set<Element>()];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(e: Element): void {
          observed.add(e);
        }
        unobserve(e: Element): void {
          left.add(e);
        }
        disconnect(): void {}
      },
    );
    const root = document.getElementById('root') as HTMLElement;
    root.innerHTML = '<p id="one"></p>';
    const stop = watchFit(root);
    const one = document.getElementById('one') as Element;
    for (const e of [document.getElementById('box'), root, one])
      expect(observed.has(e as Element)).toBe(true);
    const two = document.createElement('p');
    root.replaceChildren(two);
    document.dispatchEvent(new Event('toggle'));
    flush();
    expect(observed.has(two)).toBe(true);
    expect(left.has(one)).toBe(true);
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
