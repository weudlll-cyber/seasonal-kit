/**
 * @file   src/react/Podium.tsx
 * @brief  The winners of a result: up to three placed players on steps or rows, a row of winners, the prizes (K324).
 *
 * Responsibility: the part of a result that says who won (the list of all placings is `Ranking`, the card around it
 *                 `Panel`, the composition `ResultFrame`). `placed` are up to three `{ key, place, name, figure?, note? }`
 *                 in the server's order, with the server's places: the block never sorts, ranks or breaks a tie, never
 *                 pads to three and shows no fourth; equal places stand on the same step. `form="steps"` (default) is the
 *                 podium, first in the middle on the highest step, where the block is 24 rem wide or more (a container
 *                 query, ./podium.css) and rows below that; `form="rows"` is the rows always. The DOM order is the place
 *                 order, the visual order of the steps is done in CSS. `own` marks the viewer's step (`data-sk-viewer`).
 *                 `winners` is a row of figures with the name under each and, with `more`, a button the project words;
 *                 `prizes` are plaques (a figure, a label, the holder, a state text). The figure is the project's art: the
 *                 block draws none and has no word of its own. It measures nothing, reads no `--fit` in script (the step
 *                 heights are CSS tokens that fall back to a plain base) and needs no scroll box.
 * Depends on:     react, ../../css/podium.css (through ../../css/blocks.css)
 * Source:         new in the kit (K324); docs/HANDBOOK.md "Podium".
 */
import type { ReactElement, ReactNode } from 'react';
/** One placed player: the server's place and name; the figure and the note are the project's. */
export interface PodiumPlaced {
    readonly key: string;
    readonly place: number;
    readonly name: string;
    readonly figure?: ReactNode;
    readonly note?: ReactNode;
}
export interface PodiumWinner {
    readonly key: string;
    readonly name: string;
    readonly figure?: ReactNode;
}
export interface PodiumPrize {
    readonly key: string;
    readonly label: ReactNode;
    readonly holder?: ReactNode;
    /** The project's text for where the prize stands. */
    readonly state: ReactNode;
    readonly figure?: ReactNode;
}
export interface PodiumProps {
    /** Up to three (a fourth is not shown), in the server's order. */
    readonly placed?: readonly PodiumPlaced[];
    /** The key of the viewer's step or winner. */
    readonly own?: string;
    /** The podium's name (read by a screen reader). */
    readonly label: string;
    readonly form?: 'steps' | 'rows';
    readonly winners?: {
        readonly label: string;
        readonly items: readonly PodiumWinner[];
        readonly more?: {
            readonly label: ReactNode;
            readonly onMore: () => void;
        };
    };
    readonly prizes?: {
        readonly label: string;
        readonly items: readonly PodiumPrize[];
    };
    readonly className?: string;
    readonly id?: string;
    /** The game's own test id and hover title, on the podium's outer element (K357). */
    readonly 'data-testid'?: string;
    readonly title?: string;
}
export declare function Podium(p: PodiumProps): ReactElement;
