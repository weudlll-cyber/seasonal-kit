/**
 * @file   src/react/Figure.tsx
 * @brief  The player figure, drawn by `figureSvg` (K153).
 *
 * Responsibility: one image of a player's figure from its `code` (as the website sends it) or a
 *                 `spec`; `view` is 'full' (the default) or 'bust' (head and shoulders, for lists
 *                 and chat). `size` is the height (a number is CSS px; a string any CSS length),
 *                 the width follows the view (3:4 full, square bust). The game passes the
 *                 accessible `name` ("Walter's figure"); `decorative` hides it where the name
 *                 stands beside it, and then needs neither `name` nor `size` (v0.64.4). A code that does not parse falls back to
 *                 `randomFigure(fallbackSeed)` when a seed is given (the website user id), else
 *                 nothing is drawn. `expression` overrides the stored expression for a moment (a
 *                 game shows 'laugh' when the player wins); `pose` is 'default' or 'cheer' (since v0.58.0).
 *                 It is an <img> of a `data:` URL (the kit's CSP allows `data:` images): no HTML is
 *                 set from a string, and each figure is a document of its own. A later animation
 *                 task, which moves the SVG's groups, draws it inline instead (BACKLOG 144).
 * Source:         new in the kit (K153); shaped as ./SeasonIcon.tsx and ./Ball.tsx.
 */
import type { ReactElement } from 'react';

import type { FigureExpression, FigureSpec } from '../figureCatalogue.js';
import { parseFigure } from '../figureCode.js';
import { randomFigure } from '../figureRandom.js';
import { figureSvg, type FigurePose, type FigureView } from '../figureSvg.js';

// The height: CSS px, or any CSS length as text.
type Size = number | string;

// A figure that says who it is needs its name and its height. A `decorative` one (the name stands
// beside it already: say nothing) needs neither (since v0.64.4): without `size` the caller's
// stylesheet sets the height.
type FigureSaid =
  | { readonly decorative?: boolean; readonly name: string; readonly size: Size }
  | { readonly decorative: true; readonly name?: string; readonly size?: Size };

export type FigureProps = FigureSaid & {
  // The figure's code, as the website sends it; or a `spec` instead.
  readonly code?: string;
  readonly spec?: FigureSpec;
  readonly view?: FigureView;
  // Drawn when `code` does not parse: `randomFigure(fallbackSeed)`.
  readonly fallbackSeed?: string;
  readonly expression?: FigureExpression;
  readonly pose?: FigurePose;
  readonly className?: string;
};

function specOf(p: FigureProps): FigureSpec | undefined {
  if (p.spec !== undefined) return p.spec;
  const parsed = parseFigure(p.code);
  if (parsed !== undefined) return parsed;
  return p.fallbackSeed === undefined ? undefined : randomFigure(p.fallbackSeed);
}

export function Figure(p: FigureProps): ReactElement | null {
  const spec = specOf(p);
  if (spec === undefined) return null;
  const view = p.view ?? 'full';
  const svg = figureSvg(spec, {
    view,
    ...(p.expression === undefined ? {} : { expression: p.expression }),
    ...(p.pose === undefined ? {} : { pose: p.pose }),
  });
  return (
    <img
      className={['sk-figure', p.className].filter(Boolean).join(' ')}
      src={`data:image/svg+xml,${encodeURIComponent(svg)}`}
      data-sk-view={view}
      style={{
        ...(p.size === undefined ? {} : { height: p.size }),
        width: 'auto',
        aspectRatio: view === 'bust' ? '1 / 1' : '3 / 4',
      }}
      draggable={false}
      {...(p.decorative === true ? { alt: '', 'aria-hidden': true } : { alt: p.name })}
    />
  );
}
