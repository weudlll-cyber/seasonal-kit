/**
 * @file   src/react/Ranking.tsx
 * @brief  The ranking block: ranked rows with the viewer's own row marked and held in view (K274).
 *
 * Responsibility: a list of rows in the order and with the places the server gave (the block never sorts, ranks or
 *                 renumbers: equal places show the same number, `null` shows none), as a list (`form="list"`: place,
 *                 the project's body and an optional trailing figure) or a table (`form="table"`: a sticky head, the
 *                 place as the row's `th`, one cell per head). The row of `own` carries `data-sk-own`, and the kit's
 *                 sticky rule (../../css/scroll-box.css) holds it at both edges of the box: there is one row, no
 *                 copy. `marks` (moved, out, medal 1 to 3) are booleans the project decides and the block only draws
 *                 as data attributes. `groups` put a divider with the project's label before each group of rows.
 *                 By default the root is a `ScrollBox` that keeps `leastRows` (3) rows in sight (./useLeastRows);
 *                 `scroll={false}` is for a ranking inside a `Panel`, whose body scrolls: never two boxes nested.
 *                 `columns={2}` lays a list out in two columns, filled down first, where its own width allows. With
 *                 `state` (a `LoadState`) that stands in the rows' place. `more` is one button after the rows, with
 *                 the project's words. The block measures nothing and has no text of its own: names, figures,
 *                 heads, labels and sentences are the project's.
 *                 The scrolling root is a Tab stop and a region named by `label` only while it scrolls
 *                 (./useScrollTabStop).
 * Depends on:     react, ./ScrollBox, ./LoadState, ./useScrollTabStop, ../../css/ranking.css (taken in by
 *                 ../../css/blocks.css)
 * Source:         docs/blocks/ranking.md of 2026-12-26 (the design), on today's tree; the rows of seasonal-bingo-royale
 *                 apps/web/src/components/RankRow.tsx and results.css (the default look) and seasonal-mini-games
 *                 apps/web/src/round (the table and the two columns).
 */
import type { CSSProperties, ReactElement, ReactNode } from 'react';

import { LoadState, type LoadStateProps } from './LoadState.js';
import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';

export interface RankingMarks {
  // Moved up since the last count: a mark the project decides, drawn without a slide.
  readonly moved?: boolean;
  // Out of the count: the row is dimmed.
  readonly out?: boolean;
  // The place's medal, 1 to 3 (gold, silver, bronze).
  readonly medal?: 1 | 2 | 3;
}

export interface RankingRow {
  readonly key: string;
  // The server's place; equal places are shown as given. `null`: no place (out, not placed).
  readonly place: number | null;
  readonly marks?: RankingMarks;
}

export interface RankingGroup {
  // The divider's words, the project's.
  readonly label: ReactNode;
  // The keys of the rows in the group, in the order of `rows`.
  readonly keys: readonly string[];
}

export interface RankingHead {
  readonly id: string;
  readonly head: string;
  readonly align?: 'start' | 'end';
}

interface Common<R extends RankingRow> {
  readonly rows: readonly R[];
  // The key of the viewer's row.
  readonly own?: string;
  // The list's accessible name (not shown; a visible heading is the surrounding `Panel`'s title).
  readonly label: string;
  readonly groups?: readonly RankingGroup[];
  // The rows the fit keeps whole; 3 by default. Not used with `scroll={false}`.
  readonly leastRows?: number;
  // A `ScrollBox` by default; false inside a `Panel`, whose body scrolls.
  readonly scroll?: boolean;
  // Instead of the rows: a `LoadState` (the project's test of empty, loading, failed).
  readonly state?: LoadStateProps;
  readonly more?: { readonly label: ReactNode; readonly onMore: () => void };
}

export type RankingProps<R extends RankingRow> =
  | (Common<R> & {
      readonly form?: 'list';
      // The row's body after the place: name, bust, chips.
      readonly renderRow: (row: R) => ReactNode;
      // A figure at the row's end (a score); under the body in a narrow box.
      readonly figure?: (row: R) => ReactNode;
      // Two columns, filled down first, where the box is wide enough; never with `groups`.
      readonly columns?: 1 | 2;
    })
  | (Common<R> & {
      readonly form: 'table';
      // The name of the place column (the heads are read out).
      readonly placeHead: string;
      readonly heads: readonly RankingHead[];
      readonly cell: (row: R, id: string) => ReactNode;
    });

// The row's data attributes: the marks as the CSS reads them, and the one the kit's sticky rule keys on.
function rowAttributes(
  row: RankingRow,
  own: string | undefined,
): Record<string, string | number | undefined> {
  const marks = row.marks;
  return {
    'data-sk-row': '',
    'data-sk-place': row.place ?? undefined,
    'data-sk-own': row.key === own ? '' : undefined,
    'data-sk-out': marks?.out === true ? '' : undefined,
    'data-sk-moved': marks?.moved === true ? '' : undefined,
    'data-sk-medal': marks?.medal,
  };
}

// The rows in the order of `rows`, a divider with its label before each group; rows in no group come first.
function sections<R extends RankingRow>(
  rows: readonly R[],
  groups: readonly RankingGroup[] | undefined,
): ReadonlyArray<{ readonly label: ReactNode; readonly rows: readonly R[] }> {
  if (groups === undefined) return [{ label: null, rows }];
  const grouped = new Set(groups.flatMap((g) => g.keys));
  const rest = rows.filter((r) => !grouped.has(r.key));
  const parts = groups.map((g) => ({
    label: g.label,
    rows: rows.filter((r) => g.keys.includes(r.key)),
  }));
  return rest.length === 0 ? parts : [{ label: null, rows: rest }, ...parts];
}

function ListRows<R extends RankingRow>(
  p: Extract<RankingProps<R>, { renderRow: unknown }>,
): ReactElement {
  const columns = p.columns === 2 && p.groups === undefined ? 2 : 1;
  // The rows a column holds when there are two: the count, not a size, so the CSS can fill down first.
  const style =
    columns === 2
      ? ({ '--sk-rank-rows': Math.ceil(p.rows.length / 2) } as CSSProperties)
      : undefined;
  return (
    <ol className="sk-rank-list" aria-label={p.label} data-sk-columns={columns} style={style}>
      {sections(p.rows, p.groups).map((part, at) => (
        <ListPart key={at} part={part} p={p} />
      ))}
    </ol>
  );
}

function ListPart<R extends RankingRow>(props: {
  readonly part: { readonly label: ReactNode; readonly rows: readonly R[] };
  readonly p: Extract<RankingProps<R>, { renderRow: unknown }>;
}): ReactElement {
  const { part, p } = props;
  return (
    <>
      {part.label === null ? null : <li className="sk-rank-divider">{part.label}</li>}
      {part.rows.map((row) => (
        <li key={row.key} className="sk-rank-row" {...rowAttributes(row, p.own)}>
          <span className="sk-rank-place">{row.place}</span>
          <span className="sk-rank-body">{p.renderRow(row)}</span>
          {p.figure === undefined ? null : <span className="sk-rank-figure">{p.figure(row)}</span>}
        </li>
      ))}
    </>
  );
}

function TableRows<R extends RankingRow>(
  p: Extract<RankingProps<R>, { form: 'table' }>,
): ReactElement {
  return (
    <table className="sk-rank-table" aria-label={p.label}>
      <thead>
        <tr>
          <th scope="col" className="sk-rank-place">
            {p.placeHead}
          </th>
          {p.heads.map((h) => (
            <th key={h.id} scope="col" data-sk-align={h.align}>
              {h.head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sections(p.rows, p.groups).map((part, at) => (
          <TablePart key={at} part={part} p={p} />
        ))}
      </tbody>
    </table>
  );
}

function TablePart<R extends RankingRow>(props: {
  readonly part: { readonly label: ReactNode; readonly rows: readonly R[] };
  readonly p: Extract<RankingProps<R>, { form: 'table' }>;
}): ReactElement {
  const { part, p } = props;
  return (
    <>
      {part.label === null ? null : (
        <tr className="sk-rank-divider">
          <td colSpan={p.heads.length + 1}>{part.label}</td>
        </tr>
      )}
      {part.rows.map((row) => (
        <tr key={row.key} {...rowAttributes(row, p.own)}>
          <th scope="row" className="sk-rank-place">
            {row.place}
          </th>
          {p.heads.map((h) => (
            <td key={h.id} data-sk-align={h.align}>
              {p.cell(row, h.id)}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// The root that scrolls: a `ScrollBox` that is a Tab stop and a region named by the list's label while it scrolls
// (axe `scrollable-region-focusable`), as the kit's other scroll boxes are.
function ScrollRoot(p: {
  readonly label: string;
  readonly form: 'list' | 'table';
  readonly leastRows: number;
  readonly children: ReactNode;
}): ReactElement {
  const stop = useScrollTabStop(undefined, p.label);
  return (
    <ScrollBox
      className="sk-ranking"
      leastRows={p.leastRows}
      boxRef={stop}
      data-sk-block="ranking"
      data-sk-form={p.form}
    >
      {p.children}
    </ScrollBox>
  );
}

export function Ranking<R extends RankingRow>(p: RankingProps<R>): ReactElement {
  const content =
    p.state !== undefined ? (
      <LoadState {...p.state} />
    ) : p.form === 'table' ? (
      <TableRows {...p} />
    ) : (
      <ListRows {...p} />
    );
  const more =
    p.more === undefined || p.state !== undefined ? null : (
      <div className="sk-rank-more">
        <button type="button" className="sk-btn" onClick={p.more.onMore}>
          {p.more.label}
        </button>
      </div>
    );
  const form = p.form ?? 'list';
  return p.scroll === false ? (
    <div className="sk-ranking" data-sk-block="ranking" data-sk-form={form}>
      {content}
      {more}
    </div>
  ) : (
    <ScrollRoot label={p.label} form={form} leastRows={p.leastRows ?? 3}>
      {content}
      {more}
    </ScrollRoot>
  );
}
