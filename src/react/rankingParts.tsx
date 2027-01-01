/**
 * @file   src/react/rankingParts.tsx
 * @brief  The rows of `Ranking`: the list form, the table form, the place cell and a group's divider (K323, K364).
 *
 * Responsibility: what `Ranking` draws inside its box. A row's marks are the data attributes the stylesheet and the scroll
 *                 box read (`data-sk-row`, `-place`, `-own`, `-out`, `-moved`, `-medal`); the game's own attributes of a
 *                 row (`attrs`, ./ownAttrs) come first and the kit's marks after, so a game cannot take one away. The place
 *                 cell is the number, or the game's `placeText`; a row that `moved` up adds the game's words for it, read
 *                 out and not shown. A table with `placeColumn={false}` has no place head and no row head.
 * Depends on:     react, ./ownAttrs, ./rankingTypes
 * Used by:        ./Ranking
 * Source:         split out of ./Ranking (K364), unchanged except for the options ./rankingTypes names.
 */
import type { ReactElement, ReactNode } from 'react';

import { withOwn } from './ownAttrs.js';
import type { Common, RankColumn, RankGroup, RankRowBase } from './rankingTypes.js';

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
function Place<R extends RankRowBase>(p: {
  readonly c: Common<R>;
  readonly row: R;
  readonly index: number;
}): ReactElement {
  return (
    <>
      {p.c.placeText === undefined ? p.row.place : p.c.placeText(p.row, p.index)}
      {p.row.moved === true && p.c.movedLabel !== undefined ? (
        <span className="sk-visually-hidden">{p.c.movedLabel}</span>
      ) : null}
    </>
  );
}

function Divider(p: {
  readonly label: string;
  readonly table: number;
  readonly hidden: boolean;
}): ReactElement {
  const hide = p.hidden ? { 'aria-hidden': true } : {};
  return p.table > 0 ? (
    <tr className="sk-rank-divider" role="separator" aria-label={p.label} {...hide}>
      <td colSpan={p.table}>{p.label}</td>
    </tr>
  ) : (
    <li className="sk-rank-divider" {...hide}>
      {p.label}
    </li>
  );
}

function RowAndDivider(p: {
  readonly group: RankGroup | undefined;
  readonly table: number;
  readonly hidden: boolean;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <>
      {p.group === undefined ? null : (
        <Divider label={p.group.label} table={p.table} hidden={p.hidden} />
      )}
      {p.children}
    </>
  );
}

export function ListRows<R extends RankRowBase>(
  p: Common<R> & {
    readonly renderRow: (row: R, index: number) => ReactNode;
    readonly renderFigure: ((row: R, index: number) => ReactNode) | undefined;
  },
): ReactElement {
  return (
    <ol className="sk-rank-list" aria-label={p.label}>
      {p.rows.map((row, i) => (
        <RowAndDivider
          key={row.key}
          group={opening(p.groups, p.rows, i)}
          table={0}
          hidden={p.dividerHidden === true}
        >
          <li {...withOwn({ className: 'sk-rank-row', ...marks(p, row) }, row.attrs)}>
            <span className="sk-rank-place">
              <Place c={p} row={row} index={i} />
            </span>
            <span className="sk-rank-body">{p.renderRow(row, i)}</span>
            {p.renderFigure === undefined ? null : (
              <span className="sk-rank-figure">{p.renderFigure(row, i)}</span>
            )}
          </li>
        </RowAndDivider>
      ))}
    </ol>
  );
}

const classOf = (column: RankColumn | undefined): { className?: string } =>
  column?.className === undefined ? {} : { className: column.className };

export function TableRows<R extends RankRowBase>(
  p: Common<R> & {
    readonly placeHead: ReactNode;
    readonly placeColumn: boolean;
    readonly columns: readonly RankColumn[];
    readonly renderCells: (row: R, index: number) => readonly ReactNode[];
  },
): ReactElement {
  return (
    <table className="sk-rank-table" aria-label={p.label}>
      <thead>
        <tr>
          {p.placeColumn ? (
            <th scope="col" className="sk-rank-place">
              {p.placeHead}
            </th>
          ) : null}
          {p.columns.map((c) => (
            <th key={c.id} scope="col" data-sk-align={c.align} {...classOf(c)}>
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
            table={p.columns.length + (p.placeColumn ? 1 : 0)}
            hidden={p.dividerHidden === true}
          >
            <tr {...withOwn(marks(p, row), row.attrs)}>
              {p.placeColumn ? (
                <th scope="row" className="sk-rank-place">
                  <Place c={p} row={row} index={i} />
                </th>
              ) : null}
              {p.renderCells(row, i).map((cell, c) => (
                <td
                  key={p.columns[c]?.id ?? c}
                  data-sk-align={p.columns[c]?.align}
                  {...classOf(p.columns[c])}
                >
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
