// @vitest-environment jsdom
/**
 * @file   src/react/ball.test.tsx
 * @brief  `<Ball>` is one named image with its label hidden from a screen reader (v0.55.0, K146).
 *
 * Responsibility: the name the game passes is the image's name; the label is shown but not read twice;
 *                 the tone, size and face are `data-sk-` attributes with the defaults of the CSS
 *                 (autumn, medium, disc); a game's own colour replaces the tone attribute and
 *                 sets `--sk-ball-tone`; a class passes through.
 * Source:         new in the kit.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Ball } from './Ball.js';

afterEach(cleanup);

describe('Ball', () => {
  it('is one image named by the game, its label shown and not read twice', () => {
    render(<Ball name="Number 7" label="B7" />);
    const ball = screen.getByRole('img', { name: 'Number 7' });
    expect(ball.textContent).toBe('B7');
    expect(ball.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });

  it('takes the defaults: autumn, medium, on a disc', () => {
    render(<Ball name="Ball" label="1" />);
    const ball = screen.getByRole('img');
    expect(ball.className).toBe('sk-ball');
    expect(ball.dataset['skTone']).toBe('autumn');
    expect(ball.dataset['skSize']).toBe('medium');
    expect(ball.dataset['skFace']).toBe('disc');
  });

  it('takes a tone, a size, a face and a class', () => {
    render(<Ball name="Ball" label="1" tone="accent" size="large" face="tone" className="mine" />);
    const ball = screen.getByRole('img');
    expect(ball.className).toBe('sk-ball mine');
    expect([ball.dataset['skTone'], ball.dataset['skSize'], ball.dataset['skFace']]).toEqual([
      'accent',
      'large',
      'tone',
    ]);
  });

  it('takes a colour of the game’s own in place of a tone', () => {
    render(<Ball name="Ball" label="1" color="#9a7fd1" tone="winter" />);
    const ball = screen.getByRole('img');
    expect(ball.dataset['skTone']).toBeUndefined();
    expect(ball.style.getPropertyValue('--sk-ball-tone')).toBe('#9a7fd1');
  });
});
