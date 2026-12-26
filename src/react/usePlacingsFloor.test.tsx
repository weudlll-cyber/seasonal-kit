// @vitest-environment jsdom
/**
 * @file   src/react/usePlacingsFloor.test.tsx
 * @brief  The placings box's least height from its real first three rows (v0.50.1, K138).
 *
 * Responsibility: `--sk-places-min` on the first part is where the third shown row ends, from the
 *                 box's top, however many lines a row has (a row's own `data-bottom` here, jsdom
 *                 lays nothing out); fewer than three rows give those there are; rows inside a
 *                 row and hidden rows are not counted; none removes the property (the CSS then
 *                 keeps its calculated floor); the game's selector replaces the default; a size
 *                 change of a child, a row that comes and the fonts having loaded measure again;
 *                 the property goes when the box does. The own row's room is ./usePlacingsFloorOwn.test.tsx.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePlacingsFloor } from './useLeastRows.js';

const sizes: { fire: () => void } = { fire: () => undefined };

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        sizes.fire = callback;
      }
      observe(): void {}
      disconnect(): void {}
    },
  );
  // jsdom lays nothing out: an element's box is what its data attributes say; no data, no box; a hidden one has no height.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function box(
    this: Element,
  ) {
    const top = Number(this.getAttribute('data-top') ?? 0);
    const bottom = Number(this.getAttribute('data-bottom') ?? 0);
    return { top, bottom, height: this.hasAttribute('data-hidden') ? 0 : bottom - top } as DOMRect;
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Box(p: { readonly children: ReactNode; readonly selector?: string }): ReactElement {
  const ref = usePlacingsFloor(p.selector);
  return (
    <div data-testid="first">
      <div ref={ref}>
        <p>Header</p>
        {p.children}
      </div>
    </div>
  );
}

// Rows ending at the given heights, each one starting where the one before ends.
const rows = (bottoms: readonly number[]): ReactElement => (
  <ol>
    {bottoms.map((bottom, i) => (
      <li key={String(i)} data-top={bottoms[i - 1] ?? 0} data-bottom={bottom}>
        row
      </li>
    ))}
  </ol>
);

// One row at a given place, as the list of a game has it.
function Row(p: {
  readonly top: number;
  readonly bottom: number;
  readonly own?: boolean;
  readonly hidden?: boolean;
}): ReactElement {
  return (
    <li
      data-top={p.top}
      data-bottom={p.bottom}
      data-sk-own={p.own === true ? '' : undefined}
      data-hidden={p.hidden === true ? '' : undefined}
    >
      row
    </li>
  );
}

const floor = (): string =>
  document
    .querySelector<HTMLElement>('[data-testid="first"]')
    ?.style.getPropertyValue('--sk-places-min') ?? 'none';

describe('usePlacingsFloor', () => {
  it('is where the third row ends, however tall the rows are', () => {
    render(<Box>{rows([90, 220, 400, 520, 640])}</Box>);
    expect(floor()).toBe('400px');
  });

  it('gives the height of the rows there are for fewer than three', () => {
    render(<Box>{rows([90, 220])}</Box>);
    expect(floor()).toBe('220px');
  });

  it('has none without rows, so the CSS keeps its calculated floor', () => {
    render(<Box>{rows([])}</Box>);
    expect(floor()).toBe('');
  });

  it('rounds up to a whole pixel', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function box(
      this: Element,
    ) {
      return this.tagName === 'LI'
        ? ({ top: 0, bottom: 100.2, height: 100.2 } as DOMRect)
        : ({ top: 0, bottom: 0, height: 0 } as DOMRect);
    });
    render(<Box>{rows([1])}</Box>);
    expect(floor()).toBe('101px');
  });

  it('counts neither a hidden row nor one inside another', () => {
    render(
      <Box>
        <ol>
          <li data-top={0} data-bottom={50}>
            one
            <ul>
              <li data-top={50} data-bottom={60}>
                inside
              </li>
            </ul>
          </li>
          <Row top={50} bottom={100} hidden />
          <Row top={50} bottom={150} />
          <Row top={150} bottom={200} />
          <Row top={200} bottom={250} />
        </ol>
      </Box>,
    );
    expect(floor()).toBe('200px');
  });
});

describe('usePlacingsFloor, selectors and changes', () => {
  it('takes the game’s own selector', () => {
    render(
      <Box selector=".place">
        <li data-bottom={30}>not a place</li>
        <div className="place" data-bottom={80}>
          a
        </div>
        <div className="place" data-bottom={140}>
          b
        </div>
      </Box>,
    );
    expect(floor()).toBe('140px');
  });

  it('measures again when the fonts have loaded', () => {
    const loaded: Array<() => void> = [];
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        ready: new Promise(() => undefined),
        addEventListener: (_: string, run: () => void) => loaded.push(run),
        removeEventListener: () => undefined,
      },
    });
    try {
      const view = render(<Box>{rows([100, 200, 300])}</Box>);
      expect(floor()).toBe('300px');
      document.querySelectorAll('li')[2]?.setAttribute('data-bottom', '420');
      for (const run of loaded) run();
      expect(floor()).toBe('420px');
      view.unmount();
    } finally {
      Reflect.deleteProperty(document, 'fonts');
    }
  });

  it('measures again when a child changes size or a row comes', async () => {
    const view = render(<Box>{rows([100, 200, 300])}</Box>);
    expect(floor()).toBe('300px');
    document.querySelectorAll('li')[2]?.setAttribute('data-bottom', '420');
    sizes.fire();
    expect(floor()).toBe('420px');
    // A first row that is taller: the content changes, which is observed.
    view.rerender(<Box>{rows([150, 250, 350, 450])}</Box>);
    await Promise.resolve();
    expect(floor()).toBe('350px');
  });

  it('goes with the box', () => {
    const view = render(<Box>{rows([10, 20, 30])}</Box>);
    const first = document.querySelector<HTMLElement>('[data-testid="first"]');
    view.unmount();
    expect(first?.style.getPropertyValue('--sk-places-min')).toBe('');
  });
});

describe('usePlacingsFloor, rows that go and a browser that cannot watch', () => {
  it('takes the floor and what is kept back when the last row goes', async () => {
    const view = render(<Box>{rows([30, 60, 90])}</Box>);
    view.rerender(<Box>{rows([])}</Box>);
    await Promise.resolve();
    expect(floor()).toBe('');
  });

  it('measures once without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const view = render(<Box>{rows([30, 60, 90])}</Box>);
    expect(floor()).toBe('90px');
    view.unmount();
  });
});
