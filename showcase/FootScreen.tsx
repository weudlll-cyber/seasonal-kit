/**
 * @file   showcase/FootScreen.tsx
 * @brief  Scroll boxes with a row gap, the foot shadow and the viewer's own row at the box's edge (v0.68.0, K275 to K276).
 *
 * Responsibility: `?screen=foot` shows `#gap-fits`, a flex column with a 6 px row gap whose five rows fill it to the
 *                 pixel (it must not scroll, and the foot shadow is not there), `#gap-more`, the same box with more
 *                 rows than it holds (it scrolls and shows the shadow). ./footShadow.spec.ts reads them. Never shipped.
 * Source:         new in the kit (v0.68.0).
 */
import type { CSSProperties, ReactElement } from 'react';

import { StopBox } from './StopBox.js';

// A flex column of rows with a row gap: the shape in which a sticky shadow added the gap to the box's scroll height.
const gapBox: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  height: 131,
  width: 300,
  overflowY: 'auto',
};

// Five rows of 21.4 px and four gaps of 6 px are 131 px, the box's height.
const rows = (count: number): ReactElement[] =>
  Array.from({ length: count }, (_, i) => (
    <p key={i} style={{ margin: 0, flex: 'none', height: 21.4 }}>
      row {i + 1}
    </p>
  ));

export function FootScreen(): ReactElement {
  return (
    <div className="showcase-screen">
      <StopBox id="gap-fits" style={gapBox}>
        {rows(5)}
      </StopBox>
      <StopBox id="gap-more" style={gapBox}>
        {rows(9)}
      </StopBox>
    </div>
  );
}
