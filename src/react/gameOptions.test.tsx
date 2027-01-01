// @vitest-environment jsdom
/**
 * @file   src/react/gameOptions.test.tsx
 * @brief  The options `Panel`, `Ranking` and `Podium` take so that a game's swap changes none of its words or looks (K364).
 *
 * Responsibility: each option does what it says, and without it the block is what it was: a row's, step's, winner's and
 *                 prize's own attributes (the kit's marks stay the kit's), the place cell's text, a table with no place
 *                 column and a column's class, the group label hidden from a screen reader, names cut with an ellipsis, the
 *                 `more` button's marks, a step's season, the viewer's cheer off, a panel named apart from its heading, its
 *                 own heading id and look, level 1, the body that never scrolls, and a ref on the section.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K364); the step A inventories of Bingo, Cases and Mini Games of 2027-01-01.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Panel } from './Panel.js';
import { Podium } from './Podium.js';
import { Ranking, type RankRowBase } from './Ranking.js';

afterEach(cleanup);

const first: RankRowBase = {
  key: 'a',
  place: 1,
  attrs: { 'data-testid': 'standing-a', 'data-points': 40, className: 'is-own' },
};
const rows: RankRowBase[] = [first, { key: 'b', place: null }];

describe('Ranking options', () => {
  it('puts a row’s own attributes on the row, after the kit’s class and under the kit’s marks', () => {
    render(
      <Ranking
        label="Standings"
        rows={[{ ...first, attrs: { ...first.attrs, 'data-sk-row': 'game', title: 'first' } }]}
        own="a"
        renderRow={() => 'A'}
        scroll={false}
      />,
    );
    const row = screen.getByTestId('standing-a');
    expect(row.tagName).toBe('LI');
    expect(row.className).toBe('sk-rank-row is-own');
    expect(row.getAttribute('data-points')).toBe('40');
    expect(row.getAttribute('title')).toBe('first');
    expect(row.getAttribute('data-sk-row')).toBe('');
    expect(row.hasAttribute('data-sk-own')).toBe(true);
  });

  it('puts them on a table row too, and a row with none has none', () => {
    render(
      <Ranking
        form="table"
        label="Leaders"
        rows={rows}
        columns={[{ id: 'n', head: 'Name' }]}
        renderCells={() => ['x']}
        scroll={false}
      />,
    );
    expect(screen.getByTestId('standing-a').tagName).toBe('TR');
    const plain = document.querySelectorAll('tbody tr')[1];
    expect(plain?.hasAttribute('class')).toBe(false);
    expect(plain?.hasAttribute('data-testid')).toBe(false);
  });
});

describe('Ranking options for the place and the table', () => {
  it('shows the game’s text in the place cell, for a place and for none, and the number otherwise', () => {
    const { rerender } = render(
      <Ranking label="S" rows={rows} renderRow={() => 'A'} scroll={false} />,
    );
    const cells = (): string[] =>
      [...document.querySelectorAll('.sk-rank-place')].map((c) => c.textContent);
    expect(cells()).toEqual(['1', '']);
    rerender(
      <Ranking
        label="S"
        rows={rows}
        renderRow={() => 'A'}
        scroll={false}
        placeText={(row, i) =>
          row.place === null ? `no place ${String(i)}` : `#${String(row.place)}`
        }
      />,
    );
    expect(cells()).toEqual(['#1', 'no place 1']);
  });

  it('takes the place column out of a table, and gives a column the game’s class', () => {
    const { rerender } = render(
      <Ranking
        form="table"
        label="T"
        placeHead="#"
        rows={rows}
        columns={[{ id: 'n', head: 'Name', className: 'round-col-num' }]}
        renderCells={() => ['x']}
        scroll={false}
      />,
    );
    expect(document.querySelectorAll('.sk-rank-place')).toHaveLength(3);
    expect(document.querySelector('th.round-col-num')?.textContent).toBe('Name');
    expect(document.querySelector('td.round-col-num')?.textContent).toBe('x');
    rerender(
      <Ranking
        form="table"
        label="T"
        placeColumn={false}
        rows={rows}
        groups={[{ label: 'All', keys: ['a', 'b'] }]}
        columns={[{ id: 'n', head: 'Name' }]}
        renderCells={() => ['x']}
        scroll={false}
      />,
    );
    expect(document.querySelectorAll('.sk-rank-place')).toHaveLength(0);
    expect(document.querySelectorAll('thead th')).toHaveLength(1);
    expect(document.querySelectorAll('tbody tr:not(.sk-rank-divider) > *')).toHaveLength(2);
    expect(document.querySelector('.sk-rank-divider td')?.getAttribute('colspan')).toBe('1');
  });
});

describe('Ranking options for the names, the groups and the button', () => {
  it('hides a group’s label from a screen reader only where asked', () => {
    const groups = [{ label: 'Still in', keys: ['a'] }];
    const { rerender } = render(
      <Ranking label="S" rows={rows} groups={groups} renderRow={() => 'A'} scroll={false} />,
    );
    expect(document.querySelector('.sk-rank-divider')?.hasAttribute('aria-hidden')).toBe(false);
    rerender(
      <Ranking
        label="S"
        rows={rows}
        groups={groups}
        dividerHidden
        renderRow={() => 'A'}
        scroll={false}
      />,
    );
    expect(document.querySelector('.sk-rank-divider')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('marks the list for names cut with an ellipsis, and the more button with what the game needs', () => {
    const onMore = vi.fn();
    const view = render(
      <Ranking label="S" rows={rows} renderRow={() => 'A'} scroll={false} names="ellipsis" />,
    );
    expect(document.querySelector('.sk-ranking')?.getAttribute('data-sk-names')).toBe('ellipsis');
    view.rerender(
      <Ranking
        label="S"
        rows={rows}
        renderRow={() => 'A'}
        scroll={false}
        more={{
          label: 'All placings (2)',
          onMore,
          expanded: false,
          controls: 'all',
          className: 'round-toggle',
          'data-testid': 'all-placings',
        }}
      />,
    );
    expect(document.querySelector('.sk-ranking')?.hasAttribute('data-sk-names')).toBe(false);
    const button = screen.getByTestId('all-placings');
    expect(button.className).toBe('sk-btn round-toggle');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-controls')).toBe('all');
    button.click();
    expect(onMore).toHaveBeenCalledOnce();
  });
});

describe('Podium options', () => {
  const placed = [
    {
      key: 'a',
      place: 1,
      name: <b>Ana</b>,
      tone: 'autumn' as const,
      attrs: { 'data-testid': 'top-1' },
    },
    { key: 'b', place: 2, name: 'Ben' },
  ];

  it('takes a step’s own attributes, its season and a name that is markup', () => {
    render(<Podium label="Top" placed={placed} own="a" />);
    const step = screen.getByTestId('top-1');
    expect(step.className).toBe('sk-podium-step');
    expect(step.getAttribute('data-sk-tone')).toBe('autumn');
    expect(step.hasAttribute('data-sk-viewer')).toBe(true);
    expect(step.querySelector('b')?.textContent).toBe('Ana');
    const second = document.querySelectorAll('.sk-podium-step')[1];
    expect(second?.hasAttribute('data-sk-tone')).toBe(false);
  });

  it('takes a winner’s and a prize’s own attributes and the winners’ more button marks', () => {
    render(
      <Podium
        label="Top"
        winners={{
          label: 'Winners',
          items: [
            { key: 'w', name: 'Wu', attrs: { 'data-testid': 'winner-w', className: 'cheer' } },
          ],
          more: { label: '+2 more', onMore: () => undefined, expanded: true, controls: 'rest' },
        }}
        prizes={{
          label: 'Prizes',
          items: [{ key: 'p', label: 'Cup', state: 'open', attrs: { 'data-testid': 'prize-p' } }],
        }}
      />,
    );
    expect(screen.getByTestId('winner-w').className).toBe('cheer');
    expect(screen.getByTestId('prize-p').tagName).toBe('LI');
    const more = screen.getByRole('button', { name: '+2 more' });
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(more.getAttribute('aria-controls')).toBe('rest');
    expect(more.hasAttribute('data-testid')).toBe(false);
  });

  it('keeps the viewer’s cheer unless it is asked off', () => {
    const view = render(<Podium label="Top" placed={placed} />);
    expect(document.querySelector('[data-sk-block="podium"]')?.hasAttribute('data-sk-cheer')).toBe(
      false,
    );
    view.rerender(<Podium label="Top" placed={placed} cheer={false} />);
    expect(document.querySelector('[data-sk-block="podium"]')?.getAttribute('data-sk-cheer')).toBe(
      'off',
    );
  });
});

describe('Panel options', () => {
  it('is named by its aria-label where the game gives one, and by its heading otherwise', () => {
    const view = render(
      <Panel title="Top of the round" level={3} aria-label="Round recap">
        body
      </Panel>,
    );
    const region = screen.getByRole('region', { name: 'Round recap' });
    expect(region.hasAttribute('aria-labelledby')).toBe(false);
    view.rerender(
      <Panel title="Top of the round" level={3}>
        body
      </Panel>,
    );
    expect(screen.getByRole('region', { name: 'Top of the round' })).toBeTruthy();
  });

  it('takes the heading’s id and look, and level 1', () => {
    render(
      <Panel title="Summary" level={1} titleId="standings-title" titleLook="plain">
        body
      </Panel>,
    );
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.id).toBe('standings-title');
    expect(heading.getAttribute('data-sk-title-look')).toBe('plain');
    expect(screen.getByRole('region').getAttribute('aria-labelledby')).toBe('standings-title');
  });
});

describe('Panel options for the body and the section', () => {
  it('has a body that never scrolls and is no Tab stop with scroll={false}', () => {
    const view = render(
      <Panel label="Patterns" data-testid="patterns">
        <p>rows</p>
      </Panel>,
    );
    expect(document.querySelector('.sk-panel-body.sk-scroll-box')).not.toBeNull();
    view.rerender(
      <Panel label="Patterns" scroll={false} data-testid="patterns">
        <p>rows</p>
      </Panel>,
    );
    const body = document.querySelector('.sk-panel-body');
    expect(body?.classList.contains('sk-scroll-box')).toBe(false);
    expect(body?.hasAttribute('tabindex')).toBe(false);
    expect(screen.getByRole('region', { name: 'Patterns' })).toBe(screen.getByTestId('patterns'));
  });

  it('gives the section to a ref', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Panel label="Sheet" id="focus-panel" ref={ref}>
        body
      </Panel>,
    );
    expect(ref.current?.tagName).toBe('SECTION');
    expect(ref.current?.id).toBe('focus-panel');
  });
});
