/**
 * @file   showcase/OwnPinScreen.tsx
 * @brief  A standings list whose viewer's row is pinned while out of sight (BACKLOG 157).
 *
 * Responsibility: `?screen=own-pin` shows a kit `ScrollBox` of 30 rows, the 15th the viewer's, with its copy at
 *                 the head, a list with its copy at the foot and a table under a pinned head. ./ownPin.spec.ts reads it. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { ScrollBox } from '../src/react/ScrollBox.js';
import { StopBox } from './StopBox.js';
import { useScrollTabStop } from '../src/react/useScrollTabStop.js';

const ROWS = Array.from({ length: 30 }, (_, i) => (
  <li key={i} data-sk-own={i === 14 ? '' : undefined}>
    {i + 1}. player
  </li>
));
const LIST = { listStyle: 'none', margin: 0, padding: 0 } as const;
const HEAD = { position: 'sticky', top: 0, background: 'var(--sk-color-background)' } as const;

export function OwnPinScreen(): ReactElement {
  const stop = useScrollTabStop();
  return (
    // A scroll box around the list, as the docked screen's area is: it has no say over the copy.
    <div className="sk-scroll-box">
      <ScrollBox
        id="list"
        leastRows={1}
        boxRef={stop}
        aria-label="standings"
        style={{ height: 200, overflowY: 'auto' }}
      >
        <p data-sk-own-pin="top" style={{ margin: 0 }}>
          15. you (pinned)
        </p>
        <ol style={LIST}>{ROWS}</ol>
      </ScrollBox>
      {/* A list that is itself the box, its copy the last row, under a game's rule for its rows. */}
      <StopBox
        as="ol"
        id="ranks"
        className="ranks"
        aria-label="ranks"
        style={{ ...LIST, height: 120, overflowY: 'auto' }}
      >
        {ROWS}
        <li data-sk-own-pin="bottom">15. you (pinned)</li>
      </StopBox>
      <Table />
    </div>
  );
}

// A table under a pinned head, its copy a row of the table, deep in the box (v0.66.2).
function Table(): ReactElement {
  return (
    <StopBox id="table" aria-label="table" style={{ height: 140, overflowY: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead style={HEAD}>
          <tr>
            <th>player</th>
          </tr>
        </thead>
        <tbody>
          <tr data-sk-own-pin="top">
            <td>15. you (pinned)</td>
          </tr>
          {Array.from({ length: 30 }, (_, i) => (
            <tr key={i} data-sk-own={i === 14 ? '' : undefined}>
              <td>{i + 1}. player</td>
            </tr>
          ))}
        </tbody>
      </table>
    </StopBox>
  );
}
