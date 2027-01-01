// @vitest-environment jsdom
/**
 * @file   src/react/Ranking.test.tsx
 * @brief  `Ranking`: the server's rows as given, the own row marked, no scroll box needed (K323).
 *
 * Responsibility: the rows stand in the order given and each shows the place the server gave (equal places show the same
 *                 number, `null` none); `own` marks exactly one row and no copy of it exists; `moved`, `out` and, with
 *                 `medals`, the first three places set their marks; a group opens with its labelled divider only at its
 *                 first row; the table form has column heads, a row head for the place and a cell for each column; `more` is
 *                 a button the project words; no rows show the project's empty sentence; the list is the kit's scroll box
 *                 with the least rows (3, or the project's) and its name, and with `scroll={false}` it is none and shows
 *                 every row; no word of the kit's own appears.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K323).
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Ranking, type RankRowBase } from './Ranking.js';
import { useLeastRows } from './useLeastRows.js';
import { useScrollTabStop } from './useScrollTabStop.js';

// The hooks have their own tests; here only what the block hands them is read.
vi.mock('./useScrollTabStop.js', () => ({ useScrollTabStop: vi.fn(() => () => undefined) }));
vi.mock('./useLeastRows.js', () => ({ useLeastRows: vi.fn(() => () => undefined) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

interface Row extends RankRowBase {
  readonly name: string;
  readonly points: number;
}

const ROWS: readonly Row[] = [
  { key: 'a', place: 1, name: 'Ada', points: 30 },
  { key: 'b', place: 1, name: 'Bo', points: 30 },
  { key: 'c', place: 3, name: 'Cy', points: 20, moved: true },
  { key: 'd', place: 4, name: 'Di', points: 10, out: true },
  { key: 'e', place: null, name: 'Ed', points: 0 },
];

const rowOf = (name: string): HTMLElement => {
  const row = screen.getByText(name).closest('[data-sk-row]');
  if (row === null) throw new Error(`no row of ${name}`);
  return row as HTMLElement;
};

describe('Ranking, the list form', () => {
  it('shows the rows in the order given with the places given, ties and none included', () => {
    render(
      <Ranking
        rows={ROWS}
        label="Standings"
        renderRow={(r) => r.name}
        renderFigure={(r) => String(r.points)}
      />,
    );
    const rows = within(screen.getByRole('list', { name: 'Standings' })).getAllByRole('listitem');
    expect(rows.map((r) => r.textContent)).toEqual(['1Ada30', '1Bo30', '3Cy20', '4Di10', 'Ed0']);
    expect(rowOf('Ed').querySelector('.sk-rank-place')?.textContent).toBe('');
    expect(rowOf('Ed').hasAttribute('data-sk-place')).toBe(false);
  });

  it('marks the own row once, and no copy of it exists', () => {
    const { container } = render(
      <Ranking rows={ROWS} own="c" label="Standings" renderRow={(r) => r.name} />,
    );
    expect(container.querySelectorAll('[data-sk-own]')).toHaveLength(1);
    expect(rowOf('Cy').hasAttribute('data-sk-own')).toBe(true);
    expect(container.querySelector('[data-sk-own-pin]')).toBeNull();
    cleanup();
    const none = render(<Ranking rows={ROWS} own="zzz" label="S" renderRow={(r) => r.name} />);
    expect(none.container.querySelector('[data-sk-own]')).toBeNull();
  });

  it('sets the marks of a row: moved, out and, with medals, the first three places', () => {
    render(<Ranking rows={ROWS} medals label="Standings" renderRow={(r) => r.name} />);
    expect(rowOf('Cy').hasAttribute('data-sk-moved')).toBe(true);
    expect(rowOf('Di').hasAttribute('data-sk-out')).toBe(true);
    expect(rowOf('Ada').getAttribute('data-sk-medal')).toBe('1');
    expect(rowOf('Bo').getAttribute('data-sk-medal')).toBe('1');
    expect(rowOf('Cy').getAttribute('data-sk-medal')).toBe('3');
    expect(rowOf('Di').hasAttribute('data-sk-medal')).toBe(false);
    expect(rowOf('Ed').hasAttribute('data-sk-medal')).toBe(false);
    cleanup();
    render(<Ranking rows={ROWS} label="Standings" renderRow={(r) => r.name} />);
    expect(rowOf('Ada').hasAttribute('data-sk-medal')).toBe(false);
  });

  it('opens a group with its labelled divider at its first row only', () => {
    render(
      <Ranking
        rows={ROWS}
        label="Standings"
        renderRow={(r) => r.name}
        groups={[{ label: 'Out', keys: ['d', 'e'] }]}
      />,
    );
    const dividers = [...document.querySelectorAll('li.sk-rank-divider')];
    expect(dividers).toHaveLength(1);
    expect(dividers[0]?.textContent).toBe('Out');
    expect(dividers[0]?.nextElementSibling).toBe(rowOf('Di'));
    expect(dividers[0]?.previousElementSibling).toBe(rowOf('Cy'));
  });
});

describe('Ranking, the moved mark (K337)', () => {
  it('says a row moved up in the project words, read out in its place cell and nowhere else', () => {
    const { container } = render(
      <Ranking rows={ROWS} label="Standings" movedLabel="Moved up" renderRow={(r) => r.name} />,
    );
    const said = container.querySelectorAll('.sk-visually-hidden');
    expect(said).toHaveLength(1);
    expect(said[0]?.textContent).toBe('Moved up');
    expect(said[0]?.closest('.sk-rank-place')?.closest('[data-sk-moved]')).toBe(rowOf('Cy'));
    cleanup();
    const mute = render(<Ranking rows={ROWS} label="Standings" renderRow={(r) => r.name} />);
    expect(mute.container.querySelector('.sk-visually-hidden')).toBeNull();
  });
});

describe('Ranking, the list form: more, empty, split', () => {
  it('has a button after the rows that the project words and answers', () => {
    const onMore = vi.fn();
    render(
      <Ranking
        rows={ROWS}
        label="Standings"
        renderRow={(r) => r.name}
        more={{ label: 'Show 40 more', onMore }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show 40 more' }));
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  it('shows the project sentence for no rows, and an empty list where none is given', () => {
    const { container } = render(
      <Ranking rows={[]} label="Standings" empty="Nobody yet." renderRow={() => null} />,
    );
    expect(container.textContent).toBe('Nobody yet.');
    expect(container.querySelector('[data-sk-block="ranking"]')).toBeNull();
    cleanup();
    const bare = render(<Ranking rows={[]} label="Standings" renderRow={() => null} />);
    expect(bare.container.querySelectorAll('li')).toHaveLength(0);
  });

  it('puts the two-column form and the form on the block', () => {
    const { container } = render(
      <Ranking rows={ROWS} split={2} label="S" renderRow={(r) => r.name} />,
    );
    const block = container.querySelector('[data-sk-block="ranking"]');
    expect(block?.getAttribute('data-sk-form')).toBe('list');
    expect(block?.getAttribute('data-sk-split')).toBe('2');
  });
});

describe('Ranking, the table form', () => {
  const table = (
    <Ranking
      form="table"
      rows={ROWS}
      own="b"
      label="Match standings"
      placeHead="Place"
      columns={[
        { id: 'name', head: 'Name' },
        { id: 'points', head: 'Points', align: 'end' },
      ]}
      renderCells={(r) => [r.name, r.points]}
      groups={[{ label: 'Out', keys: ['d'] }]}
    />
  );

  it('has column heads, a row head for the place and a cell for each column', () => {
    render(table);
    const grid = screen.getByRole('table', { name: 'Match standings' });
    expect(
      within(grid)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Place', 'Name', 'Points']);
    const row = rowOf('Bo');
    expect(within(row).getByRole('rowheader').textContent).toBe('1');
    expect(
      within(row)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['Bo', '30']);
    expect(row.hasAttribute('data-sk-own')).toBe(true);
    expect(within(row).getByText('30').getAttribute('data-sk-align')).toBe('end');
  });

  it('spans the divider over every column and names the form', () => {
    const { container } = render(table);
    expect(container.querySelector('tr[role="separator"] > td')?.getAttribute('colspan')).toBe('3');
    expect(container.querySelector('[data-sk-block="ranking"]')?.getAttribute('data-sk-form')).toBe(
      'table',
    );
  });
});

describe('Ranking, its box', () => {
  it('is the kit scroll box with the least rows and a name, three rows by default', () => {
    const { container } = render(
      <Ranking rows={ROWS} label="Standings" renderRow={(r) => r.name} />,
    );
    expect(container.querySelector('[data-sk-block="ranking"]')?.classList).toContain(
      'sk-scroll-box',
    );
    expect(vi.mocked(useLeastRows)).toHaveBeenCalledWith(3);
    expect(vi.mocked(useScrollTabStop)).toHaveBeenCalledWith(undefined, 'Standings');
    cleanup();
    render(<Ranking rows={ROWS} leastRows={5} label="S" renderRow={(r) => r.name} />);
    expect(vi.mocked(useLeastRows)).toHaveBeenLastCalledWith(5);
  });

  it('is no scroll box with scroll off, and shows every row', () => {
    const { container } = render(
      <Ranking rows={ROWS} scroll={false} own="c" label="Standings" renderRow={(r) => r.name} />,
    );
    const block = container.querySelector('[data-sk-block="ranking"]');
    expect(block?.classList.contains('sk-scroll-box')).toBe(false);
    expect(block?.querySelectorAll('li')).toHaveLength(ROWS.length);
    expect(rowOf('Cy').hasAttribute('data-sk-own')).toBe(true);
  });

  it('has no word of its own and takes an id and a class', () => {
    const { container } = render(
      <Ranking
        rows={ROWS.slice(0, 1)}
        label="L"
        renderRow={(r) => r.name}
        id="board"
        className="mine"
      />,
    );
    expect(container.textContent).toBe('1Ada');
    const block = container.querySelector('[data-sk-block="ranking"]');
    expect(block?.id).toBe('board');
    expect(block?.className).toContain('mine');
    expect(block?.className).toContain('sk-ranking');
  });
});
