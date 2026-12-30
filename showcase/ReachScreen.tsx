/**
 * @file   showcase/ReachScreen.tsx
 * @brief  A held own row over a row that scrolls under its plate, in a dense list of 24 px links (K318).
 *
 * Responsibility: `?screen=reach` shows three kit scroll boxes, 100 px high, each a dense list (`sk-dense-list`) of links 80 x 24
 *                 at 24 px text, with the viewer's own row last: its place lies below the box, so the kit holds it at the foot
 *                 (3 px inside it, its plate 3 px wider all round). `reach-covered`: the row before it lies 90 to 114, cut by the
 *                 box and wholly under the plate, 6 px from the own row at its place. `reach-near`: a row of 30 px ends 3 px
 *                 above the own link, outside the plate: a real neighbour that is too close. `reach-beside`: the own row holds
 *                 two links 2 px apart. ./ownReach.spec.ts runs the probe on them. Never shipped.
 * Source:         new in the kit (K318), from Bingo's report on v0.68.0.
 */
import type { CSSProperties, ReactElement } from 'react';

import { StopBox } from './StopBox.js';

const LINK: CSSProperties = {
  display: 'block',
  width: 80,
  height: 24,
  fontSize: 24,
  lineHeight: '24px',
};

const row = (name: string, style: CSSProperties = {}): ReactElement => (
  <li key={name} style={{ listStyle: 'none', ...style }}>
    <a href={`#${name}`} style={LINK}>
      r
    </a>
  </li>
);

// A box 100 px high: its first row, then what the case adds, then the own row, whose place is below the box.
function Box(props: {
  readonly name: string;
  readonly rows: readonly ReactElement[];
}): ReactElement {
  return (
    <div data-testid={props.name} style={{ width: 300, marginBottom: 12 }}>
      <StopBox id={props.name} style={{ height: 100, overflowY: 'auto' }}>
        <ol className="sk-dense-list" style={{ margin: 0, padding: 0 }}>
          {row('first')}
          {props.rows}
        </ol>
      </StopBox>
    </div>
  );
}

const own = (extra?: ReactElement): ReactElement => (
  <li key="own" data-sk-own="" style={{ listStyle: 'none', display: 'flex', gap: 2 }}>
    <a href="#own" style={LINK}>
      r
    </a>
    {extra}
  </li>
);

export function ReachScreen(): ReactElement {
  return (
    <div className="foot-screen">
      {/* 24..90 is nothing, the covered row 90..114, the own row's place 120..144. */}
      <Box
        name="reach-covered"
        rows={[row('covered', { marginTop: 66, marginBottom: 6 }), own()]}
      />
      {/* The row of 30 px at 40..70, the own row's place 150..174 (its held place 73..97). */}
      <Box
        name="reach-near"
        rows={[
          <li key="near" style={{ listStyle: 'none', marginTop: 16, marginBottom: 80 }}>
            <a href="#near" style={{ ...LINK, height: 30 }}>
              r
            </a>
          </li>,
          own(),
        ]}
      />
      <Box
        name="reach-beside"
        rows={[
          <li key="gap" style={{ listStyle: 'none', height: 120 }} />,
          own(
            <a href="#beside" style={LINK}>
              r
            </a>,
          ),
        ]}
      />
    </div>
  );
}
