/**
 * @file   showcase/PaddedScreen.tsx
 * @brief  A scroll box whose rows end at its edge and only padding and an empty band lie below (v0.67.2, K227).
 *
 * Responsibility: `?screen=scroll-box-padded` shows `#padded`, a kit `ScrollBox` 120 px high with five rows of
 *                 24 px, 12 px of bottom padding and an empty 10 px band: it scrolls by 22 px and has nothing to
 *                 show below, so no "More below". `#cut` has a last row the edge cuts: it has more. A screen of its
 *                 own, so the layout of ./ScrollScreen stays as the old specs measured it.
 *                 ./scroll-box-content.spec.ts reads it. Never shipped.
 * Source:         new in the kit (v0.67.2).
 */
import type { ReactElement } from 'react';

import { ScrollBox } from '../src/react/ScrollBox.js';

const rows = (count: number, name: string): ReactElement[] =>
  Array.from({ length: count }, (_, i) => (
    <p key={i} style={{ margin: 0, height: 24 }}>
      {name} {i + 1}
    </p>
  ));

export function PaddedScreen(): ReactElement {
  return (
    <div className="showcase-screen">
      <ScrollBox
        id="padded"
        style={{ height: 120, width: 300, overflowY: 'auto', paddingBottom: 12 }}
      >
        {rows(5, 'padded')}
        <div style={{ height: 10 }} />
      </ScrollBox>
      <ScrollBox id="cut" style={{ height: 120, width: 300, overflowY: 'auto' }}>
        {rows(5, 'cut')}
        <p style={{ margin: 0, height: 6 }}>edge</p>
      </ScrollBox>
    </div>
  );
}
