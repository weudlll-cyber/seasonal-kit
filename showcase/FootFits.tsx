/**
 * @file   showcase/FootFits.tsx
 * @brief  Two cases of the fit's reading that the faults KF-4 and KF-5 changed (v0.68.0, K278 and K279).
 *
 * Responsibility: `#least-columns` is a list of two columns filled downwards that keeps three rows (`leastRows`), the
 *                 viewer's own row on the second line of the second column: its least height is three rows, and the own
 *                 row's room is not counted again (K278). `#clipped-fit` is a fitted root (its own box) that is taller
 *                 than the box that clips it and stands below that box's height, scrolled to it: the clipping box
 *                 leaves it no room, so the fit counts it over and the scale falls to the floor 0.6 instead of
 *                 climbing to the ceiling by the width alone (K279); the root shows the scale it was fitted to
 *                 (`.foot-readout`, ./showcase.css). ./footFits.spec.ts reads them. Never shipped.
 * Depends on:     react, ../src/react/ScrollBox, ../src/react/useFitScale
 * Source:         new in the kit (v0.68.0).
 */
import type { ReactElement } from 'react';

import { useFitScale } from '../src/react/useFitScale.js';
import { StopBox } from './StopBox.js';

// Two columns of four 24 px rows, filled downwards: the first column's rows come first in the document, so the own row
// (the sixth, on the second line) follows the rows read in the document and stands on a line that is read.
export function LeastColumns(): ReactElement {
  return (
    <StopBox
      id="least-columns"
      leastRows={3}
      style={{
        display: 'grid',
        gridAutoFlow: 'column',
        gridTemplateRows: 'repeat(4, 24px)',
        gridTemplateColumns: '1fr 1fr',
        width: 300,
        height: 40,
        overflowY: 'auto',
        border: '1px solid currentColor',
      }}
    >
      {Array.from({ length: 8 }, (_, i) => (
        <p
          key={i}
          data-sk-row=""
          {...(i === 5 ? { 'data-sk-own': '' } : {})}
          style={{ margin: 0, height: 24 }}
        >
          row {i + 1}
        </p>
      ))}
    </StopBox>
  );
}

// A box that scrolls, 200 px high and scrolled to its end, holds a spacer and below it a fitted root of 300 px at scale
// 1 that is its own box and has no height of its own: it stands below the clipping box's height.
export function ClippedFit(): ReactElement {
  const root = useFitScale<HTMLDivElement>('clipped', true);
  return (
    <div
      id="clip"
      ref={(el) => {
        if (el !== null) el.scrollTop = el.scrollHeight;
      }}
      style={{ height: 200, width: 300, overflowY: 'auto', border: '1px solid currentColor' }}
    >
      <div style={{ height: 220 }}>above</div>
      <div id="clipped-fit" ref={root} className="foot-readout" style={{ overflowY: 'auto' }}>
        <div style={{ height: 'calc(300px * var(--fit, 1))', background: 'var(--sk-color-card)' }}>
          content at scale
        </div>
      </div>
    </div>
  );
}
