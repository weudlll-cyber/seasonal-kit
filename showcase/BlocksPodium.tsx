/**
 * @file   showcase/BlocksPodium.tsx
 * @brief  The podium block in every form, for the blocks screen (`?screen=blocks`, K274).
 *
 * Responsibility: each case in the place a game would put it, as `data-testid="case-podium-<name>"` (the pictures and
 *                 the specs find them by it): one, two and three placed; a tie for first; the viewer on each step; a
 *                 long name; the rows form (forced, and by a narrow root); 36 winners in their scroll box with no "+N"
 *                 button; prizes with 3, 6 and 12 entries; and the steps in a `ResultFrame`, dense and frameless. The
 *                 figures are the kit's own `Figure` (the block draws none). Never shipped.
 * Source:         new in the kit (K274).
 */
import type { ReactElement } from 'react';

import {
  Figure,
  Panel,
  Podium,
  ResultFrame,
  type PodiumPlaced,
  type PodiumPrize,
} from '../src/react/index.js';

const NAMES = ['Ana', 'Bo', 'Cy', 'Di', 'Ed', 'Flo', 'Gus', 'Hal'];
const PLACED: readonly PodiumPlaced[] = [
  { key: 'ana', place: 1, name: 'Ana' },
  { key: 'bo', place: 2, name: 'Bo' },
  { key: 'cy', place: 3, name: 'Cy' },
];

// The project's art: the kit's own figure, laughing, as a game draws one.
const figure = (p: { readonly key: string }): ReactElement => (
  <Figure decorative fallbackSeed={p.key} pose="cheer" size="3.4rem" />
);

function Steps(p: {
  readonly placed: readonly PodiumPlaced[];
  readonly own?: string;
  readonly form?: 'steps' | 'rows';
}): ReactElement {
  return (
    <Podium
      label="The podium"
      placed={p.placed}
      figure={figure}
      {...(p.own === undefined ? {} : { own: p.own })}
      {...(p.form === undefined ? {} : { form: p.form })}
    />
  );
}

function Counts(): ReactElement {
  return (
    <div className="showcase-row" data-testid="case-podium-counts">
      {[1, 2, 3].map((n) => (
        <div className="showcase-column" key={n}>
          <Steps placed={PLACED.slice(0, n)} />
        </div>
      ))}
    </div>
  );
}

function TieAndOwn(): ReactElement {
  const tie: readonly PodiumPlaced[] = [
    { key: 'ana', place: 1, name: 'Ana' },
    { key: 'bo', place: 1, name: 'Bo' },
    { key: 'cy', place: 3, name: 'Cy' },
  ];
  return (
    <>
      <div className="showcase-row" data-testid="case-podium-tie">
        <div className="showcase-column">
          <Steps placed={tie} />
        </div>
      </div>
      <div className="showcase-row" data-testid="case-podium-own">
        {['ana', 'bo', 'cy'].map((key) => (
          <div className="showcase-column" key={key}>
            <Steps placed={PLACED} own={key} />
          </div>
        ))}
      </div>
    </>
  );
}

function LongAndRows(): ReactElement {
  const long: readonly PodiumPlaced[] = [
    { key: 'ana', place: 1, name: 'Maximilian Alexander von Hohenzollern' },
    { key: 'bo', place: 2, name: 'Bo' },
    { key: 'cy', place: 3, name: 'Konstantinopolitanischer' },
  ];
  return (
    <div className="showcase-row" data-testid="case-podium-narrow">
      <div className="showcase-column" data-testid="case-podium-long">
        <Steps placed={long} />
      </div>
      <div className="showcase-column" data-testid="case-podium-rows">
        <Steps placed={long} form="rows" />
      </div>
      <div className="showcase-narrow" data-testid="case-podium-by-width">
        <Steps placed={PLACED} />
      </div>
    </div>
  );
}

function Winners(): ReactElement {
  const winners = Array.from({ length: 36 }, (_, i) => ({
    key: `w${String(i)}`,
    name: `${NAMES[i % NAMES.length] ?? 'Ana'} ${String(i + 1)}`,
  }));
  return (
    <div className="showcase-slot showcase-wide-column" data-testid="case-podium-winners">
      <Podium form="winners" label="The winners" winners={winners} figure={figure} own="w3" />
    </div>
  );
}

const PRIZES: readonly PodiumPrize[] = Array.from({ length: 12 }, (_, i) => ({
  key: `p${String(i)}`,
  label: `Prize ${String(i + 1)}`,
  state: i % 3 === 0 ? 'in play' : `case ${String(i + 3)}`,
  ...(i % 3 === 0
    ? {}
    : {
        holder: (
          <>
            <Figure decorative fallbackSeed={`p${String(i)}`} view="bust" size="1.6rem" />
            <span>{NAMES[i % NAMES.length]}</span>
          </>
        ),
      }),
}));

function Prizes(): ReactElement {
  return (
    <div className="showcase-row" data-testid="case-podium-prizes">
      {[3, 6, 12].map((n) => (
        <div className={n === 12 ? 'showcase-slot showcase-column' : 'showcase-column'} key={n}>
          <Panel title={`${String(n)} prizes`} level={3} {...(n === 12 ? { leastRows: 3 } : {})}>
            <Podium form="prizes" label={`${String(n)} prizes`} prizes={PRIZES.slice(0, n)} />
          </Panel>
        </div>
      ))}
    </div>
  );
}

function Frames(): ReactElement {
  return (
    <div className="showcase-row" data-testid="case-podium-frames">
      {(['dense', 'frameless'] as const).map((kind) => (
        <div className="showcase-column" data-testid={`case-podium-${kind}`} key={kind}>
          <ResultFrame
            panel={{ level: 3 }}
            dense={kind === 'dense'}
            frameless={kind === 'frameless'}
            headline="Ana wins"
            lines={<p>Three placed</p>}
            placings={<Steps placed={PLACED} own="bo" />}
            signature={kind}
          />
        </div>
      ))}
    </div>
  );
}

export function BlocksPodium(): ReactElement {
  return (
    <section
      aria-labelledby="blocks-podium"
      className="showcase-section"
      data-testid="blocks-podium"
    >
      <h2 id="blocks-podium">Podium</h2>
      <Counts />
      <TieAndOwn />
      <LongAndRows />
      <Winners />
      <Prizes />
      <Frames />
    </section>
  );
}
