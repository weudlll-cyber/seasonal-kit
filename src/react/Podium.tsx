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
import type { CSSProperties, ReactElement, ReactNode } from 'react';

import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';

export interface PodiumPlaced {
  readonly key: string;
  // The server's place; equal places are shown as given.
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
  // Where the prize stands, in the project's words.
  readonly state: ReactNode;
  // Who holds it: the project's figure and name; none while nobody does.
  readonly holder?: ReactNode;
}

interface Common {
  // The list's accessible name (not shown).
  readonly label: string;
}

export type PodiumProps =
  | (Common & {
      readonly form?: 'steps' | 'rows';
      // At most three are shown, in the order given.
      readonly placed: readonly PodiumPlaced[];
      readonly own?: string;
      // The project's art for a placed one; the block draws none.
      readonly figure: (placed: PodiumPlaced) => ReactNode;
    })
  | (Common & {
      readonly form: 'winners';
      readonly winners: readonly PodiumWinner[];
      readonly own?: string;
      readonly figure: (winner: PodiumWinner) => ReactNode;
    })
  | (Common & {
      readonly form: 'prizes';
      readonly prizes: readonly PodiumPrize[];
    });

// Three places are the podium; a fourth is not drawn.
const STEPS = 3;
// The delay between two winners' jumps, in milliseconds.
const STAGGER_MS = 90;

// The step a place stands on: 1, 2, or 3 for the rest, so a tie shares the height of its number.
function stepOf(place: number): 1 | 2 | 3 {
  return place <= 1 ? 1 : place === 2 ? 2 : 3;
}

function Steps(p: Extract<PodiumProps, { placed: unknown }>): ReactElement {
  const form = p.form ?? 'steps';
  return (
    <ol className="sk-podium" data-sk-block="podium" data-sk-form={form} aria-label={p.label}>
      {p.placed.slice(0, STEPS).map((one) => (
        <li
          key={one.key}
          className="sk-podium-step"
          value={one.place}
          data-sk-place={one.place}
          data-sk-step={stepOf(one.place)}
          data-sk-mine={one.key === p.own ? '' : undefined}
        >
          <span className="sk-podium-figure">{p.figure(one)}</span>
          <span className="sk-podium-name" title={one.name}>
            {one.name}
          </span>
          <span className="sk-podium-base">{one.place}</span>
        </li>
      ))}
    </ol>
  );
}

function Winners(p: Extract<PodiumProps, { form: 'winners' }>): ReactElement {
  // The scroll box is a Tab stop and a named region only while it scrolls, as the kit's other boxes are.
  const stop = useScrollTabStop(undefined, p.label);
  return (
    <ScrollBox
      className="sk-podium-winners"
      leastRows={1}
      boxRef={stop}
      data-sk-block="podium"
      data-sk-form="winners"
    >
      <ul className="sk-podium-winners-list">
        {p.winners.map((one, at) => (
          <li
            key={one.key}
            className="sk-podium-winner"
            data-sk-mine={one.key === p.own ? '' : undefined}
            style={{ '--sk-podium-delay': `${String(at * STAGGER_MS)}ms` } as CSSProperties}
          >
            <span className="sk-podium-figure">{p.figure(one)}</span>
            <span className="sk-podium-name" title={one.name}>
              {one.name}
            </span>
          </li>
        ))}
      </ul>
    </ScrollBox>
  );
}

function Prizes(p: Extract<PodiumProps, { form: 'prizes' }>): ReactElement {
  return (
    <ul
      className="sk-plain-list sk-podium-prizes"
      data-sk-block="podium"
      data-sk-form="prizes"
      aria-label={p.label}
    >
      {p.prizes.map((prize) => (
        <li key={prize.key}>
          <span>{prize.label}</span>
          <span className="sk-podium-prize-state">{prize.state}</span>
          {prize.holder === undefined ? null : (
            <span className="sk-podium-holder">{prize.holder}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Podium(p: PodiumProps): ReactElement {
  if (p.form === 'winners') return <Winners {...p} />;
  if (p.form === 'prizes') return <Prizes {...p} />;
  return <Steps {...p} />;
}
