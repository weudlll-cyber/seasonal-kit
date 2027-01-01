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
 *                 heights are CSS tokens, `--sk-podium-h-1` to `-3`, that fall back to a plain base; a game sets them on the
 *                 block's class) and needs no scroll box. The options a game takes so that a swap changes none of its words
 *                 or looks (K364, each one's default is the block's own): a step's, winner's or prize's `attrs` (test id,
 *                 data marks, class, title), a placed player's `tone` (a season colour for the step) and a `name` that is
 *                 markup, `cheer={false}`, and the winners' `more` button with `expanded`, `controls`, `className`,
 *                 `data-testid`.
 * Depends on:     react, ../../css/podium.css (through ../../css/blocks.css)
 * Source:         new in the kit (K324); docs/HANDBOOK.md "Podium".
 */
import type { ReactElement, ReactNode } from 'react';
import { type MoreButton, type OwnAttrs } from './ownAttrs.js';
import type { PanelTone } from './Panel.js';
/** One placed player: the server's place and name; the figure and the note are the project's. */
export interface PodiumPlaced {
    readonly key: string;
    readonly place: number;
    /** The name: text, or the game's own markup for it (a kept first ten characters, a word-break control). */
    readonly name: ReactNode;
    readonly figure?: ReactNode;
    readonly note?: ReactNode;
    /** A season colour for the step (the kit's season tokens; the text on it is the kit's on-season colour). */
    readonly tone?: PanelTone;
    /** The game's own test id, data marks, class and title on the step. */
    readonly attrs?: OwnAttrs;
}
export interface PodiumWinner {
    readonly key: string;
    readonly name: ReactNode;
    readonly figure?: ReactNode;
    readonly attrs?: OwnAttrs;
}
export interface PodiumPrize {
    readonly key: string;
    readonly label: ReactNode;
    readonly holder?: ReactNode;
    /** The project's text for where the prize stands. */
    readonly state: ReactNode;
    readonly figure?: ReactNode;
    readonly attrs?: OwnAttrs;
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
        readonly more?: MoreButton;
    };
    readonly prizes?: {
        readonly label: string;
        readonly items: readonly PodiumPrize[];
    };
    /** `false`: the viewer's figure does not laugh (default: once, not under reduced motion). */
    readonly cheer?: boolean;
    readonly className?: string;
    readonly id?: string;
    /** The game's own test id and hover title, on the podium's outer element (K357). */
    readonly 'data-testid'?: string;
    readonly title?: string;
}
export declare function Podium(p: PodiumProps): ReactElement;
