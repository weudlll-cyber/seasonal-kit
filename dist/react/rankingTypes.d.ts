/**
 * @file   src/react/rankingTypes.ts
 * @brief  The types of `Ranking`: a row, a column, a group, the button for more, and the props (K323, K364).
 *
 * Responsibility: what a game gives `Ranking`. Every option added after K323 has the block's earlier look as its default:
 *                 `placeText` (the place cell's text, for "#4" or words for a place that is none), `placeColumn={false}`
 *                 (a table with no place column), a column's `className`, `names="ellipsis"` (a name is never broken and
 *                 ends in "..." where it is cut), `dividerHidden` (a group's label is no row of its own for a screen
 *                 reader), the `more` button's `expanded`, `controls`, `className` and `data-testid`, and a row's `attrs`
 *                 (./ownAttrs: its test id, data marks, class and title).
 * Depends on:     react (types), ./ownAttrs
 * Used by:        ./Ranking, ./rankingParts
 * Source:         split out of ./Ranking (K364); the options are new (step A inventories of Bingo, Cases, Mini Games).
 */
import type { ReactNode } from 'react';
import type { MoreButton, OwnAttrs } from './ownAttrs.js';
/** What every row has: a key and the server's place (`null`: not placed). */
export interface RankRowBase {
    readonly key: string;
    readonly place: number | null;
    /** The row moved up (the project decides; the block only draws the mark). */
    readonly moved?: boolean;
    /** The row is out (dimmed). */
    readonly out?: boolean;
    /** The game's own test id, data marks, class and title on the row (the `li` or the `tr`). */
    readonly attrs?: OwnAttrs;
}
/** One column of the table form. */
export interface RankColumn {
    readonly id: string;
    readonly head: ReactNode;
    readonly align?: 'start' | 'end' | 'center';
    /** The game's class on the column's head and cells, for its own width. */
    readonly className?: string;
}
/** A labelled divider before the first row of a group (rows keep the order they were given in). */
export interface RankGroup {
    readonly label: string;
    readonly keys: readonly string[];
}
/** The button after the last row. */
export type RankMore = MoreButton;
export interface Common<R extends RankRowBase> {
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
    readonly more?: RankMore;
    /** What shows with no rows. */
    readonly empty?: ReactNode;
    /** The words for a row that `moved` up, read out in its place cell (the block draws the triangle, the project says it). */
    readonly movedLabel?: string;
    /** The place cell's text (default: the number, or nothing for `null`): a game's "#4", or its words for no place. */
    readonly placeText?: (row: R, index: number) => ReactNode;
    /** `ellipsis`: a name is not broken inside a word and ends in "..." where it is cut (default `break`). */
    readonly names?: 'break' | 'ellipsis';
    /** A group's label is hidden from a screen reader: it is no row of its own (default: read as a list item). */
    readonly dividerHidden?: boolean;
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
    readonly placeHead?: ReactNode;
    /** `false`: no place column (a table of rows that are not placed); `placeHead` is then not shown. */
    readonly placeColumn?: boolean;
    readonly columns: readonly RankColumn[];
    /** One cell per column. */
    readonly renderCells: (row: R, index: number) => readonly ReactNode[];
});
