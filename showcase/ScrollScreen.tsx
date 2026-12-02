/**
 * @file   showcase/ScrollScreen.tsx
 * @brief  Two boxes of the kit's `ScrollBox`: a long list and a short one ("More below", v0.47.0).
 *
 * Responsibility: `?screen=scroll-box` shows a box 120 px high with twelve rows of 24 px, which
 *                 scrolls and so shows the sign, and one with three rows, which does not.
 *                 ./scrollBox.spec.ts reads the sign, its room, and the probe's and the floors'
 *                 counts with and without it. Never shipped.
 * Source:         new in the kit.
 */
import { useScrollTabStop } from '../src/react/useScrollTabStop.js';
import { ScrollBox } from '../src/react/ScrollBox.js';
import type { ReactElement } from 'react';

const rows = (count: number, name: string): ReactElement[] =>
  Array.from({ length: count }, (_, i) => (
    <p key={i} className="row" style={{ margin: 0, height: 24 }}>
      {name} {i + 1}
    </p>
  ));

export function ScrollScreen(): ReactElement {
  const stop = useScrollTabStop();
  return (
    <div className="showcase-screen">
      <ScrollBox
        id="long"
        boxRef={stop}
        aria-label="Long list"
        style={{ height: 120, width: 300, overflowY: 'auto' }}
      >
        {rows(12, 'long')}
      </ScrollBox>
      <ScrollBox id="short" style={{ height: 120, width: 300, overflowY: 'auto' }}>
        {rows(3, 'short')}
      </ScrollBox>
    </div>
  );
}
