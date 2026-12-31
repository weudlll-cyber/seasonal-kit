// @vitest-environment jsdom
/**
 * @file   src/react/Podium.test.tsx
 * @brief  `Podium`: the placed players as given, never padded, the own step marked, winners and prizes as given (K324).
 *
 * Responsibility: one placed player stands alone (no empty step); three keep the place order in the DOM and take slots
 *                 1, 2, 3 (the visual order is CSS's); a fourth is not shown; equal places keep their shared number; `own`
 *                 marks exactly one step; the figure and the note are the project's; `form="rows"` is set on the list;
 *                 `winners` shows the items and a `more` button with the project's label that answers; `prizes` show the
 *                 state text as given; no word of the kit's own appears; every class and attribute is `sk-` prefixed.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K324).
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Podium, type PodiumPlaced } from './Podium.js';

afterEach(cleanup);

const THREE: readonly PodiumPlaced[] = [
  { key: 'a', place: 1, name: 'Ada', figure: <i>A</i>, note: '30' },
  { key: 'b', place: 2, name: 'Bo' },
  { key: 'c', place: 3, name: 'Cy' },
];

const steps = (container: HTMLElement): Element[] => [
  ...container.querySelectorAll('.sk-podium-step'),
];

describe('Podium, the placed players', () => {
  it('stands one player alone, with no empty step', () => {
    const { container } = render(<Podium label="Winners" placed={THREE.slice(0, 1)} />);
    expect(steps(container)).toHaveLength(1);
  });

  it('keeps the place order in the DOM and gives each step its slot', () => {
    const { container } = render(<Podium label="Winners" placed={THREE} />);
    expect(steps(container).map((s) => s.getAttribute('data-sk-place'))).toEqual(['1', '2', '3']);
    expect(steps(container).map((s) => s.getAttribute('data-sk-slot'))).toEqual(['1', '2', '3']);
    expect(screen.getByRole('list', { name: 'Winners' })).toBeTruthy();
  });

  it('shows no fourth player and pads nothing', () => {
    const four = [...THREE, { key: 'd', place: 4, name: 'Di' }];
    const { container } = render(<Podium label="Winners" placed={four} />);
    expect(steps(container)).toHaveLength(3);
    expect(screen.queryByText('Di')).toBeNull();
  });

  it('keeps equal places as given', () => {
    const tie = [
      { key: 'a', place: 1, name: 'Ada' },
      { key: 'b', place: 1, name: 'Bo' },
      { key: 'c', place: 3, name: 'Cy' },
    ];
    const { container } = render(<Podium label="Winners" placed={tie} />);
    expect(steps(container).map((s) => s.querySelector('.sk-podium-base')?.textContent)).toEqual([
      '1',
      '1',
      '3',
    ]);
  });

  it('marks the own step once and draws the project figure and note', () => {
    const { container } = render(<Podium label="Winners" placed={THREE} own="b" />);
    expect(container.querySelectorAll('[data-sk-viewer]')).toHaveLength(1);
    expect(screen.getByText('Bo').closest('[data-sk-viewer]')).not.toBeNull();
    expect(container.querySelector('.sk-podium-figure i')?.textContent).toBe('A');
    expect(container.querySelector('.sk-podium-note')?.textContent).toBe(' 30');
  });

  it('sets the rows form on the list when asked', () => {
    const { container } = render(<Podium label="Winners" placed={THREE} form="rows" />);
    expect(container.querySelector('.sk-podium')?.getAttribute('data-sk-form')).toBe('rows');
    expect(container.querySelector('[data-sk-block="podium"]')).not.toBeNull();
  });
});

describe('Podium, the winners and the prizes', () => {
  it('shows the winners and a button the project words and answers', () => {
    const onMore = vi.fn();
    render(
      <Podium
        label="Winners"
        own="w1"
        winners={{
          label: 'All winners',
          items: [
            { key: 'w1', name: 'You' },
            { key: 'w2', name: 'Eli', figure: 'E' },
          ],
          more: { label: '+34 more', onMore },
        }}
      />,
    );
    expect(screen.getByRole('list', { name: 'All winners' }).children).toHaveLength(2);
    expect(screen.getByText('You').closest('[data-sk-viewer]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+34 more' }));
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  it('shows winners with no button where there is no more, and no podium where none is placed', () => {
    const { container } = render(
      <Podium label="W" winners={{ label: 'Winners', items: [{ key: 'w', name: 'Eli' }] }} />,
    );
    expect(container.querySelector('button')).toBeNull();
    expect(container.querySelector('.sk-podium')).toBeNull();
  });

  it('shows each prize with its state text as given', () => {
    const { container } = render(
      <Podium
        label="Prizes"
        prizes={{
          label: 'Prizes',
          items: [
            { key: 'p1', label: 'Gold case', holder: 'Ada', state: 'Opened', figure: '#' },
            { key: 'p2', label: 'Silver case', state: 'Waiting' },
          ],
        }}
      />,
    );
    const plaques = [...container.querySelectorAll('.sk-prizes > li')];
    expect(plaques.map((p) => p.textContent)).toEqual([
      '#Gold caseAdaOpened',
      'Silver caseWaiting',
    ]);
  });
});

describe('Podium, no word of its own', () => {
  it('draws nothing where it is given nothing, and every class is sk- prefixed', () => {
    const { container } = render(<Podium label="Winners" placed={THREE} />);
    // The names, the project's figure and note and the places: no sentence of the kit's.
    expect(container.textContent).toBe('AAda 301Bo2Cy3');
    for (const el of container.querySelectorAll('[class]')) {
      for (const name of el.classList) expect(name.startsWith('sk-')).toBe(true);
    }
    cleanup();
    expect(render(<Podium label="Nothing" />).container.textContent).toBe('');
  });
});
