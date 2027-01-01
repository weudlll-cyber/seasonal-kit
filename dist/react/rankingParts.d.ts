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
import type { Common, RankColumn, RankRowBase } from './rankingTypes.js';
export declare function ListRows<R extends RankRowBase>(p: Common<R> & {
    readonly renderRow: (row: R, index: number) => ReactNode;
    readonly renderFigure: ((row: R, index: number) => ReactNode) | undefined;
}): ReactElement;
export declare function TableRows<R extends RankRowBase>(p: Common<R> & {
    readonly placeHead: ReactNode;
    readonly placeColumn: boolean;
    readonly columns: readonly RankColumn[];
    readonly renderCells: (row: R, index: number) => readonly ReactNode[];
}): ReactElement;
