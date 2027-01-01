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
    readonly more?: {
        readonly label: ReactNode;
        readonly onMore: () => void;
    };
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
export type RankingProps<R extends RankRowBase> = Common<R> & ({
    readonly form?: 'list';
    readonly renderRow: (row: R, index: number) => ReactNode;
    readonly renderFigure?: (row: R, index: number) => ReactNode;
} | {
    readonly form: 'table';
    /** The place column's head. */
    readonly placeHead: ReactNode;
    readonly columns: readonly RankColumn[];
    /** One cell per column. */
    readonly renderCells: (row: R, index: number) => readonly ReactNode[];
});
export declare function Ranking<R extends RankRowBase>(p: RankingProps<R>): ReactElement;
export {};
