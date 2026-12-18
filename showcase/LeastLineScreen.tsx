/**
 * @file   showcase/LeastLineScreen.tsx
 * @brief  Three rows and a line that is no row, in a scroll box that keeps three rows whole (v0.66.5).
 *
 * Responsibility: `?screen=least-line` shows a short column (a title, then a kit `ScrollBox` of three rows and a
 *                 team line after them, `leastRows={3}`), as Mini Games' result has it: the line makes the box
 *                 scroll, so the strip belongs to its least height. ./leastLine.spec.ts reads it. Never shipped.
 * Source:         new in the kit (Mini Games' finding of 2026-12-18).
 */
import type { ReactElement } from 'react';

import { ScrollBox } from '../src/react/ScrollBox.js';
import { useScrollTabStop } from '../src/react/useScrollTabStop.js';

export function LeastLineScreen(): ReactElement {
  const stop = useScrollTabStop();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 100, overflow: 'hidden' }}>
      <p style={{ margin: 0 }}>A result</p>
      <ScrollBox
        id="placings"
        leastRows={3}
        boxRef={stop}
        aria-label="placings"
        style={{ minHeight: 0 }}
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
