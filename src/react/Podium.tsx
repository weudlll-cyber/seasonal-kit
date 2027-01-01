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

import { moreProps, withOwn, type MoreButton, type OwnAttrs } from './ownAttrs.js';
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
  readonly prizes?: { readonly label: string; readonly items: readonly PodiumPrize[] };
  /** `false`: the viewer's figure does not laugh (default: once, not under reduced motion). */
  readonly cheer?: boolean;
  readonly className?: string;
  readonly id?: string;
  /** The game's own test id and hover title, on the podium's outer element (K357). */
  readonly 'data-testid'?: string;
  readonly title?: string;
}

const PLACES = 3;

function Steps(p: {
  readonly placed: PodiumProps['placed'] | undefined;
  readonly own: string | undefined;
  readonly label: string;
  readonly form: PodiumProps['form'] | undefined;
}): ReactElement | null {
  const placed = (p.placed ?? []).slice(0, PLACES);
  if (placed.length === 0) return null;
  return (
    <ol className="sk-podium" data-sk-form={p.form ?? 'steps'} aria-label={p.label}>
      {placed.map((one, i) => (
        <li
          key={one.key}
          {...withOwn(
            {
              className: 'sk-podium-step',
              'data-sk-place': one.place,
              'data-sk-slot': i + 1,
              'data-sk-tone': one.tone,
              ...(p.own === one.key ? { 'data-sk-viewer': '' } : {}),
            },
            one.attrs,
          )}
        >
          <span className="sk-podium-figure">{one.figure}</span>
          <span className="sk-podium-name">
            {one.name}
            {one.note === undefined ? null : <span className="sk-podium-note"> {one.note}</span>}
          </span>
          <span className="sk-podium-base">{one.place}</span>
        </li>
      ))}
    </ol>
  );
}

function Winners(p: {
  readonly winners: NonNullable<PodiumProps['winners']>;
  readonly own: string | undefined;
}): ReactElement {
  const { winners } = p;
  return (
    <>
      <ul className="sk-winners" aria-label={winners.label}>
        {winners.items.map((w) => (
          <li key={w.key} {...withOwn(p.own === w.key ? { 'data-sk-viewer': '' } : {}, w.attrs)}>
            <span className="sk-podium-figure">{w.figure}</span>
            <span className="sk-podium-name">{w.name}</span>
          </li>
        ))}
      </ul>
      {winners.more === undefined ? null : (
        <div className="sk-winners-more">
          <button {...moreProps(winners.more)}>{winners.more.label}</button>
        </div>
      )}
    </>
  );
}

function Prizes(p: { readonly prizes: NonNullable<PodiumProps['prizes']> }): ReactElement {
  return (
    <ul className="sk-prizes" aria-label={p.prizes.label}>
      {p.prizes.items.map((prize) => (
        <li key={prize.key} {...withOwn({}, prize.attrs)}>
          {prize.figure === undefined ? null : (
            <span className="sk-podium-figure">{prize.figure}</span>
          )}
          <span className="sk-podium-name">{prize.label}</span>
          {prize.holder === undefined ? null : (
            <span className="sk-podium-name">{prize.holder}</span>
          )}
          <span className="sk-prize-state">{prize.state}</span>
        </li>
      ))}
    </ul>
  );
}

export function Podium(p: PodiumProps): ReactElement {
  return (
    <div
      className={['sk-podium-block', p.className].filter(Boolean).join(' ')}
      data-sk-block="podium"
      data-sk-cheer={p.cheer === false ? 'off' : undefined}
      data-testid={p['data-testid']}
      title={p.title}
      {...(p.id === undefined ? {} : { id: p.id })}
    >
      <Steps placed={p.placed} own={p.own} label={p.label} form={p.form} />
      {p.winners === undefined ? null : <Winners winners={p.winners} own={p.own} />}
      {p.prizes === undefined ? null : <Prizes prizes={p.prizes} />}
    </div>
  );
}
