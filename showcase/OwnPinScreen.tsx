/**
 * @file   showcase/OwnPinScreen.tsx
 * @brief  A standings list whose viewer's row is pinned while out of sight (BACKLOG 157).
 *
 * Responsibility: `?screen=own-pin` shows a kit `ScrollBox` of 30 rows, the 15th the viewer's, with its copy at
 *                 the head. ./ownPin.spec.ts reads it. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { ScrollBox } from '../src/react/ScrollBox.js';
import { useScrollTabStop } from '../src/react/useScrollTabStop.js';

export function OwnPinScreen(): ReactElement {
  const stop = useScrollTabStop();
  return (
    <ScrollBox
      id="list"
      wholeRows
      boxRef={stop}
      aria-label="standings"
      style={{ height: 200, overflowY: 'auto' }}
    >
      <p data-sk-own-pin="top" style={{ margin: 0 }}>
        15. you (pinned)
      </p>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {Array.from({ length: 30 }, (_, i) => (
          <li key={i} data-sk-own={i === 14 ? '' : undefined}>
            {i + 1}. player
          </li>
        ))}
      </ol>
    </ScrollBox>
  );
}
