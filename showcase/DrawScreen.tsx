/**
 * @file   showcase/DrawScreen.tsx
 * @brief  A fitted screen with a game's own drawing in the room its other parts leave (K197).
 *
 * Responsibility: `?screen=draw` shows a fitted column 100 % of the window: a title, the drawing box
 *                 with a least height of half its width (200 px at most) and a button. The drawing
 *                 prints the box it was given and is drawn to exactly that size. With `&dock=1` the
 *                 drawing is higher than what a docked screen shows, so only the height in sight can
 *                 follow the window (v0.66.1). ./draw.spec.ts reads it. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { DockedScreen } from '../src/react/DockedScreen.js';
import { useDrawingBox } from '../src/react/useDrawingBox.js';
import { useFitScale } from '../src/react/useFitScale.js';

const least = (width: number): number => Math.min(200, width / 2);

// A drawing higher than the docked screen shows: its own height says nothing about the room.
function DockedDrawing(): ReactElement {
  const { ref, box } = useDrawingBox({ least: 1200 });
  return (
    <div ref={ref} id="draw">
      <output>
        {box === null ? '' : `${String(box.height)} high, ${String(box.inSight)} in sight`}
      </output>
    </div>
  );
}

function Docked(): ReactElement {
  return (
    <div style={{ height: '100dvh' }}>
      <DockedScreen withoutChat>
        <DockedDrawing />
      </DockedScreen>
    </div>
  );
}

export function DrawScreen(): ReactElement {
  return new URLSearchParams(location.search).has('dock') ? <Docked /> : <FittedDrawing />;
}

function FittedDrawing(): ReactElement {
  const root = useFitScale<HTMLDivElement>('cases', 'draw', true);
  const { ref, box } = useDrawingBox({ least });
  return (
    <div
      ref={root}
      style={{ display: 'flex', flexDirection: 'column', height: '100dvh', overflow: 'hidden' }}
    >
      <p style={{ margin: 0, fontSize: 'var(--sk-fit-font-size-title)' }}>A drawing</p>
      <div ref={ref} id="draw">
        {box !== null && (
          <svg width={box.width} height={box.height} aria-label="drawing">
            <rect width={box.width} height={box.height} fill="var(--sk-color-card)" />
            <text x="8" y="20" fill="currentColor">
              {`${String(box.width)} x ${String(box.height)}, least ${String(box.least)}`}
            </text>
          </svg>
        )}
      </div>
      <button type="button" style={{ minHeight: 'var(--sk-floor-target)' }}>
        Next
      </button>
    </div>
  );
}
