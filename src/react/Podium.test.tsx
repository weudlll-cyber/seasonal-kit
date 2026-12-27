// @vitest-environment jsdom
/**
 * @file   src/react/Podium.test.tsx
 * @brief  The podium block: steps, rows, winners and prizes (K274).
 *
 * Responsibility: one placed is one step and never an empty one; three are in place order in the DOM; a tie shares the
 *                 number and the step; a fourth is not drawn; the viewer's place is marked; a name is whole with its
 *                 title; the figure is the project's; the winners row is the kit's scroll box with no "+N" button;
 *                 the prizes give the project's state text; the block has no text of its own and every class and
 *                 attribute it sets is `sk-` prefixed. The sheet's rules (order, tokens, reduced motion) are
 *                 ../../tests/block-sheets-css.test.ts. Heights are the CSS's: jsdom lays nothing out.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K274).
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as leastRows from '../leastRows.js';
import { Podium, type PodiumPlaced } from './Podium.js';

vi.mock('../leastRows.js', async (original) => ({
  ...(await original<typeof leastRows>()),
  watchLeastRows: vi.fn(() => () => undefined),
}));

afterEach(cleanup);

const ONE: PodiumPlaced = { key: 'a', place: 1, name: 'Ana' };
const TWO: PodiumPlaced = { key: 'b', place: 2, name: 'Bo' };
const THREE: PodiumPlaced = { key: 'c', place: 3, name: 'Cy' };
const figure = (p: { readonly name: string }): string => `fig-${p.name}`;

function steps(
  placed: readonly PodiumPlaced[],
  extra: { own?: string; form?: 'steps' | 'rows' } = {},
): ReturnType<typeof render> {
  return render(<Podium label="The podium" placed={placed} figure={figure} {...extra} />);
}

const items = (): HTMLElement[] => screen.getAllByRole('listitem');

describe('Podium steps', () => {
  it('draws one placed as one step, never an empty step', () => {
    steps([ONE]);
    expect(items()).toHaveLength(1);
    const list = screen.getByRole('list', { name: 'The podium' });
    expect(list.getAttribute('data-sk-block')).toBe('podium');
    expect(list.getAttribute('data-sk-form')).toBe('steps');
  });

  it('keeps place order in the DOM (the first at the middle is the sheet’s order)', () => {
    steps([ONE, TWO, THREE]);
    expect(items().map((r) => r.getAttribute('data-sk-place'))).toEqual(['1', '2', '3']);
    expect(items().map((r) => r.getAttribute('data-sk-step'))).toEqual(['1', '2', '3']);
  });

  it('shows equal places as given, on the step of their number', () => {
    steps([ONE, { key: 'd', place: 1, name: 'Di' }, { key: 'e', place: 3, name: 'Ed' }]);
    const base = (r: HTMLElement): string | null =>
      r.querySelector('.sk-podium-base')?.textContent ?? null;
    expect(items().map(base)).toEqual(['1', '1', '3']);
    expect(items().map((r) => r.getAttribute('data-sk-step'))).toEqual(['1', '1', '3']);
  });

  it('stands a place past the third on the third step and draws no fourth', () => {
    steps([ONE, TWO, { key: 'x', place: 7, name: 'Xi' }, { key: 'y', place: 8, name: 'Yu' }]);
    expect(items()).toHaveLength(3);
    expect(items()[2]?.getAttribute('data-sk-step')).toBe('3');
    expect(screen.queryByText('Yu')).toBeNull();
  });

  it('marks the viewer’s place and only theirs', () => {
    steps([ONE, TWO, THREE], { own: 'b' });
    const own = items().filter((r) => r.hasAttribute('data-sk-mine'));
    expect(own).toHaveLength(1);
    expect(own[0]?.textContent).toContain('Bo');
  });

  it('gives the name whole with the full name as its title, and the project’s figure', () => {
    const name = 'A very long name that is cut by the sheet';
    steps([{ key: 'l', place: 1, name }]);
    expect(screen.getByTitle(name).textContent).toBe(name);
    expect(screen.getByText(`fig-${name}`)).toBeTruthy();
  });
});

describe('Podium forms and words', () => {
  it('takes the rows form where the project forces it', () => {
    steps([ONE, TWO], { form: 'rows' });
    expect(screen.getByRole('list').getAttribute('data-sk-form')).toBe('rows');
  });

  it('has no text of its own: only the project’s words and the place numbers are in it', () => {
    const { container } = steps([ONE, TWO, THREE]);
    expect(container.textContent).toBe('fig-AnaAna1fig-BoBo2fig-CyCy3');
  });

  it('sets only sk- classes and attributes (the list item’s own value excepted)', () => {
    const { container } = steps([ONE, TWO], { own: 'a' });
    for (const el of container.querySelectorAll('*')) {
      for (const c of el.classList) expect(c).toMatch(/^sk-/);
      for (const a of el.getAttributeNames()) {
        expect(a).toMatch(/^(data-sk-|class$|title$|aria-label$|value$)/);
      }
    }
  });
});

describe('Podium winners', () => {
  const winners = Array.from({ length: 36 }, (_, i) => ({
    key: `w${String(i)}`,
    name: `W${String(i)}`,
  }));

  it('shows every winner in the kit’s scroll box, with no "+N" button', () => {
    const { container } = render(
      <Podium form="winners" label="The winners" winners={winners} figure={figure} />,
    );
    expect(container.querySelector('.sk-scroll-box')).not.toBeNull();
    expect(items()).toHaveLength(36);
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.textContent).not.toMatch(/\+\d|more/i);
  });

  it('marks the viewer and staggers the jump by place in the row', () => {
    render(
      <Podium form="winners" label="The winners" winners={winners} own="w1" figure={figure} />,
    );
    const rows = items();
    expect(rows[1]?.hasAttribute('data-sk-mine')).toBe(true);
    expect(rows[0]?.style.getPropertyValue('--sk-podium-delay')).toBe('0ms');
    expect(rows[2]?.style.getPropertyValue('--sk-podium-delay')).toBe('180ms');
  });
});

describe('Podium prizes', () => {
  it('gives each prize’s label, the project’s state and the holder where there is one', () => {
    render(
      <Podium
        form="prizes"
        label="The prizes"
        prizes={[
          { key: 'p1', label: 'Prize 1', state: 'in play' },
          { key: 'p2', label: 'Prize 2', state: 'case 9', holder: <b>Ana</b> },
        ]}
      />,
    );
    const rows = items();
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toBe('Prize 1in play');
    expect(rows[1]?.textContent).toBe('Prize 2case 9Ana');
    expect(within(rows[1] as HTMLElement).getByText('Ana').tagName).toBe('B');
    expect(screen.getByRole('list', { name: 'The prizes' }).className).toContain('sk-plain-list');
  });
});
