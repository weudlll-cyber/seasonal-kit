/**
 * @file   showcase/BlocksRanking.tsx
 * @brief  The Ranking block in every form it has, for the blocks screen and for the bench's recordings (K323).
 *
 * Responsibility: `RankingForm` draws one form of `Ranking` from a name and two numbers: `list` (medals, a figure, the own row
 *                 held), `ties` (equal places, moved marks), `grouped` (a labelled divider, out rows), `table` (columns, a head
 *                 held, the own row held under it), `narrow` (a column 15 rem wide: the figure under the name), `more` (a button
 *                 after the rows), `empty` (the project's sentence), `split` (two columns, no scroll box) and `unscrolled` (no
 *                 scroll box: every row, in a `Panel` whose body scrolls where the slot is low). `BlocksRanking` is the section
 *                 of `?screen=blocks` that shows them all, in the theme the page was opened with. The recordings
 *                 `ranking-<form>.json` (./recordings) hold the form and its numbers; the bench (./bench/blockScreens) draws them in a
 *                 fitted frame or on a plain page (./bench/BlockFrame). Never shipped.
 * Depends on:     react, ../src/react/Ranking, ../src/react/Panel
 * Used by:        ./BlocksScreen.tsx, ./bench/blockScreens.tsx
 * Source:         new in the kit (K323).
 */
import type { ReactElement } from 'react';

import { Panel } from '../src/react/Panel.js';
import { Ranking, type RankRowBase } from '../src/react/Ranking.js';

export const RANKING_FORMS = [
  'list',
  'ties',
  'grouped',
  'table',
  'narrow',
  'more',
  'empty',
  'split',
  'unscrolled',
  'options',
] as const;
type RankingFormName = (typeof RANKING_FORMS)[number];

export interface RankingFormProps {
  readonly form: RankingFormName;
  /** The number of rows. */
  readonly rows: number;
  /** The viewer's own row (1 counted), 0 for none. */
  readonly own: number;
}

const TIES = [1, 1, 3, 4, 4, 6];

interface Player extends RankRowBase {
  readonly name: string;
  readonly points: number;
}

// `rows` players, best first; with `ties` the places run 1, 1, 3, 4, 4, 6 and the fifth moved up.
function players(rows: number, ties: boolean): Player[] {
  return Array.from({ length: rows }, (_, i) => {
    const place = ties ? (TIES[i] ?? i + 1) : i + 1;
    return {
      key: `p${String(i)}`,
      place,
      name: i === 6 ? 'A player with a rather long name indeed' : `Player ${String(i + 1)}`,
      points: 300 - i * 7,
      ...(ties && i === 4 ? { moved: true } : {}),
    };
  });
}

const keyOf = (own: number): string | undefined => (own > 0 ? `p${String(own - 1)}` : undefined);

// The options a game takes for a swap (K364): its own place text ("#4", words for no place), its own row marks, names cut with an
// ellipsis, a group label hidden from a screen reader, a button that says whether it shows or hides the rest, and a table with
// no place column.
function OptionsForm(p: { readonly rows: number; readonly own: string | undefined }): ReactElement {
  const rows = players(p.rows, true).map((r, i) => ({
    ...r,
    place: i === 5 ? null : r.place,
    attrs: { 'data-testid': `standing-${r.key}`, className: 'game-row' },
  }));
  return (
    <div style={{ display: 'grid', gap: 8, minHeight: 0 }}>
      <Ranking
        rows={rows}
        label="Standings"
        id="rk-options"
        names="ellipsis"
        dividerHidden
        groups={[{ label: 'Still in', keys: rows.slice(0, 4).map((r) => r.key) }]}
        placeText={(r) => (r.place === null ? 'not placed' : `#${String(r.place)}`)}
        renderRow={(r) => r.name}
        renderFigure={(r) => String(r.points)}
        more={{
          label: 'All placings (20)',
          onMore: () => undefined,
          expanded: false,
          controls: 'rk-all',
        }}
        {...(p.own === undefined ? {} : { own: p.own })}
      />
      <Ranking
        form="table"
        rows={rows.slice(0, 3)}
        label="Round standings"
        placeColumn={false}
        scroll={false}
        columns={[
          { id: 'name', head: 'Player', className: 'game-col-name' },
          { id: 'points', head: 'Points', align: 'end' },
        ]}
        renderCells={(r) => [r.name, r.points]}
      />
    </div>
  );
}

function ListForms(p: RankingFormProps): ReactElement {
  const own = keyOf(p.own);
  const rows = players(p.rows, p.form === 'ties');
  const common = {
    rows,
    label: 'Standings',
    movedLabel: 'Moved up',
    renderRow: (r: Player) => (r.key === own ? 'You' : r.name),
    renderFigure: (r: Player) => String(r.points),
    ...(own === undefined ? {} : { own }),
  };
  switch (p.form) {
    case 'ties':
      return <Ranking {...common} id="rk-ties" />;
    case 'narrow':
      return (
        <div style={{ width: 'min(15rem, calc(100vw - 2rem))', display: 'grid', minHeight: 0 }}>
          <Ranking {...common} id="rk-narrow" />
        </div>
      );
    case 'more':
      return (
        <Ranking
          {...common}
          id="rk-more"
          more={{
            label: 'Show more',
            onMore: () => undefined,
          }}
        />
      );
    case 'split':
      return (
        <Panel title="Standings" level={2} id="rk-split">
          <Ranking {...common} scroll={false} split={2} />
        </Panel>
      );
    case 'options':
      return <OptionsForm rows={p.rows} own={own} />;
    case 'unscrolled':
      return (
        <Panel title="Standings" level={2} id="rk-unscrolled">
          <Ranking {...common} scroll={false} />
        </Panel>
      );
    default:
      return <Ranking {...common} medals id="rk-list" />;
  }
}

function GroupedForm(p: RankingFormProps): ReactElement {
  const own = keyOf(p.own);
  const rows = players(p.rows, false).map((r, i) => (i >= p.rows - 4 ? { ...r, out: true } : r));
  const out = rows.filter((r) => r.out === true).map((r) => r.key);
  return (
    <Ranking
      rows={rows}
      label="Standings"
      id="rk-grouped"
      renderRow={(r) => (r.key === own ? 'You' : r.name)}
      renderFigure={(r) => String(r.points)}
      groups={[{ label: 'Out', keys: out }]}
      {...(own === undefined ? {} : { own })}
    />
  );
}

function TableForm(p: RankingFormProps): ReactElement {
  const own = keyOf(p.own);
  return (
    <Ranking
      form="table"
      rows={players(p.rows, false)}
      label="Match standings"
      id="rk-table"
      placeHead="Place"
      columns={[
        { id: 'name', head: 'Player' },
        { id: 'points', head: 'Points', align: 'end' },
        { id: 'wins', head: 'Wins', align: 'end' },
      ]}
      renderCells={(r, i) => [r.key === own ? 'You' : r.name, r.points, i % 5]}
      {...(own === undefined ? {} : { own })}
    />
  );
}

export function RankingForm(p: RankingFormProps): ReactElement {
  if (p.form === 'table') return <TableForm {...p} />;
  if (p.form === 'grouped') return <GroupedForm {...p} />;
  if (p.form === 'empty') {
    return (
      <Ranking rows={[]} label="Standings" empty="Nobody has scored yet." renderRow={() => null} />
    );
  }
  return <ListForms {...p} />;
}

/** Every form of the ranking, in cells of a fixed height, for `?screen=blocks`. */
export function BlocksRanking(): ReactElement {
  return (
    <section
      aria-labelledby="blocks-ranking"
      className="showcase-section"
      data-testid="blocks-ranking"
    >
      <h2 id="blocks-ranking">Ranking</h2>
      <div
        style={{
          display: 'grid',
          gap: 16,
          gridTemplateColumns: 'repeat(auto-fit, minmax(18rem, 1fr))',
        }}
      >
        {RANKING_FORMS.map((form) => (
          <div key={form} style={{ height: form === 'empty' ? 'auto' : 300, display: 'grid' }}>
            <RankingForm
              form={form}
              rows={form === 'empty' ? 0 : 20}
              own={form === 'empty' ? 0 : 9}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
