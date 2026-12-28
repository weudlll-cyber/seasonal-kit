/**
 * @file   showcase/FootScreen.tsx
 * @brief  Scroll boxes with a row gap, the foot shadow and the viewer's own row at the box's edge (v0.68.0, K275 to K279).
 *
 * Responsibility: `?screen=foot` shows `#gap-fits`, a flex column with a 6 px row gap whose five rows fill it to the
 *                 pixel (it must not scroll, and the foot shadow is not there), `#gap-more`, the same box with more
 *                 rows than it holds (it scrolls and shows the shadow). ./footShadow.spec.ts reads them. `#own-last` and
 *                 `#own-first` are two-column boxes that do not scroll, the viewer's own row the last or the first, and
 *                 `#own-end` a box that scrolls with the own row last: ./ownRow.spec.ts reads them. `#phone-split` is a phone's docked column with a stage above a list area (./listShown.spec.ts, K289). `#under-box` is a box
 *                 with a later sibling over its foot: ./footShadow.spec.ts (K285). `#shown-scroll` and
 *                 `#shown-whole` are an area that ends with a list in a screen that scrolls as a whole and in the
 *                 fit's whole reading: ./listShown.spec.ts reads them (K277). `#least-columns` and `#clipped-fit`
 *                 (./FootFits) are the lists' least height and the fit's room (K278, K279): ./footFits.spec.ts. Never shipped.
 * Source:         new in the kit (v0.68.0).
 */
import type { CSSProperties, ReactElement } from 'react';

import { ClippedFit, LeastColumns } from './FootFits.js';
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

// Two columns of 24 px rows, the box as high as they are: nothing scrolls, so the viewer's own row (the last, or the
// first) stands at its place and must lie flush with the row beside it (K276).
const twoColumns: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  width: 300,
  overflowY: 'auto',
};

const cells = (own: number): ReactElement[] =>
  Array.from({ length: 4 }, (_, i) => (
    <p
      key={i}
      id={`cell-${String(own)}-${String(i)}`}
      {...(i === own ? { 'data-sk-own': '' } : {})}
      style={{ margin: 0, height: 24 }}
    >
      row {i + 1}
    </p>
  ));

// An area that ends with a list (`sk-list-area`, `sk-list-rest`: the list is size-contained and takes what is left) in
// a screen that scrolls as a whole, or that the fit reads whole: the list shows every row, and what follows it stands
// below the rows, not over them (K277).
function ShownRows(props: {
  readonly id: string;
  readonly mark: Readonly<Record<string, string>>;
}): ReactElement {
  return (
    <div id={props.id} {...props.mark} style={{ height: 240, width: 300, overflowY: 'auto' }}>
      <div className="sk-list-area">
        <StopBox className="sk-list-rest" id={`${props.id}-list`}>
          {Array.from({ length: 4 }, (_, i) => (
            <p key={i} style={{ margin: 0, height: 24 }}>
              row {i + 1}
            </p>
          ))}
        </StopBox>
      </div>
      <p id={`${props.id}-after`} style={{ margin: 0, height: 24 }}>
        after the list
      </p>
    </div>
  );
}

// A phone's docked column: a stage above a list area whose rest grows. The stage keeps its height and the rest scrolls in
// its box (K289). The spec marks the page as the phone view.
function PhoneSplit(): ReactElement {
  return (
    <div
      id="phone-split"
      className="sk-docked-main"
      style={{ display: 'flex', flexDirection: 'column', height: 300, width: 300 }}
    >
      <div id="phone-stage" style={{ flex: '0 1 auto', minHeight: 0, height: 150 }}>
        stage
      </div>
      <div className="sk-list-area">
        <StopBox className="sk-list-rest" id="phone-rest">
          {Array.from({ length: 20 }, (_, i) => (
            <p key={i} style={{ margin: 0, height: 24 }}>
              log {i + 1}
            </p>
          ))}
        </StopBox>
      </div>
    </div>
  );
}

export function FootScreen(): ReactElement {
  return (
    <div className="foot-screen">
      <StopBox id="gap-fits" style={gapBox}>
        {rows(5)}
      </StopBox>
      <StopBox id="gap-more" style={gapBox}>
        {rows(9)}
      </StopBox>
      <StopBox id="own-last" style={twoColumns}>
        {cells(3)}
      </StopBox>
      <StopBox id="own-first" style={twoColumns}>
        {cells(0)}
      </StopBox>
      {/* A box that scrolls with a later sibling over its foot (a dock that overlaps it): the foot shadow lies under
          the sibling, as the rows do (K285). */}
      <div id="under-sibling" style={{ position: 'relative', width: 300, height: 131 }}>
        <StopBox id="under-box" style={{ ...gapBox, height: 131 }}>
          {rows(9)}
        </StopBox>
        <div
          id="under-cover"
          style={{
            position: 'absolute',
            inset: 'auto 0 -40px',
            height: 80,
            background: 'rgb(255 255 255)',
          }}
        />
      </div>
      <PhoneSplit />
      <LeastColumns />
      <ClippedFit />
      <ShownRows id="shown-scroll" mark={{ 'data-sk-fit': 'scroll' }} />
      <ShownRows id="shown-whole" mark={{ 'data-sk-reading': 'whole' }} />
      {/* A box that scrolls, its own row the last: held 3 px inside the foot while it is out of sight, flush with it
          at its place, where the list ends. */}
      <StopBox id="own-end" style={{ height: 120, width: 300, overflowY: 'auto' }}>
        {Array.from({ length: 12 }, (_, i) => (
          <p
            key={i}
            id={`end-${String(i)}`}
            {...(i === 11 ? { 'data-sk-own': '' } : {})}
            style={{ margin: 0, height: 24 }}
          >
            row {i + 1}
          </p>
        ))}
      </StopBox>
    </div>
  );
}
