/**
 * @file   showcase/sweep/FittedGrid.tsx
 * @brief  A fitted root that is a grid row of its screen (../fitGuaranteeGrid.spec.ts, K168, v0.60.3).
 *
 * Responsibility: `?screen=fitted-grid` is a docked screen whose content is a grid, as a game's round
 *                 view is: a line, the stage (the fitted root, a row of `minmax(0, max-content)`), and a
 *                 list whose row keeps a floor. At a large root font the window is the phone view (K167):
 *                 the grid has no room for the stage and gave it no height, its content lying over the
 *                 list and the chat strip (Mini Games, round 16). The same fitted content as ./Fitted. Never shipped.
 * Source:         new in the kit (K168, v0.60.3); the layout is Mini Games' roundSplit.css at 5cf9e6e.
 */
import type { ReactElement } from 'react';

import { DockedScreen, useFitScale } from '../../src/react/index.js';
import { FitContent } from './FitContent.js';

export function FittedGridScreen(): ReactElement {
  const fitted = useFitScale<HTMLElement>('mini-games', 'fitted-grid', false, { afterFonts: true });
  return (
    <div className="sweep-docked">
      <DockedScreen
        chat={
          <ol>
            <li>Ana: good game</li>
          </ol>
        }
        bar="field"
        field={<input className="sweep-field" aria-label="Write a message" />}
        callId={null}
      >
        <div className="sweep-grid">
          <p className="sweep-grid-line">Round 3 of 6</p>
          <main className="sweep-fitted sweep-grid-stage" ref={fitted} data-testid="fitted">
            <FitContent />
          </main>
          <ol className="sweep-grid-list" data-testid="list">
            <li>Ana</li>
            <li>Ben</li>
            <li>Cleo</li>
          </ol>
        </div>
      </DockedScreen>
    </div>
  );
}
