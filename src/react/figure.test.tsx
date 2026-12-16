// @vitest-environment jsdom
/**
 * @file   src/react/figure.test.tsx
 * @brief  `Figure` draws the player figure under the game's name, from a code or a spec (K153).
 *
 * Responsibility: a valid code is an image named as the game says, of figureSvg's drawing, at the
 *                 height asked with the view's width; `decorative` hides it; an invalid code falls
 *                 back to randomFigure(fallbackSeed), or draws nothing without a seed; a spec
 *                 wins over a code; `expression` reaches the drawing; a decorative figure needs
 *                 neither name nor size (v0.64.4).
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { figureCode } from '../figureCode.js';
import { randomFigure } from '../figureRandom.js';
import { figureSvg } from '../figureSvg.js';
import { Figure } from './Figure.js';

afterEach(cleanup);

const svgOf = (img: HTMLElement): string =>
  decodeURIComponent((img.getAttribute('src') ?? '').replace('data:image/svg+xml,', ''));

describe('Figure', () => {
  it('draws a code as an image named by the game, at the height asked', () => {
    const spec = randomFigure('7');
    render(<Figure code={figureCode(spec)} name="Walter's figure" size={64} />);
    const img = screen.getByRole('img', { name: "Walter's figure" });
    expect(svgOf(img)).toBe(figureSvg(spec, { view: 'full' }));
    expect(img.style.height).toBe('64px');
    expect(img.style.aspectRatio).toBe('3 / 4');
    expect(img.dataset['skView']).toBe('full');
  });

  it('as a bust, square, any CSS length; decorative hides it', () => {
    const spec = randomFigure('8');
    const { container } = render(
      <Figure spec={spec} name="Ada's figure" view="bust" size="2rem" decorative className="x" />,
    );
    expect(screen.queryByRole('img')).toBeNull();
    const img = container.querySelector('img') as HTMLImageElement;
    expect([img.alt, img.getAttribute('aria-hidden'), img.className]).toEqual([
      '',
      'true',
      'sk-figure x',
    ]);
    expect([img.style.height, img.style.aspectRatio]).toEqual(['2rem', '1 / 1']);
    expect(svgOf(img)).toBe(figureSvg(spec, { view: 'bust' }));
  });

  it('an invalid code falls back to the seed, or draws nothing', () => {
    render(<Figure code="1<script>" name="Bo's figure" size={32} fallbackSeed="42" />);
    expect(svgOf(screen.getByRole('img', { name: "Bo's figure" }))).toBe(
      figureSvg(randomFigure('42'), { view: 'full' }),
    );
    cleanup();
    const { container } = render(<Figure code="nope" name="Cy's figure" size={32} />);
    expect(container.innerHTML).toBe('');
  });

  it('a spec wins over a code, and the expression override reaches the drawing', () => {
    const spec = randomFigure('9');
    render(
      <Figure
        spec={spec}
        code={figureCode(randomFigure('10'))}
        name="Eve's figure"
        size={48}
        expression="laugh"
        pose="default"
      />,
    );
    expect(svgOf(screen.getByRole('img'))).toBe(
      figureSvg(spec, { view: 'full', expression: 'laugh' }),
    );
  });
});

describe('Figure: decorative', () => {
  it('needs no name and no size: the stylesheet sets the height', () => {
    // The `tsc` run is the other half of this: these props must typecheck.
    const { container } = render(<Figure spec={randomFigure('11')} view="bust" decorative />);
    const img = container.querySelector('img') as HTMLImageElement;
    expect([img.alt, img.style.height, img.style.aspectRatio]).toEqual(['', '', '1 / 1']);
  });
});
