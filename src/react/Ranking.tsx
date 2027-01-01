/**
 * @file   src/react/Ranking.tsx
 * @brief  A list of ranked rows, in the list or the table form, the viewer's own row marked and held in view (K323).
 *
 * Responsibility: standings, live placings, leaderboards. Rows are given in the server's order with the server's place
 *                 (`place`, equal places show the same number, `null` shows none): the block never sorts, ranks or
 *                 breaks a tie. `own` is the key of the viewer's row, which gets `data-sk-own`; the kit's scroll box holds
 *                 it at the edge while it is scrolled out of sight (K292), and where the list does not scroll the row stands
 *                 at its place, marked (bold, a bar at its start). `form="list"` (default) is an `ol` of rows (place,
 *                 body, an optional trailing figure; ./Ranking's `renderRow`, `renderFigure`); `form="table"` is a `table` of
 *                 equal columns (`columns`, `renderCells`) with a head that stays at the top and the own row held flush
 *                 under it. `groups` put a labelled divider before each group's first row, `medals` rings the place of the
 *                 first three places, a row's `moved` and `out` set marks, `split` 2 sets the rows down two columns where the
 *                 list is wide, `more` is a button after the last row, `empty` is what shows with no rows (./LoadState).
 *                 The list is a `ScrollBox` (the foot shadow, the thin scrollbar, the own row held; `leastRows`, default 3,
 *                 the rows the fit keeps whole) and a named Tab stop while it scrolls; with `scroll={false}` it is no
 *                 scroll box at all and shows every row (inside a `Panel`, a `ResultFrame`, or on a plain scrolling page). It
 *                 measures nothing and reads no `--fit`. The words are the project's: the block has none.
 * Depends on:     react, ./ScrollBox, ./LoadState, ./useScrollTabStop, ../../css/ranking.css (through ../../css/blocks.css)
 * Source:         new in the kit (K323); docs/HANDBOOK.md "Ranking".
 */
import type { ReactElement, ReactNode } from 'react';

import { LoadState } from './LoadState.js';
import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';

/** What every row has: a key and the server's place (`null`: not placed). */
export interface RankRowBase {
  readonly key: string;
  readonly place: number | null;
  /** The row moved up (the project decides; the block only draws the mark). */
  readonly moved?: boolean;
  /** The row is out (dimmed). */
  readonly out?: boolean;
}

/** One column of the table form. */
export interface RankColumn {
  readonly id: string;
  readonly head: ReactNode;
  readonly align?: 'start' | 'end' | 'center';
}

/** A labelled divider before the first row of a group (rows keep the order they were given in). */
export interface RankGroup {
  readonly label: string;
  readonly keys: readonly string[];
}

interface Common<R extends RankRowBase> {
  readonly rows: readonly R[];
  /** The key of the viewer's row. */
  readonly own?: string;
  /** The list's name (read by a screen reader). */
  readonly label: string;
  readonly groups?: readonly RankGroup[];
  /** Ring the place of the first three places. */
  readonly medals?: boolean;
  /** The rows the fit keeps whole (default 3). */
  readonly leastRows?: number;
  /** `false`: no scroll box, every row shown. */
  readonly scroll?: boolean;
  /** `2`: the rows down two columns where the list is wide enough. */
  readonly split?: 1 | 2;
  /** A button after the last row. */
  readonly more?: { readonly label: ReactNode; readonly onMore: () => void };
  /** What shows with no rows. */
  readonly empty?: ReactNode;
  /** The words for a row that `moved` up, read out in its place cell (the block draws the triangle, the project says it). */
  readonly movedLabel?: string;
  readonly className?: string;
  readonly id?: string;
  /** The game's own test id and hover title, on the list's outer element (K357). */
  readonly 'data-testid'?: string;
  readonly title?: string;
}

export type RankingProps<R extends RankRowBase> = Common<R> &
  (
    | {
        readonly form?: 'list';
        readonly renderRow: (row: R, index: number) => ReactNode;
        readonly renderFigure?: (row: R, index: number) => ReactNode;
      }
    | {
        readonly form: 'table';
        /** The place column's head. */
        readonly placeHead: ReactNode;
        readonly columns: readonly RankColumn[];
        /** One cell per column. */
        readonly renderCells: (row: R, index: number) => readonly ReactNode[];
      }
  );

// The marks of a row, as the data attributes the stylesheet and the scroll box read.
function marks<R extends RankRowBase>(p: Common<R>, row: R): Record<string, string | number> {
  const out: Record<string, string | number> = { 'data-sk-row': '' };
  if (row.place !== null) out['data-sk-place'] = row.place;
  if (p.own === row.key) out['data-sk-own'] = '';
  if (row.out === true) out['data-sk-out'] = '';
  if (row.moved === true) out['data-sk-moved'] = '';
  const medal = row.place;
  if (p.medals === true && medal !== null && medal >= 1 && medal <= 3) out['data-sk-medal'] = medal;
  return out;
}

// The group a row opens, if it is the first of its group.
function opening(
  groups: readonly RankGroup[] | undefined,
  rows: readonly RankRowBase[],
  index: number,
): RankGroup | undefined {
  const row = rows[index];
  const group = groups?.find((g) => row !== undefined && g.keys.includes(row.key));
  const before = rows[index - 1];
  if (group === undefined || (before !== undefined && group.keys.includes(before.key)))
    return undefined;
  return group;
}

// The place and, for a row that moved up, the project's words for it, read out and not shown (the triangle is drawn by CSS).
function Place<R extends RankRowBase>(p: { readonly c: Common<R>; readonly row: R }): ReactElement {
  return (
    <>
      {p.row.place}
      {p.row.moved === true && p.c.movedLabel !== undefined ? (
        <span className="sk-visually-hidden">{p.c.movedLabel}</span>
      ) : null}
    </>
  );
}

function Divider(p: { readonly label: string; readonly table: number }): ReactElement {
  return p.table > 0 ? (
    <tr className="sk-rank-divider" role="separator" aria-label={p.label}>
      <td colSpan={p.table}>{p.label}</td>
    </tr>
  ) : (
    <li className="sk-rank-divider">{p.label}</li>
  );
}

function RowAndDivider(p: {
  readonly group: RankGroup | undefined;
  readonly table: number;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <>
      {p.group === undefined ? null : <Divider label={p.group.label} table={p.table} />}
      {p.children}
    </>
  );
}

function ListRows<R extends RankRowBase>(
  p: Common<R> & {
    readonly renderRow: (row: R, index: number) => ReactNode;
    readonly renderFigure: ((row: R, index: number) => ReactNode) | undefined;
  },
): ReactElement {
  return (
    <ol className="sk-rank-list" aria-label={p.label}>
      {p.rows.map((row, i) => {
        const group = opening(p.groups, p.rows, i);
        return (
          <RowAndDivider key={row.key} group={group} table={0}>
            <li className="sk-rank-row" {...marks(p, row)}>
              <span className="sk-rank-place">
                <Place c={p} row={row} />
              </span>
              <span className="sk-rank-body">{p.renderRow(row, i)}</span>
              {p.renderFigure === undefined ? null : (
                <span className="sk-rank-figure">{p.renderFigure(row, i)}</span>
              )}
            </li>
          </RowAndDivider>
        );
      })}
    </ol>
  );
}

function TableRows<R extends RankRowBase>(
  p: Common<R> & {
    readonly placeHead: ReactNode;
    readonly columns: readonly RankColumn[];
    readonly renderCells: (row: R, index: number) => readonly ReactNode[];
  },
): ReactElement {
  return (
    <table className="sk-rank-table" aria-label={p.label}>
      <thead>
        <tr>
          <th scope="col" className="sk-rank-place">
            {p.placeHead}
          </th>
          {p.columns.map((c) => (
            <th key={c.id} scope="col" data-sk-align={c.align}>
              {c.head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {p.rows.map((row, i) => (
          <RowAndDivider
            key={row.key}
            group={opening(p.groups, p.rows, i)}
            table={p.columns.length + 1}
          >
            <tr {...marks(p, row)}>
              <th scope="row" className="sk-rank-place">
                <Place c={p} row={row} />
              </th>
              {p.renderCells(row, i).map((cell, c) => (
                <td key={p.columns[c]?.id ?? c} data-sk-align={p.columns[c]?.align}>
                  {cell}
                </td>
              ))}
            </tr>
          </RowAndDivider>
        ))}
      </tbody>
    </table>
  );
}

export function Ranking<R extends RankRowBase>(p: RankingProps<R>): ReactElement {
  const stop = useScrollTabStop(undefined, p.label);
  if (p.rows.length === 0 && p.empty !== undefined) {
    return <LoadState status="empty">{p.empty}</LoadState>;
  }
  const scroll = p.scroll !== false;
  const table = p.form === 'table';
  const inner = table ? <TableRows {...p} /> : <ListRows {...p} renderFigure={p.renderFigure} />;
  const more =
    p.more === undefined ? null : (
      <div className="sk-rank-more">
        <button type="button" className="sk-btn" onClick={p.more.onMore}>
          {p.more.label}
        </button>
      </div>
    );
  const shared = {
    id: p.id,
    'data-testid': p['data-testid'],
    title: p.title,
    'data-sk-block': 'ranking',
    'data-sk-form': table ? 'table' : 'list',
    'data-sk-split': p.split === 2 ? '2' : undefined,
  };
  const className = ['sk-ranking', p.className].filter(Boolean).join(' ');
  return scroll ? (
    <ScrollBox {...shared} className={className} boxRef={stop} leastRows={p.leastRows ?? 3}>
      {inner}
      {more}
    </ScrollBox>
  ) : (
    <div {...shared} className={className}>
      {inner}
      {more}
    </div>
  );
}
