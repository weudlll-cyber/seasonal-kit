/**
 * @file   showcase/PageFit.tsx
 * @brief  A screen fitted on the page itself, too high for it at any scale (BACKLOG 150).
 *
 * Responsibility: `?screen=page-fit` shows a fitted screen with no box of its own around it, its one fixed
 *                 part 900 px high: at the floor the page scrolls with the kit's sign. ./pageFit.spec.ts
 *                 reads it. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { useFitScale } from '../src/react/useFitScale.js';

export function PageFit(): ReactElement {
  const root = useFitScale<HTMLDivElement>('bingo', 'page-fit');
  return (
    <div ref={root}>
      <div data-sk-fit-fixed="" style={{ height: 900 }}>
        a screen that cannot shrink
      </div>
    </div>
  );
}
