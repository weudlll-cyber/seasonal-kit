/**
 * @file   showcase/FitCard.tsx
 * @brief  A fitted card of the kind a game screen holds: the start card's content in a box that fits itself (the fit's fixture).
 *
 * Responsibility: the start card was itself a fitted root until step B (K378); the fit's specs (`?screen=growth`, `two-roots`, the
 *                 sweep's fitted start screen) used it as the content that follows the scale. `FitCard` is that fixture now:
 *                 the box is the fit's root (`useFitScale` on a `div`, the scroll Tab stop when even the smallest scale does
 *                 not fit) and the kit's `StartCard` is its content, its sizes following `--fit` by ./fitCard.css. Never shipped.
 * Depends on:     react, ../src/react/index, ./fitCard.css
 * Used by:        ./GrowthScreen.tsx, ./TwoRootsScreen.tsx, ./sweep/main.tsx
 * Source:         new in the kit (K378): the fitted look the start card had, moved out of the kit with its fit.
 */
import type { ReactElement } from 'react';

import {
  StartCard,
  useFitScale,
  useScrollTabStop,
  type StartCardProps,
} from '../src/react/index.js';
import './fitCard.css';

// Changes when the content does, so the box fits again.
export function FitCard(p: StartCardProps & { readonly signature: string }): ReactElement {
  const { signature, ...card } = p;
  const fit = useFitScale<HTMLDivElement>(signature, false);
  useScrollTabStop(fit);
  return (
    <div ref={fit} className="fit-card" data-sk-season={p.season ?? undefined}>
      <StartCard {...card} />
    </div>
  );
}
