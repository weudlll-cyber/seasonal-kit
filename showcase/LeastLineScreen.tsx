/**
 * @file   showcase/LeastLineScreen.tsx
 * @brief  Three rows and a line that is no row, in a scroll box that keeps three rows whole (v0.66.5).
 *
 * Responsibility: `?screen=least-line` shows a short column (a title, then a kit `ScrollBox` of three rows and a
 *                 team line after them, `leastRows={3}`), as Mini Games' result has it: the line makes the box
 *                 scroll, so the strip belongs to its least height. ./leastLine.spec.ts reads it. Every line is
 *                 20 px high whatever the font (v0.67.2): the column is 110 px, so the box's slot is 90 px, over
 *                 its least (three rows and the strip, 82 px) and under its content (104 px), in any font. It was
 *                 100 px with the font's own lines, and a font with 20 px lines left a slot of 80 px, which the
 *                 kit caps the least height to by design (K207): the nightly Firefox run on Linux read 80 for 82.
 *                 Never shipped.
 * Source:         new in the kit (Mini Games' finding of 2026-12-18).
 */
import type { ReactElement } from 'react';

import { ScrollBox } from '../src/react/ScrollBox.js';
import { useScrollTabStop } from '../src/react/useScrollTabStop.js';

export function LeastLineScreen(): ReactElement {
  const stop = useScrollTabStop();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 110, overflow: 'hidden' }}>
      <p style={{ margin: 0, lineHeight: '20px' }}>A result</p>
      <ScrollBox
        id="placings"
        leastRows={3}
        boxRef={stop}
        aria-label="placings"
        style={{ minHeight: 0, lineHeight: '20px' }}
      >
        <ol style={{ margin: 0, paddingInlineStart: '1.5rem' }}>
          <li>1. first</li>
          <li>2. second</li>
          <li>3. third</li>
        </ol>
        <p id="team-line" style={{ margin: 0, padding: '12px 0' }}>
          Team Spring wins
        </p>
      </ScrollBox>
    </div>
  );
}
