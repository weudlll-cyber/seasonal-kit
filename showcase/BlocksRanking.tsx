/**
 * @file   showcase/BlocksRanking.tsx
 * @brief  The ranking block in every form, for the blocks screen (`?screen=blocks`, K274).
 *
 * Responsibility: each case in the place a game would put it, as `data-testid="case-ranking-<name>"`: ten rows, 160
 *                 rows in a slot (scrolls; the foot shadow; the viewer's own row held at the foot, at the top and in
 *                 view), ties and a row with no place, a grouped list with out rows and a divider, the moved and medal
 *                 marks, the table form with its head held and its own row below it, two columns, a long name (the
 *                 ellipsis), a ranking inside a panel (`scroll={false}`, one scroll box) and the states. Never shipped.
 * Source:         new in the kit (K274).
 */
import type { ReactElement } from 'react';

import { Panel, Ranking, type RankingRow } from '../src/react/index.js';

interface Player extends RankingRow {
  readonly name: string;
  readonly points: number;
}

const NAMES = ['Ada', 'Bo', 'Cy', 'Di', 'Eve', 'Fay', 'Gus', 'Hal', 'Ivy', 'Jo'];

function players(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => ({
    key: `p${String(i + 1)}`,
    place: i + 1,
    name: `${NAMES[i % NAMES.length] ?? 'Ada'} ${String(i + 1)}`,
    points: 200 - i,
  }));
}

const body = (r: Player): string => r.name;
const figure = (r: Player): string => `${String(r.points)} pts`;

const TIES: Player[] = [
  { key: 'a', place: 1, name: 'Ada', points: 30 },
  { key: 'b', place: 2, name: 'Bo', points: 20 },
  { key: 'c', place: 2, name: 'Cy', points: 20 },
  { key: 'd', place: 4, name: 'Di', points: 10 },
  { key: 'e', place: null, name: 'Ed (not placed)', points: 0 },
];

const MARKED: Player[] = players(5).map((p, i) => ({
  ...p,
  marks: { ...(i < 3 ? { medal: (i + 1) as 1 | 2 | 3 } : {}), moved: i === 3, out: i === 4 },
}));

const LONG: Player[] = [
  {
    key: 'l1',
    place: 1,
    name: 'A name that is much longer than any row has room for in a column',
    points: 99,
  },
  ...players(3).slice(1),
];

const GROUPED = players(8).map((p, i) => (i >= 6 ? { ...p, marks: { out: true } } : p));

const done = (): void => undefined;

function Heads(): ReactElement {
  return (
    <Ranking
      form="table"
      rows={players(60)}
      own="p30"
      label="Leaderboard"
      placeHead="Place"
      heads={[
        { id: 'name', head: 'Player' },
        { id: 'points', head: 'Points', align: 'end' },
      ]}
      cell={(r: Player, id) => (id === 'name' ? r.name : String(r.points))}
    />
  );
}

function ShortLists(): ReactElement {
  return (
    <div className="showcase-row">
      <div className="showcase-column" data-testid="case-ranking-ten">
        <Ranking
          rows={players(10)}
          label="Ten rows"
          renderRow={body}
          figure={figure}
          more={{ label: 'Show 50 more', onMore: done }}
        />
      </div>
      <div className="showcase-column" data-testid="case-ranking-ties">
        <Ranking rows={TIES} label="Ties" renderRow={body} figure={figure} own="c" />
      </div>
      <div className="showcase-column" data-testid="case-ranking-marks">
        <Ranking rows={MARKED} label="Marks" renderRow={body} figure={figure} />
      </div>
    </div>
  );
}

function Slots(): ReactElement {
  return (
    <div className="showcase-row">
      <div className="showcase-slot showcase-column" data-testid="case-ranking-long">
        <Ranking rows={players(160)} own="p80" label="160 rows" renderRow={body} figure={figure} />
      </div>
      <div className="showcase-slot showcase-column" data-testid="case-ranking-table">
        <Heads />
      </div>
      <div className="showcase-column" data-testid="case-ranking-groups">
        <Ranking
          rows={GROUPED}
          label="Groups"
          renderRow={body}
          figure={figure}
          groups={[
            { label: 'Still in', keys: GROUPED.slice(0, 6).map((p) => p.key) },
            { label: 'Out in the cut', keys: GROUPED.slice(6).map((p) => p.key) },
          ]}
        />
      </div>
    </div>
  );
}

function Others(): ReactElement {
  return (
    <div className="showcase-row">
      <div className="showcase-wide-column" data-testid="case-ranking-columns">
        <Ranking
          rows={players(10)}
          label="Two columns"
          renderRow={body}
          figure={figure}
          columns={2}
          own="p3"
        />
      </div>
      <div className="showcase-narrow" data-testid="case-ranking-narrow">
        <Ranking rows={LONG} label="A long name" renderRow={body} figure={figure} />
      </div>
      <div className="showcase-slot showcase-column" data-testid="case-ranking-panel">
        <Panel title="Standings in a panel" level={3} leastRows={3} aside="160">
          <Ranking
            rows={players(160)}
            own="p40"
            label="In a panel"
            renderRow={body}
            figure={figure}
            scroll={false}
          />
        </Panel>
      </div>
      <div className="showcase-column" data-testid="case-ranking-states">
        <Ranking
          rows={[]}
          label="Empty"
          renderRow={body}
          state={{ status: 'empty', children: 'Nobody is placed yet.' }}
        />
        <Ranking
          rows={[]}
          label="Failed"
          renderRow={body}
          state={{
            status: 'failed',
            children: 'The standings could not be loaded.',
            onRetry: done,
          }}
        />
      </div>
    </div>
  );
}

export function BlocksRanking(): ReactElement {
  return (
    <section
      aria-labelledby="blocks-ranking"
      className="showcase-section"
      data-testid="blocks-ranking"
    >
      <h2 id="blocks-ranking">Ranking</h2>
      <ShortLists />
      <Slots />
      <Others />
    </section>
  );
}
