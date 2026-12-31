// @vitest-environment jsdom
/**
 * @file   src/react/volatileMarks.test.tsx
 * @brief  Each kit part that shows a running time carries `data-sk-volatile` itself (K313).
 *
 * Responsibility: renders the start card's countdown, counted by the game and counted by the card, and the
 *                 phase strip's fill, and reads that the part that changes with time is marked, and the parts
 *                 around it are not, so a picture of the screen (`capture`) paints over the one and keeps
 *                 the rest, and no game has to remember it. The list of such parts is
 *                 docs/tools/capture-compare.md; ../../tests/volatile-components.test.ts finds a part that
 *                 reads a clock and is not in it.
 * Depends on:     vitest, @testing-library/react, ./StartCard, ./PhaseStrip
 * Source:         new in the kit (K313).
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { PhaseStrip } from './PhaseStrip.js';
import { StartCard } from './StartCard.js';

afterEach(() => {
  cleanup();
});

const PARTS = [
  { id: 'join', name: 'Join', from: 0, to: 60_000 },
  { id: 'play', name: 'Play', from: 60_000, to: 600_000 },
];

describe('the start card', () => {
  it('marks its countdown, counted by the game', () => {
    render(<StartCard season="spring" title="Spring" opensIn={9} signature="a" />);
    expect(screen.getByTestId('countdown').hasAttribute('data-sk-volatile')).toBe(true);
  });

  it('marks its countdown, counted by the card to a moment on the server’s clock', () => {
    render(
      <StartCard
        season="spring"
        title="Spring"
        opensAt={{ at: Date.now() + 90_000, offsetMs: 0 }}
        signature="b"
      />,
    );
    expect(screen.getByTestId('countdown').hasAttribute('data-sk-volatile')).toBe(true);
  });

  it('marks nothing else of the card', () => {
    const { container } = render(
      <StartCard season="spring" title="Spring" facts={['12 cases']} opensIn={9} signature="c" />,
    );
    expect(container.querySelectorAll('[data-sk-volatile]')).toHaveLength(1);
  });
});

describe('the phase strip', () => {
  it('marks the fill of the part the round is in, which grows with the time', () => {
    const { container } = render(<PhaseStrip parts={PARTS} at={30_000} label="Round" />);
    const marked = container.querySelectorAll('[data-sk-volatile]');
    expect(marked).toHaveLength(1);
    expect(marked[0]?.classList.contains('sk-phase-fill')).toBe(true);
  });

  it('has nothing to mark without the round’s timing', () => {
    const { container } = render(<PhaseStrip parts={PARTS} at={null} label="Round" />);
    expect(container.querySelectorAll('[data-sk-volatile]')).toHaveLength(0);
  });
});
