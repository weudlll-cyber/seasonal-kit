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
import type { ReactElement, ReactNode } from 'react';
import { type LoadStateProps } from './LoadState.js';
export interface RankingMarks {
    readonly moved?: boolean;
    readonly out?: boolean;
    readonly medal?: 1 | 2 | 3;
}
export interface RankingRow {
    readonly key: string;
    readonly place: number | null;
    readonly marks?: RankingMarks;
}
export interface RankingGroup {
    readonly label: ReactNode;
    readonly keys: readonly string[];
}
export interface RankingHead {
    readonly id: string;
    readonly head: string;
    readonly align?: 'start' | 'end';
}
interface Common<R extends RankingRow> {
    readonly rows: readonly R[];
    readonly own?: string;
    readonly label: string;
    readonly groups?: readonly RankingGroup[];
    readonly leastRows?: number;
    readonly scroll?: boolean;
    readonly state?: LoadStateProps;
    readonly more?: {
        readonly label: ReactNode;
        readonly onMore: () => void;
    };
}
export type RankingProps<R extends RankingRow> = (Common<R> & {
    readonly form?: 'list';
    readonly renderRow: (row: R) => ReactNode;
    readonly figure?: (row: R) => ReactNode;
    readonly columns?: 1 | 2;
}) | (Common<R> & {
    readonly form: 'table';
    readonly placeHead: string;
    readonly heads: readonly RankingHead[];
    readonly cell: (row: R, id: string) => ReactNode;
});
export declare function Ranking<R extends RankingRow>(p: RankingProps<R>): ReactElement;
export {};
