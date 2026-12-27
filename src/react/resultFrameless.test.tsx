// @vitest-environment jsdom
/**
 * @file   src/react/resultFrameless.test.tsx
 * @brief  The result frame without the kit's card around its parts (v0.54.0, K144).
 *
 * Responsibility: with `frameless` the frame says `data-sk-frame="none"`, without it it says
 *                 nothing; css/frames-frameless.css takes border, ground and radius from the first
 *                 part, the middle card, "more" and the dense variant's one card (the stylesheet's own text
 *                 is pinned in tests/frame-css.test.ts).
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ResultFrame, type ResultFrameProps } from './ResultFrame.js';

afterEach(() => {
  cleanup();
});

const props: ResultFrameProps = {
  headline: 'Final placement',
  placings: <ol />,
  signature: 'final',
};

describe('the frameless result', () => {
  it('says so on the frame, and says nothing without it', () => {
    render(<ResultFrame {...props} frameless />);
    expect(screen.getByTestId('result').dataset['skFrame']).toBe('none');
    cleanup();
    render(<ResultFrame {...props} />);
    expect(screen.getByTestId('result').dataset['skFrame']).toBeUndefined();
    cleanup();
    render(<ResultFrame {...props} frameless={false} />);
    expect(screen.getByTestId('result').dataset['skFrame']).toBeUndefined();
  });
});
