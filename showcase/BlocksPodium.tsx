/**
 * @file   showcase/BlocksPodium.tsx
 * @brief  The Podium block in every form it has, for the blocks screen and for the bench's recordings (K324).
 *
 * Responsibility: `PodiumForm` draws one form of `Podium` from a name and two numbers: `steps` (three placed, the viewer's
 *                 on the first), `tie` (two share first), `two` and `one` (never padded), `own` (the viewer on the third
 *                 step), `long` (a long name), `rows` (the rows form forced), `narrow` (the steps form in a 15 rem column,
 *                 which turns to rows), `winners` (a row of figures, "+N more"), `prizes` (plaques; `rows` counts them) and
 *                 `framed` (the steps in a `Panel`). `BlocksPodium` is the section of `?screen=blocks` that shows them all, in
 *                 the theme the page was opened with. The recordings `podium-<form>.json` (./recordings) hold the form and
 *                 its numbers; the bench (./bench/blockScreens) draws them in a fitted frame or on a plain page
 *                 (./bench/BlockFrame). Never shipped.
 * Depends on:     react, ../src/react/Podium, ../src/react/Panel
 * Used by:        ./BlocksScreen.tsx, ./bench/blockScreens.tsx
 * Source:         new in the kit (K324).
 */
import type { ReactElement } from 'react';

import { Panel } from '../src/react/Panel.js';
import { Podium, type PodiumPlaced } from '../src/react/Podium.js';

export const PODIUM_FORMS = [
  'steps',
  'tie',
  'two',
  'one',
  'own',
  'long',
  'rows',
  'narrow',
  'winners',
  'prizes',
  'framed',
  'options',
  'options-rows',
] as const;
type PodiumFormName = (typeof PODIUM_FORMS)[number];

export interface PodiumFormProps {
  readonly form: PodiumFormName;
  /** The number of winners or prizes (forms `winners` and `prizes`). */
  readonly rows: number;
  /** Unused by the podium itself; the recordings keep the bench's two numbers. */
  readonly own: number;
}

const FIGURE = (n: number): ReactElement => (
  <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="14" fill="currentColor" opacity={1 - n * 0.2} />
  </svg>
);

const PLACED: readonly PodiumPlaced[] = [
  { key: 'a', place: 1, name: 'Ada', figure: FIGURE(0), note: '300' },
  { key: 'b', place: 2, name: 'Bo', figure: FIGURE(1), note: '293' },
  { key: 'c', place: 3, name: 'Cy', figure: FIGURE(2), note: '286' },
];

const TIE: readonly PodiumPlaced[] = [
  { key: 'a', place: 1, name: 'Ada', figure: FIGURE(0) },
  { key: 'b', place: 1, name: 'Bo', figure: FIGURE(0) },
  { key: 'c', place: 3, name: 'Cy', figure: FIGURE(2) },
];

const LONG: readonly PodiumPlaced[] = [
  { key: 'a', place: 1, name: 'A player with a rather long name indeed', figure: FIGURE(0) },
  { key: 'b', place: 2, name: 'Bo', figure: FIGURE(1) },
  { key: 'c', place: 3, name: 'Constantinopolitanisch', figure: FIGURE(2) },
];

const count = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

function WinnersForm(p: PodiumFormProps): ReactElement {
  return (
    <Podium
      label="Winners"
      own="w0"
      winners={{
        label: 'All winners',
        items: count(Math.min(p.rows, 12)).map((i) => ({
          key: `w${String(i)}`,
          name: i === 0 ? 'You' : `Player ${String(i + 1)}`,
          figure: FIGURE(i % 4),
        })),
        more: { label: `Show ${String(Math.max(p.rows - 12, 0))} more`, onMore: () => undefined },
      }}
    />
  );
}

function PrizesForm(p: PodiumFormProps): ReactElement {
  return (
    <Podium
      label="Prizes"
      prizes={{
        label: 'Prizes',
        items: count(p.rows).map((i) => ({
          key: `p${String(i)}`,
          label: `Prize ${String(i + 1)}`,
          ...(i % 2 === 0 ? { holder: 'Ada' } : {}),
          state: i % 3 === 0 ? 'Opened' : 'Waiting',
          figure: FIGURE(i % 4),
        })),
      }}
    />
  );
}

// The options a game takes for a swap (K364): a season for each step, the game's own marks, a name that is markup, the
// viewer's cheer off, and a button that says whether it shows or hides the rest.
function OptionsForm({ form }: { readonly form: 'steps' | 'rows' }): ReactElement {
  const tones = ['autumn', 'winter', 'spring'] as const;
  return (
    <Podium
      label="Winners"
      own="a"
      cheer={false}
      form={form}
      data-testid="podium-options"
      placed={PLACED.map((one, i) => ({
        ...one,
        name: <strong>{one.name}</strong>,
        tone: tones[i] ?? 'winter',
        attrs: { 'data-testid': `recap-top-${String(i + 1)}`, className: 'game-step' },
      }))}
      winners={{
        label: 'All winners',
        items: [{ key: 'w', name: 'Wu', figure: FIGURE(1), attrs: { 'data-testid': 'winner-w' } }],
        more: { label: '+3 more', onMore: () => undefined, expanded: false, controls: 'rest' },
      }}
    />
  );
}

// The two forms of the options screen: the steps (rows below 24 rem) and the rows forced (K375).
const OPTION_FORMS: Readonly<Partial<Record<PodiumFormName, 'steps' | 'rows'>>> = {
  options: 'steps',
  'options-rows': 'rows',
};

export function PodiumForm(p: PodiumFormProps): ReactElement {
  const options = OPTION_FORMS[p.form];
  if (options !== undefined) return <OptionsForm form={options} />;
  switch (p.form) {
    case 'tie':
      return <Podium label="Winners" placed={TIE} own="a" />;
    case 'two':
      return <Podium label="Winners" placed={PLACED.slice(0, 2)} own="a" />;
    case 'one':
      return <Podium label="Winners" placed={PLACED.slice(0, 1)} own="a" />;
    case 'own':
      return <Podium label="Winners" placed={PLACED} own="c" />;
    case 'long':
      return <Podium label="Winners" placed={LONG} own="a" />;
    case 'rows':
      return <Podium label="Winners" placed={PLACED} own="b" form="rows" />;
    case 'narrow':
      return (
        <div style={{ width: 'min(15rem, calc(100vw - 2rem))' }}>
          <Podium label="Winners" placed={PLACED} own="a" />
        </div>
      );
    case 'winners':
      return <WinnersForm {...p} />;
    case 'prizes':
      return <PrizesForm {...p} />;
    case 'framed':
      return (
        <Panel title="Result" level={2}>
          <Podium label="Winners" placed={PLACED} own="a" />
        </Panel>
      );
    default:
      return <Podium label="Winners" placed={PLACED} own="a" />;
  }
}

/** Every form of the podium, for `?screen=blocks`. */
export function BlocksPodium(): ReactElement {
  return (
    <section
      aria-labelledby="blocks-podium"
      className="showcase-section"
      data-testid="blocks-podium"
    >
      <h2 id="blocks-podium">Podium</h2>
      <div
        style={{
          display: 'grid',
          gap: 16,
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(26rem, 100%), 1fr))',
        }}
      >
        {PODIUM_FORMS.map((form) => (
          <PodiumForm key={form} form={form} rows={form === 'prizes' ? 6 : 14} own={0} />
        ))}
      </div>
    </section>
  );
}
