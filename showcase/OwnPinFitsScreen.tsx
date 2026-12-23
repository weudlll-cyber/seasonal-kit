/**
 * @file   showcase/OwnPinFitsScreen.tsx
 * @brief  A list that fits, inside a box that scrolls, with the viewer's two-line row last (v0.67.2, K230).
 *
 * Responsibility: `?screen=own-pin-fits` is Bingo's phone standings: an outer kit box 200 px high that scrolls (an
 *                 intro, the list, a note after it), and in it a list that has no height of its own, so it fits and
 *                 does not scroll: ten rows, the last the viewer's, two lines high, and its copy after it. The row
 *                 lies under the outer box's bottom edge and its sign; the copy must stand whole above the sign.
 *                 ./ownPinFits.spec.ts reads it. Never shipped.
 * Source:         new in the kit (Bingo's finding of 2026-12-23).
 */
import type { ReactElement } from 'react';

import { ScrollBox } from '../src/react/ScrollBox.js';
import { useScrollTabStop } from '../src/react/useScrollTabStop.js';

// A row of two lines (a name, then the points), 44 px high, as the phone's own row is.
const own = { height: 44 } as const;

export function OwnPinFitsScreen(): ReactElement {
  const stop = useScrollTabStop();
  return (
    <ScrollBox
      id="outer"
      boxRef={stop}
      aria-label="standings screen"
      style={{ height: 200, width: 320, overflowY: 'auto' }}
    >
      <p style={{ margin: 0, height: 80 }}>The standings</p>
      <ScrollBox
        as="ol"
        id="fits"
        aria-label="standings"
        style={{ listStyle: 'none', margin: 0, padding: 0, overflowY: 'auto' }}
      >
        {Array.from({ length: 9 }, (_, i) => (
          <li key={i} style={{ height: 24 }}>
            {i + 1}. player
          </li>
        ))}
        <li data-sk-own="" style={own}>
          10. you
          <br />0 points
        </li>
        <li data-sk-own-pin="bottom" style={own}>
          10. you (pinned)
          <br />0 points
        </li>
      </ScrollBox>
      <p style={{ margin: 0, height: 60 }}>A note after the list</p>
    </ScrollBox>
  );
}
