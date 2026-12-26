// @vitest-environment jsdom
/**
 * @file   src/drawingBox.test.tsx
 * @brief  The box of a game's own drawing (K197).
 *
 * Responsibility: `watchDrawingBox` says width, height, scale and least height at once, after a fitting and
 *                 after a new size in the next frame, only where one changed; a new least height is told to
 *                 the fit once; `useDrawingBox` renders it and stops watching with the element. The fit's
 *                 measure keeps the box's least height and takes off its growth. jsdom lays nothing out:
 *                 sizes are set by hand. A real browser: showcase/draw.spec.ts.
 * Depends on:     vitest, jsdom, react
 * Source:         new in the kit.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { watchDrawingBox, type DrawingBox } from './drawingBox.js';
import { watchFit } from './fit.js';
import { naturalBottoms, ungrow } from './fitMeasure.js';
import { useDrawingBox } from './react/useDrawingBox.js';
import { DRAW_EVENT, refitted } from './refit.js';
import { sightOf, watchSight } from './sightWatch.js';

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

const size = { width: 400, height: 300 };
function sized(el: HTMLElement): HTMLElement {
  Object.defineProperties(el, {
    clientWidth: { configurable: true, get: () => size.width },
    clientHeight: { configurable: true, get: () => size.height },
  });
  return el;
}

function drawn(least?: number | ((width: number) => number)) {
  Object.assign(size, { width: 400, height: 300 });
  document.body.innerHTML = '<div><div></div></div>';
  const root = document.body.firstElementChild as HTMLElement;
  const el = sized(root.firstElementChild as HTMLElement);
  const said: DrawingBox[] = [];
  const asked = vi.fn();
  root.addEventListener(DRAW_EVENT, asked);
  const stop = watchDrawingBox(el, { least }, (box) => said.push(box));
  return { root, el, said, asked, stop };
}

describe('watchDrawingBox', () => {
  it('marks the element and says its box at once, the least height at the screen’s scale', () => {
    Object.assign(size, { width: 400, height: 300 });
    document.body.innerHTML = '<div style="--fit: 0.8"></div>';
    const el = sized(document.body.firstElementChild as HTMLElement);
    const said: DrawingBox[] = [];
    watchDrawingBox(el, { least: (width) => width / 4 }, (box) => said.push(box));
    expect(el.hasAttribute('data-sk-draw')).toBe(true);
    expect(el.style.getPropertyValue('--sk-draw-least')).toBe('100px');
    expect(said).toEqual([{ width: 400, height: 300, fit: 0.8, least: 80, inSight: 768 }]);
  });

  it('says a new size in the next frame, and nothing where nothing changed', () => {
    const { said, asked } = drawn(50);
    size.height = 200;
    resize();
    expect(said).toHaveLength(1);
    nextFrame();
    expect(said.at(-1)).toEqual({ width: 400, height: 200, fit: 1, least: 50, inSight: 768 });
    resize();
    nextFrame();
    expect(said).toHaveLength(2);
    // The least height did not change: the fit was asked once, at the start.
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it('asks the fit again where the least height changed with the width', () => {
    const { asked } = drawn((width) => width / 2);
    size.width = 300;
    resize();
    nextFrame();
    expect(asked).toHaveBeenCalledTimes(2);
  });
});

describe('the height in sight (v0.66.1)', () => {
  // A drawing in a docked screen whose content box is `seen.height` high.
  function docked() {
    Object.assign(size, { width: 400, height: 900 });
    document.body.innerHTML = '<div class="sk-docked-main"><div></div></div>';
    const main = document.body.firstElementChild as HTMLElement;
    const seen = { height: 500 };
    Object.defineProperty(main, 'clientHeight', { get: () => seen.height });
    const said: DrawingBox[] = [];
    const stop = watchDrawingBox(sized(main.firstElementChild as HTMLElement), {}, (box) =>
      said.push(box),
    );
    return { seen, said, stop };
  }

  it('is the content box’s height, and said again when that alone changes', () => {
    const { seen, said } = docked();
    expect(said.at(-1)?.inSight).toBe(500);
    seen.height = 420;
    resize();
    nextFrame();
    expect(said).toHaveLength(2);
    expect(said.at(-1)).toMatchObject({ height: 900, inSight: 420 });
  });

  it('is never more than the window shows, and follows the window until it is stopped', () => {
    const { seen, said, stop } = docked();
    seen.height = 2000;
    window.dispatchEvent(new Event('resize'));
    nextFrame();
    expect(said.at(-1)?.inSight).toBe(768);
    stop();
    seen.height = 300;
    window.dispatchEvent(new Event('resize'));
    nextFrame();
    expect(said).toHaveLength(2);
  });
});

describe('watchDrawingBox, after the first look', () => {
  it('looks again right after a fitting, and not once stopped', () => {
    const { root, el, said, stop } = drawn();
    size.height = 250;
    refitted(root, root);
    expect(said.at(-1)?.height).toBe(250);
    stop();
    size.height = 100;
    refitted(root, root);
    resize();
    nextFrame();
    expect(said).toHaveLength(2);
    expect(el.hasAttribute('data-sk-draw')).toBe(true);
  });

  it('says no box for an element that is not laid out', () => {
    document.body.innerHTML = '<div></div>';
    const said = vi.fn();
    watchDrawingBox(document.body.firstElementChild as HTMLElement, {}, said);
    expect(said).not.toHaveBeenCalled();
  });

  it('is heard by the fit: a new least height fits the screen again', () => {
    document.body.innerHTML = '<div style="overflow: hidden"><div></div></div>';
    const root = document.body.firstElementChild as HTMLElement;
    const el = sized(root.firstElementChild as HTMLElement);
    const stop = watchFit(root, true);
    nextFrame();
    watchDrawingBox(el, { least: 10 }, () => undefined);
    expect(frames).toHaveLength(1);
    stop();
  });

  it('bounds a least height that answers every fit with a new one', () => {
    document.body.innerHTML = '<div style="overflow: hidden"><div></div></div>';
    const root = document.body.firstElementChild as HTMLElement;
    const el = sized(root.firstElementChild as HTMLElement);
    let next = 0;
    const stop = watchFit(root, true);
    watchDrawingBox(el, { least: () => (next += 1) }, () => undefined);
    let runs = 0;
    while (frames.length > 0 && runs < 20) {
      nextFrame();
      runs += 1;
    }
    expect(runs).toBeLessThanOrEqual(3);
    stop();
  });
});

describe('the fit’s measure of a drawing box', () => {
  it('keeps its least height and takes off only what stretches it', () => {
    document.body.innerHTML =
      '<div style="display: flex; flex-direction: column"><div data-sk-draw style="flex-grow: 1; min-height: 40px"><b style="overflow-y: auto"></b></div></div>';
    const part = document.querySelector('[data-sk-draw]') as HTMLElement;
    let during = '';
    part.getBoundingClientRect = () => {
      during = part.style.minHeight;
      return new DOMRect(0, 0, 10, 40);
    };
    expect(naturalBottoms([[part, 0]])).toEqual([40]);
    expect(during).toBe('40px');
    const restore = ungrow([part], part.parentElement as HTMLElement);
    expect(part.style.flexGrow).toBe('0');
    restore();
    expect(part.style.flexGrow).toBe('1');
  });
});

describe('the height in sight, on a browser with a visual viewport', () => {
  const view = (height: number, scale: number): string[] => {
    const added: string[] = [];
    vi.stubGlobal('visualViewport', {
      height,
      scale,
      addEventListener: (type: string) => added.push(type),
      removeEventListener: () => undefined,
    });
    return added;
  };

  it('takes a pinch zoom’s factor back, and listens to the viewport’s resize', () => {
    const added = view(400, 1.5);
    expect(sightOf(null)).toBe(600);
    document.body.innerHTML = '<div></div>';
    const stop = watchSight(document.body.firstElementChild as HTMLElement, () => undefined);
    expect(added).toEqual(['resize']);
    stop();
  });

  it('works where the DOM has no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    document.body.innerHTML = '<div class="sk-docked-main"><div></div></div>';
    const looks: Array<Element | null> = [];
    const stop = watchSight(document.querySelector('.sk-docked-main > div') as HTMLElement, (m) =>
      looks.push(m),
    );
    expect(looks).toHaveLength(1);
    expect(looks[0]?.className).toBe('sk-docked-main');
    stop();
  });
});

// Lets the hook's microtask run, and what it renders.
const rendered = (): Promise<void> => act(() => Promise.resolve());

describe('useDrawingBox', () => {
  it('renders the box, measures again for a new least, and stops with the element', async () => {
    Object.assign(size, { width: 400, height: 300 });
    const proto = HTMLElement.prototype;
    const width = vi.spyOn(proto, 'clientWidth', 'get').mockImplementation(() => size.width);
    const height = vi.spyOn(proto, 'clientHeight', 'get').mockImplementation(() => size.height);
    function Board({ least }: { least: number }) {
      const { ref, box } = useDrawingBox({ least });
      return (
        <div ref={ref}>{box === null ? 'none' : [box.width, box.height, box.least].join(' ')}</div>
      );
    }
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    act(() => {
      root.render(<Board least={20} />);
    });
    await rendered();
    expect(host.textContent).toBe('400 300 20');
    act(() => {
      root.render(<Board least={30} />);
    });
    await rendered();
    expect(host.textContent).toBe('400 300 30');
    act(() => {
      root.unmount();
    });
    await rendered();
    size.height = 100;
    resize();
    expect(frames).toHaveLength(0);
    width.mockRestore();
    height.mockRestore();
  });
});
