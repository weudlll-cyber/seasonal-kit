/**
 * @file   showcase/TableOwnScreen.tsx
 * @brief  A scroll box holding a table whose own row (a `tr` marked `data-sk-own`) is held at an edge (v0.68.0).
 *
 * Responsibility: `?screen=table-own` shows `#own-table`, a kit scroll box with a table of columns of fractional widths
 *                 (percentages, and a cell padding that is no whole px), twenty rows, the viewer's own row the tenth. The
 *                 spec colours the rows beside it red, so whatever of them shows between the held row's cells is told at
 *                 once. ./tableOwn.spec.ts reads it. Never shipped.
 * Source:         new in the kit (v0.68.0).
 */
import type { ReactElement } from 'react';

import { StopBox } from './StopBox.js';

const WIDTHS = ['9.3%', '31.7%', '17.1%', '13.9%', '28%'];

export function TableOwnScreen(): ReactElement {
  return (
    <div className="foot-screen">
      <StopBox id="own-table" style={{ height: 150, width: 331, overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
          <tbody>
            {Array.from({ length: 20 }, (_, i) => (
              <tr key={i} id={`trow-${String(i)}`} {...(i === 9 ? { 'data-sk-own': '' } : {})}>
                {WIDTHS.map((w, c) => (
                  <td key={c} style={{ width: w, height: 24, padding: '0 3.3px' }}>
                    {`r${String(i)}c${String(c)}`}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </StopBox>
    </div>
  );
}
