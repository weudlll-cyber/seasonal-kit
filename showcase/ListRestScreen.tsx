/**
 * @file   showcase/ListRestScreen.tsx
 * @brief  A fitted screen with an area that ends with a scrolling list (v0.66.2).
 *
 * Responsibility: `?screen=list-rest` shows a fitted column 100 % of the window: a title, then a list area
 *                 (`sk-list-area`) of a heading and 40 rows in a kit `ScrollBox` (`sk-list-rest`) that keeps two
 *                 rows at least. ./listRest.spec.ts reads it. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { ScrollBox } from '../src/react/ScrollBox.js';
import { useFitScale } from '../src/react/useFitScale.js';
import { useScrollTabStop } from '../src/react/useScrollTabStop.js';

const COLUMN = {
  display: 'flex',
  flexDirection: 'column',
  height: '100dvh',
  overflow: 'hidden',
} as const;
const LINE = { margin: 0, fontSize: 'var(--sk-fit-font-size-title)' } as const;

export function ListRestScreen(): ReactElement {
  const root = useFitScale<HTMLDivElement>('cases', 'list-rest', true);
  const stop = useScrollTabStop();
  return (
    <div ref={root} style={COLUMN}>
      <p style={LINE}>A result</p>
      <div className="sk-list-area">
        <h2 style={LINE}>Players</h2>
        <ScrollBox
          as="ol"
          id="rest"
          className="sk-list-rest"
          leastRows={2}
          boxRef={stop}
          aria-label="players"
          style={{ margin: 0 }}
        >
          {Array.from({ length: 40 }, (_, i) => (
            <li key={i}>{i + 1}. player</li>
          ))}
        </ScrollBox>
      </div>
    </div>
  );
}
