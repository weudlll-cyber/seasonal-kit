/**
 * @file   src/react/Podium.tsx
 * @brief  The podium block: the placed on their steps, the winners as a row of figures, the prizes and who holds them (K274).
 *
 * Responsibility: one root with three forms. `steps` (the default, and `rows`, which the project may force and which a
 *                 root under 18 rem takes by its own width, ../../css/podium.css): up to three `placed`, in the order the
 *                 server gave and never padded (one placed is one step, no empty step), each with the project's figure,
 *                 the name (one line, ellipsis, the full name as its title) and the place number on the step. The DOM
 *                 is in place order; the steps form shows second, first, third by CSS `order`. Equal places show the
 *                 same number and stand on the same step; the next number is the server's. `own` marks the viewer's
 *                 place (`data-sk-mine`, not `data-sk-own`: a step is no row for the scroll box's own-row rule to hold at an edge). `winners` is a wrapping row of the project's figures with the name under
 *                 each, in the kit's scroll box (./ScrollBox: a Tab stop and a region named by `label` while it
 *                 scrolls); there is no "+N more" button and no overlay (a count a game shows is the game's own text).
 *                 `prizes` is a `sk-plain-list` of rows: the prize's label, the project's `state` text and, where it
 *                 has one, the holder (the project's figure and name). The block draws no figure, picks no winner, sorts
 *                 nothing, measures nothing and has no text of its own. The figure's one jump is the sheet's keyframe
 *                 `sk-podium-cheer`, off under reduced motion. It goes in a `ResultFrame`'s `placings` or `middle`.
 * Depends on:     react, ./ScrollBox, ./useScrollTabStop, ../../css/podium.css (taken in by ../../css/blocks.css)
 * Source:         docs/blocks/podium.md of 2026-12-26 (the design), on today's tree; seasonal-mini-games
 *                 packages/ui/src/scene/Podium.tsx and CheerRow.tsx (the steps and the winners), seasonal-cases
 *                 apps/web/src/stage/Plaques.tsx (the prizes).
 */
import type { ReactElement, ReactNode } from 'react';
export interface PodiumPlaced {
    readonly key: string;
    readonly place: number;
    readonly name: string;
}
export interface PodiumWinner {
    readonly key: string;
    readonly name: string;
}
export interface PodiumPrize {
    readonly key: string;
    readonly label: ReactNode;
    readonly state: ReactNode;
    readonly holder?: ReactNode;
}
interface Common {
    readonly label: string;
}
export type PodiumProps = (Common & {
    readonly form?: 'steps' | 'rows';
    readonly placed: readonly PodiumPlaced[];
    readonly own?: string;
    readonly figure: (placed: PodiumPlaced) => ReactNode;
}) | (Common & {
    readonly form: 'winners';
    readonly winners: readonly PodiumWinner[];
    readonly own?: string;
    readonly figure: (winner: PodiumWinner) => ReactNode;
}) | (Common & {
    readonly form: 'prizes';
    readonly prizes: readonly PodiumPrize[];
});
export declare function Podium(p: PodiumProps): ReactElement;
export {};
