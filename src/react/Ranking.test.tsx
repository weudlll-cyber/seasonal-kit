// @vitest-environment jsdom
/**
 * @file   src/react/Ranking.test.tsx
 * @brief  The ranking block (K274): rows as given, the own row marked once, marks, groups, the table form.
 *
 * Responsibility: the rows come in the order given and the places as given (equal places show one number, a `null`
 *                 place none, nothing is sorted or renumbered); `own` sets `data-sk-own` on exactly one row and no
 *                 copy of it exists; `marks` set their data attributes; `groups` put a divider with the project's
 *                 label before each group, rows in no group first; `more` calls back and is not drawn over a state; a
 *                 `state` stands in the rows' place; the table form has the head, the place as the row's `th`, one
 *                 cell per head and `data-sk-own` on the row; `leastRows` (3 by default) reaches the box, and with
 *                 `scroll={false}` there is no box; `columns={2}` says how many rows a column holds, and never with
 *                 groups; the block draws no text of its own. Heights are the CSS's: jsdom lays nothing out.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K274).
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as leastRows from '../leastRows.js';
import { Ranking, type RankingRow } from './Ranking.js';

vi.mock('../leastRows.js', async (original) => ({
  ...(await original<typeof leastRows>()),
  watchLeastRows: vi.fn(() => () => undefined),
}));

interface Row extends RankingRow {
  readonly name: string;
  readonly points: number;
}

const ROWS: readonly Row[] = [
  { key: 'a', place: 1, name: 'Ada', points: 30, marks: { medal: 1, moved: true } },
  { key: 'b', place: 2, name: 'Bo', points: 20, marks: { medal: 2 } },
  { key: 'c', place: 2, name: 'Cy', points: 20, marks: { medal: 2 } },
  { key: 'd', place: 4, name: 'Di', points: 10 },
  { key: 'e', place: null, name: 'Ed', points: 0, marks: { out: true } },
];

const list = (extra: object = {}): ReturnType<typeof render> =>
  render(
    <Ranking
      rows={ROWS}
      label="Standings"
      renderRow={(r: Row) => r.name}
      figure={(r: Row) => String(r.points)}
      {...extra}
    />,
  );

const rowsOf = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[data-sk-row]')];

beforeEach(() => {
  vi.mocked(leastRows.watchLeastRows).mockClear();
});

afterEach(cleanup);

describe('Ranking rows', () => {
  it('shows the rows in the order given and the places as given, equal places with one number', () => {
    list();
    const rows = rowsOf();
    expect(rows.map((r) => r.querySelector('.sk-rank-body')?.textContent)).toEqual([
      'Ada',
      'Bo',
      'Cy',
      'Di',
      'Ed',
    ]);
    expect(rows.map((r) => r.querySelector('.sk-rank-place')?.textContent)).toEqual([
      '1',
      '2',
      '2',
      '4',
      '',
    ]);
    expect(rows.map((r) => r.getAttribute('data-sk-place'))).toEqual(['1', '2', '2', '4', null]);
    expect(rows.map((r) => r.querySelector('.sk-rank-figure')?.textContent)).toEqual([
      '30',
      '20',
      '20',
      '10',
      '0',
    ]);
  });

  it('is a named list', () => {
    list();
    expect(screen.getByRole('list', { name: 'Standings' })).not.toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });

  it('sets data-sk-own on exactly one row and keeps no copy of it', () => {
    const { container } = list({ own: 'c' });
    expect(container.querySelectorAll('[data-sk-own]')).toHaveLength(1);
    expect(rowsOf()[2]?.hasAttribute('data-sk-own')).toBe(true);
    expect(container.querySelectorAll('[data-sk-row]')).toHaveLength(ROWS.length);
    expect(container.innerHTML).not.toContain('own-pin');
  });

  it('sets none when no row is the viewer’s', () => {
    const { container } = list();
    expect(container.querySelector('[data-sk-own]')).toBeNull();
  });
});

describe('Ranking marks', () => {
  it('draws the marks as data attributes, and only the ones set', () => {
    list();
    const [ada, bo, , di, ed] = rowsOf();
    expect(ada?.getAttribute('data-sk-medal')).toBe('1');
    expect(ada?.hasAttribute('data-sk-moved')).toBe(true);
    expect(bo?.getAttribute('data-sk-medal')).toBe('2');
    expect(bo?.hasAttribute('data-sk-moved')).toBe(false);
    expect(di?.hasAttribute('data-sk-medal')).toBe(false);
    expect(ed?.hasAttribute('data-sk-out')).toBe(true);
    expect(ada?.hasAttribute('data-sk-out')).toBe(false);
  });

  it('draws no text of its own', () => {
    const { container } = list({ own: 'a' });
    // The place, the body and the figure of each row, and nothing else.
    expect(container.textContent).toBe('1Ada302Bo202Cy204Di10Ed0');
    expect(within(container).queryAllByRole('button')).toHaveLength(0);
  });
});

describe('Ranking groups, state and more', () => {
  it('puts a divider with the label before each group, rows in no group first', () => {
    const { container } = list({
      groups: [
        { label: 'Still in', keys: ['a', 'b', 'c'] },
        { label: 'Out in the cut', keys: ['e'] },
      ],
    });
    const items = [...container.querySelectorAll('ol > li')].map((li) => li.textContent);
    expect(items).toEqual([
      '4Di10',
      'Still in',
      '1Ada30',
      '2Bo20',
      '2Cy20',
      'Out in the cut',
      'Ed0',
    ]);
    expect(container.querySelectorAll('.sk-rank-divider')).toHaveLength(2);
  });

  it('calls back from the one button after the rows, with the words given', () => {
    const onMore = vi.fn();
    list({ more: { label: 'Show 50 more', onMore } });
    fireEvent.click(screen.getByRole('button', { name: 'Show 50 more' }));
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  it('stands a state in the rows’ place, and draws no more button over it', () => {
    const { container } = list({
      state: { status: 'empty', children: 'Nobody is placed yet.' },
      more: { label: 'More', onMore: vi.fn() },
    });
    expect(screen.getByText('Nobody is placed yet.')).not.toBeNull();
    expect(container.querySelector('[data-sk-row]')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('Ranking table form', () => {
  const table = (extra: object = {}): ReturnType<typeof render> =>
    render(
      <Ranking
        form="table"
        rows={ROWS}
        label="Leaderboard"
        placeHead="Place"
        heads={[
          { id: 'name', head: 'Player' },
          { id: 'points', head: 'Points', align: 'end' },
        ]}
        cell={(r: Row, id: string) => (id === 'name' ? r.name : String(r.points))}
        {...extra}
      />,
    );

  it('has the head, the place as the row’s th and one cell per head', () => {
    table({ own: 'b' });
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Place',
      'Player',
      'Points',
    ]);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(ROWS.length);
    const first = within(rows[0] as HTMLElement);
    expect(first.getByRole('rowheader').textContent).toBe('1');
    expect(first.getAllByRole('cell').map((c) => c.textContent)).toEqual(['Ada', '30']);
    expect(first.getAllByRole('cell')[1]?.getAttribute('data-sk-align')).toBe('end');
    expect(document.querySelectorAll('tr[data-sk-own]')).toHaveLength(1);
    expect(screen.getByRole('table', { name: 'Leaderboard' })).not.toBeNull();
  });

  it('is the root’s form, and a group’s divider is one row across the table', () => {
    const { container } = table({ groups: [{ label: 'Still in', keys: ['a'] }] });
    expect(container.querySelector('[data-sk-block="ranking"]')?.getAttribute('data-sk-form')).toBe(
      'table',
    );
    expect(container.querySelector('tr.sk-rank-divider td')?.getAttribute('colspan')).toBe('3');
  });
});

describe('Ranking box', () => {
  it('is a scroll box that keeps 3 rows by default, and the rows asked for', () => {
    const { container, rerender } = list();
    const box = container.querySelector('[data-sk-block="ranking"]') as HTMLElement;
    expect(box.className).toBe('sk-scroll-box sk-ranking');
    expect(leastRows.watchLeastRows).toHaveBeenCalledWith(box, 3);
    rerender(
      <Ranking rows={ROWS} label="Standings" renderRow={(r: Row) => r.name} leastRows={5} />,
    );
    expect(leastRows.watchLeastRows).toHaveBeenLastCalledWith(box, 5);
  });

  it('is no scroll box with scroll false, so a Panel’s body is the one that scrolls', () => {
    const { container } = list({ scroll: false });
    expect(container.querySelector('.sk-scroll-box')).toBeNull();
    expect(container.querySelector('[data-sk-block="ranking"]')?.className).toBe('sk-ranking');
    expect(leastRows.watchLeastRows).not.toHaveBeenCalled();
  });

  it('says how many rows a column holds for two columns, one column otherwise, and never with groups', () => {
    const { container, rerender } = list({ columns: 2 });
    const ol = (): HTMLElement => container.querySelector('ol') as HTMLElement;
    expect(ol().getAttribute('data-sk-columns')).toBe('2');
    expect(ol().style.getPropertyValue('--sk-rank-rows')).toBe('3');
    rerender(<Ranking rows={ROWS} label="Standings" renderRow={(r: Row) => r.name} />);
    expect(ol().getAttribute('data-sk-columns')).toBe('1');
    expect(ol().style.getPropertyValue('--sk-rank-rows')).toBe('');
    rerender(
      <Ranking
        rows={ROWS}
        label="Standings"
        renderRow={(r: Row) => r.name}
        columns={2}
        groups={[{ label: 'All', keys: ['a'] }]}
      />,
    );
    expect(ol().getAttribute('data-sk-columns')).toBe('1');
  });
});
