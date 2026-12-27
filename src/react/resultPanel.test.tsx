// @vitest-environment jsdom
/**
 * @file   src/react/resultPanel.test.tsx
 * @brief  The result frame as a panel inside a screen (Bingo R4, v0.11.0).
 *
 * Responsibility: with `panel`, the headline is a heading of the level the game gives (never
 *                 the page's h1) and the frame says `data-sk-variant="panel"`; the stylesheet's wrapping
 *                 rules are pinned in tests/frame-css.test.ts. Without it the frame is the page it
 *                 was.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         seasonal-bingo-royale apps/web/src/minTextSize.test.ts at 5c613c0 (its podium
 *                 rule: no `overflow-wrap: anywhere`)
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ResultFrame, type ResultFrameProps } from './ResultFrame.js';

afterEach(() => {
  cleanup();
});

const props: ResultFrameProps = {
  headline: 'Final placement',
  reveal: <p>podium</p>,
  placings: <ol />,
  signature: 'final',
};

describe('the result as a panel', () => {
  it('heads the panel at the game’s level and names its variant', () => {
    // Plain queries: role queries are slow in jsdom, and the heading is plain markup.
    const { container } = render(<ResultFrame {...props} panel={{ level: 3 }} />);
    expect(container.querySelector('h3')?.textContent).toBe('Final placement');
    expect(container.querySelector('h1')).toBeNull();
    expect(screen.getByTestId('result').dataset['skVariant']).toBe('panel');
  });

  it('stays the page it was without it: an h1, the page variant', () => {
    const { container } = render(<ResultFrame {...props} />);
    expect(container.querySelector('h1')?.textContent).toBe('Final placement');
    expect(screen.getByTestId('result').dataset['skVariant']).toBe('page');
  });
});
