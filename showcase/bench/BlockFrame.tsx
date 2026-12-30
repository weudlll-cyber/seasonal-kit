/**
 * @file   showcase/bench/BlockFrame.tsx
 * @brief  The two places a block is proven in: a fitted frame and a plain scrolling page (K322, K323, K324).
 *
 * Responsibility: `BlockFrame` puts what a recording draws (./blockScreens) into one of two places, chosen by
 *                 `?frame=` on the bench's address (./BenchScreen):
 *                 - `fitted`: a window-high box with a fitted root in it (`useFitScale`, the screen's scale in `--fit`),
 *                   the block in the one slot the root gives it, as high as the window allows: where it has not the
 *                   room its lists scroll inside it;
 *                 - `plain`: no fit, no height, no box that scrolls: the block in the page's flow at its own height,
 *                   the page scrolls where it is long. A block that needs `--fit`, a measured height or a scroll box
 *                   to render right shows it here.
 *                 `./blockScreens` gives the block, this gives the place. Never shipped.
 * Depends on:     react, ../../src/react/useFitScale
 * Used by:        ./BenchScreen.tsx, ../BlocksPanel.tsx
 * Source:         new in the kit (K322).
 */
import type { ReactElement, ReactNode } from 'react';

import { useFitScale } from '../../src/react/useFitScale.js';

export type Frame = 'fitted' | 'plain';

/** `fitted` or `plain` from a query value; anything else is no frame. */
export function frameOf(value: string | null): Frame | null {
  return value === 'fitted' || value === 'plain' ? value : null;
}

function Fitted(props: { readonly children: ReactNode }): ReactElement {
  const root = useFitScale<HTMLDivElement>('block-frame');
  return (
    <main
      data-sk-game="demo"
      data-testid="frame-fitted"
      style={{
        height: '100dvh',
        overflow: 'hidden',
        boxSizing: 'border-box',
        padding: 8,
        display: 'grid',
        gridTemplateRows: 'minmax(0, 1fr)',
      }}
    >
      <div ref={root} style={{ minHeight: 0, display: 'grid', gridTemplateRows: 'minmax(0, 1fr)' }}>
        {props.children}
      </div>
    </main>
  );
}

function Plain(props: { readonly children: ReactNode }): ReactElement {
  return (
    <main data-sk-game="demo" data-testid="frame-plain" style={{ padding: 8 }}>
      {props.children}
    </main>
  );
}

export function BlockFrame(props: {
  readonly frame: Frame;
  readonly children: ReactNode;
}): ReactElement {
  return props.frame === 'fitted' ? (
    <Fitted>{props.children}</Fitted>
  ) : (
    <Plain>{props.children}</Plain>
  );
}
