// @vitest-environment jsdom
/**
 * @file   src/react/ownMarks.test.tsx
 * @brief  `Ranking` and `Podium` take the game's own test id and hover title on their outer element (K357).
 *
 * Responsibility: `data-testid` and `title` stand on the block's outer element, beside the class the game gives; a block
 *                 given none carries neither attribute. (K350 and K356 are the other blocks, each in its own test.)
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K357); the wish of the games for marks on every block.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Podium } from './Podium.js';
import { Ranking } from './Ranking.js';

afterEach(cleanup);

const rows = [{ key: 'a', place: 1 }];

describe('the game’s own marks on the result blocks (K357)', () => {
  it('stand on the ranking, in its list form and its scrolling one', () => {
    const view = render(
      <Ranking
        label="Standings"
        rows={rows}
        renderRow={() => 'Player 1'}
        data-testid="standings"
        title="The standings"
        className="game-standings"
      />,
    );
    const el = screen.getByTestId('standings');
    expect(el.getAttribute('title')).toBe('The standings');
    expect(el.className).toContain('sk-ranking game-standings');
    view.rerender(
      <Ranking
        label="Standings"
        rows={rows}
        renderRow={() => 'Player 1'}
        scroll={false}
        data-testid="standings"
        title="The standings"
      />,
    );
    expect(screen.getByTestId('standings').getAttribute('title')).toBe('The standings');
  });

  it('stand on the podium, and are not there where none are given', () => {
    const view = render(
      <Podium
        label="Podium"
        placed={[{ key: 'a', place: 1, name: 'Player 1' }]}
        data-testid="podium"
        title="The podium"
      />,
    );
    expect(screen.getByTestId('podium').getAttribute('title')).toBe('The podium');
    view.rerender(<Podium label="Podium" placed={[{ key: 'a', place: 1, name: 'Player 1' }]} />);
    const el = document.querySelector('[data-sk-block="podium"]');
    expect(el?.hasAttribute('data-testid')).toBe(false);
    expect(el?.hasAttribute('title')).toBe(false);
  });
});
