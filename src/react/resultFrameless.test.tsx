// @vitest-environment jsdom
/**
 * @file   src/react/resultFrameless.test.tsx
 * @brief  The result frame without the kit's card around its parts (v0.54.0, K144).
 *
 * Responsibility: with `frameless` the frame says `data-sk-frame="none"`, without it it says
 *                 nothing; css/frames-frameless.css takes border, ground and radius from the first
 *                 part, the middle card, "more" and the dense variant's one card, and the side
 *                 padding from the parts, changes no height or grid, and is imported by
 *                 css/frames.css after the dense variant, so it wins at the same specificity.
 * Depends on:     vitest, jsdom, @testing-library/react, node:fs
 * Source:         new in the kit.
 */
import { readFileSync } from 'node:fs';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ResultFrame, type ResultFrameProps } from './ResultFrame.js';

afterEach(() => {
  cleanup();
});

const props: ResultFrameProps = {
  game: 'bingo',
  headline: 'Final placement',
  placings: <ol />,
  signature: 'final',
};

// By path from the repository's root: under jsdom `URL` is jsdom's, which node:fs refuses.
const read = (path: string): string => readFileSync(path, 'utf8');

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

  it('takes the card from every part and changes no height or grid', () => {
    const css = read('css/frames-frameless.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toContain(
      "[data-sk-frame='none'] :is(.sk-result-first, .sk-result-middle, .sk-result-more)",
    );
    for (const declaration of ['border: 0;', 'border-radius: 0;', 'background: none;']) {
      expect(css).toContain(declaration);
    }
    expect(css).toContain('padding-inline: 0;');
    expect(css).not.toMatch(/height|grid|margin|min-/);
  });

  it('comes after the dense variant in frames.css, so it wins at the same specificity', () => {
    const frames = read('css/frames.css');
    expect(frames.indexOf("@import './frames-frameless.css';")).toBeGreaterThan(
      frames.indexOf("@import './frames-dense.css';"),
    );
  });
});
