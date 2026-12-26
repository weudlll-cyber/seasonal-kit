// @vitest-environment jsdom
/**
 * @file   src/react/usePlacingsFloorOwn.test.tsx
 * @brief  The placings' floor with the viewer's own row held at the edge (K262, owner decision of 2026-12-26).
 *
 * Responsibility: `--sk-places-min` is three rows of the others and the own row's room on top where the own row stands
 *                 after them (its height and the rows' gap), the end of the third of the others where it stands among
 *                 them (its place is in that), three rows where there is none; fewer than three others keep the own
 *                 row's room; an own row that is not shown takes none; a move of the own row measures again. jsdom lays
 *                 nothing out: a row's place is what its `data-top` and `data-bottom` say.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePlacingsFloor } from './useLeastRows.js';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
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

function Box(p: { readonly rows: Rows }): ReactElement {
  const ref = usePlacingsFloor();
  return (
    <div data-testid="first">
      <div ref={ref}>
        <p>Header</p>
        {p.rows}
      </div>
    </div>
  );
}

type Rows = ReactElement;
// A row: where it is, and whether it is the viewer's own or not shown.
type Spec = readonly [top: number, bottom: number, flag?: 'own' | 'hidden' | 'own hidden'];

const list = (specs: readonly Spec[]): Rows => (
  <ol>
    {specs.map(([top, bottom, flag], i) => (
      <li
        key={String(i)}
        data-top={top}
        data-bottom={bottom}
        data-sk-own={flag?.startsWith('own') === true ? '' : undefined}
        data-hidden={flag?.endsWith('hidden') === true ? '' : undefined}
      >
        row
      </li>
    ))}
  </ol>
);

const floor = (): string =>
  document
    .querySelector<HTMLElement>('[data-testid="first"]')
    ?.style.getPropertyValue('--sk-places-min') ?? 'none';

describe('usePlacingsFloor and the own row: four rows are reserved, three without it', () => {
  it('reserves the own row on top of three others where it stands after them', () => {
    render(
      <Box
        rows={list([
          [0, 90],
          [90, 220],
          [220, 400],
          [400, 520],
          [520, 600, 'own'],
        ])}
      />,
    );
    // Three others end at 400, the own row is 80 high.
    expect(floor()).toBe('480px');
  });

  it('adds the gap the rows keep to the own row’s room', () => {
    render(
      <Box
        rows={list([
          [0, 90],
          [100, 220],
          [230, 400],
          [410, 520, 'own'],
        ])}
      />,
    );
    // Three others end at 400, the own row is 110 high and the rows keep 10 apart.
    expect(floor()).toBe('520px');
  });

  it('is three others and the own row among them where it stands within the first rows', () => {
    render(
      <Box
        rows={list([
          [0, 90],
          [90, 170, 'own'],
          [170, 300],
          [300, 400],
          [400, 500],
        ])}
      />,
    );
    // Rows 1, own, 3 and 4: the third of the others ends at 400 and the own row is in that.
    expect(floor()).toBe('400px');
  });
});

describe('usePlacingsFloor and the own row, without it and at the edges', () => {
  it('is three rows where there is no own row', () => {
    render(
      <Box
        rows={list([
          [0, 90],
          [90, 220],
          [220, 400],
          [400, 520],
          [520, 640],
        ])}
      />,
    );
    expect(floor()).toBe('400px');
  });

  it('keeps the own row’s room for fewer than three others', () => {
    render(
      <Box
        rows={list([
          [0, 90],
          [90, 170, 'own'],
        ])}
      />,
    );
    expect(floor()).toBe('170px');
  });
});

describe('usePlacingsFloor and the own row, one that is not shown and one that moves', () => {
  it('takes no room for an own row that is not shown', () => {
    render(
      <Box
        rows={list([
          [0, 90],
          [90, 170, 'own hidden'],
        ])}
      />,
    );
    expect(floor()).toBe('90px');
  });

  it('measures again when the own row moves to another row', async () => {
    const view = render(
      <Box
        rows={list([
          [0, 90],
          [90, 220],
          [220, 400],
          [400, 520, 'own'],
        ])}
      />,
    );
    expect(floor()).toBe('520px');
    // The own row is the first now: its place is among the rows, and three others end at 460.
    view.rerender(
      <Box
        rows={list([
          [0, 120, 'own'],
          [120, 210],
          [210, 340],
          [340, 460],
        ])}
      />,
    );
    await Promise.resolve();
    expect(floor()).toBe('460px');
  });
});
