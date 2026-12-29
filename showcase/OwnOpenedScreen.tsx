/**
 * @file   showcase/OwnOpenedScreen.tsx
 * @brief  A list whose scroll box the phone opens, in a scroller of the game's, with the viewer's own row held at its edge (v0.68.0, K302, KF-26).
 *
 * Responsibility: `?screen=own-opened` shows `#own-opened`, a kit scroll box of twelve rows (the sixth the viewer's own,
 *                 rounded, `?radius=` px, 10 by default) inside the docked main column (`sk-docked-main`), between a stage above and a line below. On the
 *                 phone (`html[data-sk-view=phone]`, which the spec sets) the kit opens such a box (`overflow: visible`:
 *                 every row shown), so the box never scrolls; what scrolls is the scroller around it: by default a
 *                 container of the game's own, `#own-scroller` (`overflow-y: auto`, Mini Games' `.round-live`), with
 *                 `?scroller=main` the docked main itself, 150 px high. ./ownOpened.spec.ts reads the held row. Never shipped.
 * Source:         new in the kit (v0.68.0); the shape is Mini Games' Guess The Number ranking on its docked round page.
 */
import type { ReactElement } from 'react';

import { StopBox } from './StopBox.js';

const ROWS = 12;

// The own row is 40 px high, so that a radius of 16 px is a corner and not a pill; `?radius=` is its rounding.
const OWN_HEIGHT = 40;

function Rows(): ReactElement {
  const asked = Number(new URLSearchParams(window.location.search).get('radius') ?? 10);
  return (
    <>
      <p style={{ margin: 0, height: 200, flex: 'none' }}>the stage above the ranking</p>
      <StopBox
        id="own-opened"
        style={{ width: 300, flex: 'none', padding: '0 24px', boxSizing: 'border-box' }}
      >
        {Array.from({ length: ROWS }, (_, i) => (
          <p
            key={i}
            id={`opened-${String(i)}`}
            {...(i === 5 ? { 'data-sk-own': '' } : {})}
            style={{
              margin: 0,
              height: i === 5 ? OWN_HEIGHT : 24,
              // The own row's text stands clear of its rounded corners, as a game's row has padding.
              ...(i === 5 ? { borderRadius: asked, padding: '0 24px' } : {}),
            }}
          >
            row {i + 1}
          </p>
        ))}
      </StopBox>
      <p style={{ margin: 0, height: 200, flex: 'none' }}>the line below the ranking</p>
    </>
  );
}

export function OwnOpenedScreen(): ReactElement {
  // `?scroller=main`: the docked main column is the scroller itself.
  const main = new URLSearchParams(window.location.search).get('scroller') === 'main';
  return (
    <div className="foot-screen">
      {main ? (
        <div className="sk-docked-main" id="own-scroller" style={{ height: 150, width: 300 }}>
          <Rows />
        </div>
      ) : (
        <div className="sk-docked-main" style={{ width: 300, flex: 'none' }}>
          <div id="own-scroller" style={{ height: 150, overflowY: 'auto' }}>
            <Rows />
          </div>
        </div>
      )}
    </div>
  );
}
