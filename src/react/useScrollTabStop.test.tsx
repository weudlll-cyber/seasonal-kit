// @vitest-environment jsdom
/**
 * @file   src/react/useScrollTabStop.test.tsx
 * @brief  A box is a Tab stop only while it scrolls: taller content, and a style that lets it.
 *
 * Responsibility: `useScrollTabStop` gives `tabindex="0"` to a box whose content is taller than
 *                 it and whose computed `overflow-y` is `auto` or `scroll`, none to a tall box
 *                 that clips or shows its overflow, none to a box its content fits, and looks
 *                 again when the style changes. Used as a ref callback (without a ref) it watches
 *                 a box rendered later and lets it go when it leaves. Heights are stated by the
 *                 test; jsdom lays nothing out.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { useRef, type CSSProperties, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { watchOwnHeld } from './ownHeld.js';
import { useScrollTabStop } from './useScrollTabStop.js';

// The own row's mark (K292) has its own size observer and its own test (ownHeld.test.ts): here it is
// a stand-in that counts its watches, so the observers counted below are the tab stop's alone.
const released = vi.fn();
vi.mock('./ownHeld.js', () => ({ watchOwnHeld: vi.fn(() => released) }));

const observers = { made: 0, dropped: 0 };

// The box is 100 px high; `data-content` says how high its content is.
beforeEach(() => {
  Object.assign(observers, { made: 0, dropped: 0 });
  released.mockClear();
  vi.mocked(watchOwnHeld).mockClear();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {
        observers.made += 1;
      }
      disconnect(): void {
        observers.dropped += 1;
      }
    },
  );
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100);
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function high(
    this: Element,
  ) {
    return Number(this.getAttribute('data-content') ?? 100);
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Box(p: { readonly overflowY: string; readonly content: number }): ReactElement {
  const box = useRef<HTMLDivElement>(null);
  useScrollTabStop(box);
  return (
    <div
      ref={box}
      data-testid="box"
      data-content={p.content}
      style={{ overflowY: p.overflowY as CSSProperties['overflowY'] }}
    />
  );
}

const stop = (): string | null => screen.getByTestId('box').getAttribute('tabindex');

// A component whose box comes later, as a list that is rendered once its data is there.
function Late(p: { readonly shown: boolean; readonly content: number }): ReactElement {
  const box = useScrollTabStop();
  return p.shown ? (
    <div ref={box} data-testid="box" data-content={p.content} style={{ overflowY: 'auto' }} />
  ) : (
    <p>waiting</p>
  );
}

// Every observer a test's boxes made and let go of.
const watching = (): number => observers.made - observers.dropped;

describe('useScrollTabStop as a ref callback', () => {
  it('watches a box that is rendered after the component', () => {
    const view = render(<Late shown={false} content={300} />);
    view.rerender(<Late shown content={300} />);
    expect(stop()).toBe('0');
  });

  it('marks the held own row of a box it watches, and lets that go with the box (K292)', () => {
    const view = render(<Late shown content={300} />);
    expect(vi.mocked(watchOwnHeld)).toHaveBeenCalledWith(screen.getByTestId('box'));
    expect(released).not.toHaveBeenCalled();
    view.unmount();
    expect(released).toHaveBeenCalledTimes(1);
  });

  it('stops watching when the box goes, and watches the next one', () => {
    const view = render(<Late shown content={300} />);
    expect(watching()).toBe(1);
    view.rerender(<Late shown={false} content={300} />);
    expect(watching()).toBe(0);
    view.rerender(<Late shown content={100} />);
    expect([watching(), stop()]).toEqual([1, null]);
    view.unmount();
    expect(watching()).toBe(0);
  });
});

// A box with a name: a region while it scrolls (since v0.48.1).
function Named(p: { readonly content: number; readonly label?: string }): ReactElement {
  const box = useScrollTabStop(undefined, p.label);
  return <div ref={box} data-testid="box" data-content={p.content} style={{ overflowY: 'auto' }} />;
}

describe('useScrollTabStop with a name', () => {
  const attrs = (): (string | null)[] => {
    const box = screen.getByTestId('box');
    return [box.getAttribute('role'), box.getAttribute('aria-label')];
  };

  it('is a named region while it scrolls and neither when it fits', () => {
    const view = render(<Named content={300} label="Reveal" />);
    expect(attrs()).toEqual(['region', 'Reveal']);
    view.unmount();
    render(<Named content={100} label="Reveal" />);
    expect(attrs()).toEqual([null, null]);
  });

  it('marks the box a scroll stop while it is one, which the kit draws its focus ring by (K291)', () => {
    const mark = (): boolean => screen.getByTestId('box').hasAttribute('data-sk-scroll-stop');
    const view = render(<Named content={300} />);
    expect(mark()).toBe(true);
    view.unmount();
    render(<Named content={100} />);
    expect(mark()).toBe(false);
  });

  it('sets no role and no name without one', () => {
    render(<Named content={300} />);
    expect([stop(), ...attrs()]).toEqual(['0', null, null]);
  });
});

describe('useScrollTabStop', () => {
  it.each(['auto', 'scroll'])('is a Tab stop for a tall box with overflow %s', (overflowY) => {
    render(<Box overflowY={overflowY} content={300} />);
    expect(stop()).toBe('0');
  });

  it.each(['hidden', 'visible', 'clip'])(
    'is none for a tall box with overflow %s: it does not scroll',
    (overflowY) => {
      render(<Box overflowY={overflowY} content={300} />);
      expect(stop()).toBeNull();
    },
  );

  it('is none while the content fits, and comes when the style lets the box scroll', async () => {
    const view = render(<Box overflowY="auto" content={101} />);
    expect(stop()).toBeNull();
    view.rerender(<Box overflowY="hidden" content={300} />);
    expect(stop()).toBeNull();
    view.rerender(<Box overflowY="auto" content={300} />);
    await waitFor(() => {
      expect(stop()).toBe('0');
    });
  });
});

describe('useScrollTabStop and a scrolling ancestor (v0.63.0, BACKLOG 154)', () => {
  // The callbacks of the size observers, what was observed, and the frames asked for.
  function staged() {
    const callbacks: (() => void)[] = [];
    const observed: Element[] = [];
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          callbacks.push(cb);
        }
        observe(el: Element): void {
          observed.push(el);
        }
        disconnect(): void {
          observers.dropped += 1;
        }
      },
    );
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    const view = render(
      <div data-testid="outer" style={{ overflowY: 'auto' }}>
        <Late shown content={100} />
      </div>,
    );
    // The ancestor starts to scroll and the size observer reports.
    const grown = (): HTMLElement => {
      const outer = screen.getByTestId('outer');
      outer.setAttribute('data-content', '300');
      callbacks.at(-1)?.();
      return outer;
    };
    return { view, observed, frames, grown };
  }

  it('observes the ancestor in the next frame, not inside the delivery', () => {
    const s = staged();
    const outer = s.grown();
    expect(s.observed).not.toContain(outer);
    s.frames.forEach((frame) => {
      frame(0);
    });
    expect(s.observed).toContain(outer);
  });

  it('observes nothing once the box has gone', () => {
    const s = staged();
    const outer = s.grown();
    s.view.unmount();
    s.frames.forEach((frame) => {
      frame(0);
    });
    expect(s.observed).not.toContain(outer);
  });
});

// A box whose content is only wider than it: 100 px wide, its content `data-wide` (v0.49.3).
function Sideways(p: { readonly overflowX: string; readonly wide: number }): ReactElement {
  const box = useScrollTabStop();
  return (
    <div
      ref={box}
      data-testid="box"
      data-wide={p.wide}
      style={{ overflowX: p.overflowX as CSSProperties['overflowX'] }}
    />
  );
}

describe('useScrollTabStop on the sideways axis (v0.49.3)', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(100);
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function wide(
      this: Element,
    ) {
      return Number(this.getAttribute('data-wide') ?? 100);
    });
  });

  it.each(['auto', 'scroll'])('is a Tab stop for a wide box with overflow-x %s', (overflowX) => {
    render(<Sideways overflowX={overflowX} wide={300} />);
    expect(stop()).toBe('0');
  });

  it.each([
    ['hidden', 300],
    ['visible', 300],
    ['auto', 100],
    ['auto', 101],
  ])(
    'is none for overflow-x %s and a content %s px wide: nothing to scroll to',
    (overflowX, wide) => {
      render(<Sideways overflowX={overflowX} wide={wide} />);
      expect(stop()).toBeNull();
    },
  );
});
