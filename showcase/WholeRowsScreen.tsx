/**
 * @file   showcase/WholeRowsScreen.tsx
 * @brief  List boxes of every shape, with and without whole rows (v0.62.0, K173).
 *
 * Responsibility: `?screen=whole-rows` shows, in one fitted screen as high as the window, six list boxes of the
 *                 kit's `ScrollBox`: rows of one height (`#even`), rows of one and two lines (`#mixed`), a grid
 *                 of cards (`#cards`), groups under headings (`#grouped`) and a table with a sticky head
 *                 (`#table`) and a result panel of a titled table and titled cards (`#panel`). `&column=1`
 *                 shows instead a box of high rows (`#above`) over a line after it (`#after`, v0.64.4), and
 *                 `&column=gaps` a box of four cards a row whose second row misses by 10 px (v0.65.0), and
 *                 `&column=round` a box of 600 px as Mini Games' round after the first guess (v0.66.9): nine rows of
 *                 52 px, then, 41 px further down, a row of 60 px that stands across the foot (a cut would be a blank
 *                 band of about 86 px, bigger than the row it hides). `&whole=0`
 *                 leaves the rows as the kit had them before. ./wholeRows.spec.ts reads it. Never shipped.
 * Source:         new in the kit.
 */
import type { CSSProperties, ReactElement, ReactNode } from 'react';

import { ScrollBox } from '../src/react/ScrollBox.js';
import { useFitScale } from '../src/react/useFitScale.js';
import { useScrollTabStop } from '../src/react/useScrollTabStop.js';

const list = (count: number): number[] => Array.from({ length: count }, (_, i) => i + 1);

const PLAIN: CSSProperties = { listStyle: 'none', margin: 0, padding: 0 };
const GRID: CSSProperties = { ...PLAIN, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 };
const HEAD: CSSProperties = { position: 'sticky', top: 0, background: 'var(--sk-color-surface)' };

function Box(p: { id: string; whole: boolean; children: ReactNode }): ReactElement {
  const stop = useScrollTabStop();
  return (
    <ScrollBox
      id={p.id}
      wholeRows={p.whole}
      boxRef={stop}
      aria-label={p.id}
      style={{ flex: '1 1 0', minHeight: 0, minWidth: 0, overflowY: 'auto' }}
    >
      {p.children}
    </ScrollBox>
  );
}

const Grouped = (): ReactElement => (
  <>
    {list(4).map((group) => (
      <section key={group}>
        <h3 style={{ margin: 0 }}>Team {group}</h3>
        <ul style={PLAIN}>
          {list(3).map((i) => (
            <li key={i}>member {i}</li>
          ))}
        </ul>
      </section>
    ))}
  </>
);

const Table = (): ReactElement => (
  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
    <thead>
      <tr>
        <th style={HEAD}>Player</th>
        <th style={HEAD}>Points</th>
      </tr>
    </thead>
    <tbody>
      {list(20).map((i) => (
        <tr key={i}>
          <td>player {i}</td>
          <td>{i * 3}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const OWN: CSSProperties = { ...HEAD, top: 22, bottom: 0 };

// A result panel as Mini Games builds it: a titled table with a sticky head, then titled cards.
const Panel = (): ReactElement => (
  <>
    <section>
      <h3 style={{ margin: 0 }}>Match standings</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead style={HEAD}>
          <tr>
            <th>Player</th>
          </tr>
        </thead>
        <tbody>
          {list(8).map((i) => (
            <tr key={i} data-own={i === 4 ? '' : undefined}>
              {/* The viewer's own row stays in sight: under the head, or at the foot. */}
              <td style={i === 4 ? OWN : undefined}>player {i}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
    <section>
      <h3 style={{ margin: 0 }}>Team result</h3>
      <ul style={GRID}>
        {list(4).map((i) => (
          <li key={i} style={{ height: 57 }}>
            team {i}
          </li>
        ))}
      </ul>
    </section>
  </>
);

// A column as Cases' registration board: a box of high rows, then what follows it.
function Column({ whole }: { whole: boolean }): ReactElement {
  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <Box id="above" whole={whole}>
        <ul style={PLAIN}>
          {list(6).map((i) => (
            <li key={i} style={{ height: 161 }}>
              case {i}
            </li>
          ))}
        </ul>
      </Box>
      <p id="after" style={{ margin: 0 }}>
        the prize legend
      </p>
    </div>
  );
}

// Cases' pick-a-case list at 1280x630 (v0.65.0): a second row of cards that misses by 10 px.
function Gaps({ whole }: { whole: boolean }): ReactElement {
  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <p style={{ margin: 0, height: 40 }}>open a case</p>
      <Box id="above" whole={whole}>
        <ul style={{ ...GRID, gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          {list(12).map((i) => (
            <li key={i} style={{ height: 247 }}>
              case {i}
            </li>
          ))}
        </ul>
      </Box>
      <p id="after" style={{ margin: 0, height: 60 }}>
        the prize legend
      </p>
    </div>
  );
}

// Mini Games' round at 390 x 844 (v0.66.9): the last whole row, a gap, and the ranking card's own row across the foot.
function Round({ whole }: { whole: boolean }): ReactElement {
  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: 600, display: 'flex' }}>
        <Box id="round" whole={whole}>
          {/* A sticky part keeps the shown rows from taking the room (./wholeRowsRoom), as Mini Games' bar does. */}
          <div style={{ position: 'sticky', top: 0, height: 1 }} />
          <ul style={PLAIN}>
            {list(9).map((i) => (
              <li key={i} style={{ height: 52 }}>
                row {i}
              </li>
            ))}
          </ul>
          <ul style={{ ...PLAIN, paddingTop: 41 }}>
            <li style={{ height: 100 }}>own row</li>
            <li style={{ height: 52 }}>after it</li>
          </ul>
        </Box>
      </div>
    </div>
  );
}

export function WholeRowsScreen(): ReactElement {
  const query = new URLSearchParams(window.location.search);
  const whole = query.get('whole') !== '0';
  const root = useFitScale<HTMLDivElement>('mini-games', 'whole-rows', true);
  if (query.get('column') === 'gaps') return <Gaps whole={whole} />;
  if (query.get('column') === 'round') return <Round whole={whole} />;
  if (query.has('column')) return <Column whole={whole} />;
  return (
    <div
      ref={root}
      data-testid="fitted"
      style={{ height: '100vh', display: 'flex', gap: 8, padding: 8, boxSizing: 'border-box' }}
    >
      <Box id="even" whole={whole}>
        <ul style={PLAIN}>
          {list(30).map((i) => (
            <li key={i}>row {i}</li>
          ))}
        </ul>
      </Box>
      <Box id="mixed" whole={whole}>
        <ul style={PLAIN}>
          {list(20).map((i) => (
            <li key={i}>
              row {i}
              {i % 3 === 0 ? <div>and its comment</div> : null}
            </li>
          ))}
        </ul>
      </Box>
      <Box id="cards" whole={whole}>
        <ul style={GRID}>
          {list(24).map((i) => (
            <li key={i} style={{ height: 52 }}>
              card {i}
            </li>
          ))}
        </ul>
      </Box>
      <Box id="grouped" whole={whole}>
        <Grouped />
      </Box>
      <Box id="table" whole={whole}>
        <Table />
      </Box>
      <Box id="panel" whole={whole}>
        <Panel />
      </Box>
    </div>
  );
}
