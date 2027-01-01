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
 *                 scroll box at all and shows every row (inside a `Panel`, or on a plain scrolling page). It
 *                 measures nothing and reads no `--fit`. The words are the project's: the block has none.
 *                 The options a game takes so that a swap changes none of its words or looks (K364, each one's default
 *                 is the block's own): a row's `attrs` (its test id, data marks, class), `placeText` (the place cell's
 *                 text, as "#4"), a table's `placeColumn={false}` and a column's `className`, `names="ellipsis"`,
 *                 `dividerHidden`, and the `more` button's `expanded`, `controls`, `className`, `data-testid`.
 * Depends on:     react, ./ScrollBox, ./LoadState, ./useScrollTabStop, ./rankingParts, ./rankingTypes,
 *                 ../../css/ranking.css (through ../../css/blocks.css)
 * Source:         new in the kit (K323); docs/HANDBOOK.md "Ranking". The options: K364.
 */
import type { ReactElement } from 'react';

import { LoadState } from './LoadState.js';
import { moreProps } from './ownAttrs.js';
import { ListRows, TableRows } from './rankingParts.js';
import type { RankingProps, RankRowBase } from './rankingTypes.js';
import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';

export type { RankColumn, RankGroup, RankMore, RankingProps, RankRowBase } from './rankingTypes.js';

export function Ranking<R extends RankRowBase>(p: RankingProps<R>): ReactElement {
  const stop = useScrollTabStop(undefined, p.label);
  if (p.rows.length === 0 && p.empty !== undefined) {
    return <LoadState status="empty">{p.empty}</LoadState>;
  }
  const scroll = p.scroll !== false;
  const table = p.form === 'table';
  const inner = table ? (
    <TableRows {...p} placeHead={p.placeHead} placeColumn={p.placeColumn !== false} />
  ) : (
    <ListRows {...p} renderFigure={p.renderFigure} />
  );
  const more =
    p.more === undefined ? null : (
      <div className="sk-rank-more">
        <button {...moreProps(p.more)}>{p.more.label}</button>
      </div>
    );
  const shared = {
    id: p.id,
    'data-testid': p['data-testid'],
    title: p.title,
    'data-sk-block': 'ranking',
    'data-sk-form': table ? 'table' : 'list',
    'data-sk-split': p.split === 2 ? '2' : undefined,
    'data-sk-names': p.names === 'ellipsis' ? 'ellipsis' : undefined,
  };
  const className = ['sk-ranking', p.className].filter(Boolean).join(' ');
  return scroll ? (
    <ScrollBox {...shared} className={className} boxRef={stop} leastRows={p.leastRows ?? 3}>
      {inner}
      {more}
    </ScrollBox>
  ) : (
    // A plain box is a Tab stop only while it scrolls: on an other page (css/page.css) a wide table scrolls inside it.
    <div {...shared} className={className} ref={stop}>
      {inner}
      {more}
    </div>
  );
}
