/**
 * @file   showcase/BlocksPanel.tsx
 * @brief  The Panel block in every form it has, for the blocks screen and for the bench's recordings (K322).
 *
 * Responsibility: `PanelForm` draws one form of `Panel` from a name and a few numbers: `card` (a heading, an aside, prose,
 *                 a foot), `inset`, `plain` (no frame, no ground), `list` (a list body with the viewer's row held, a foot),
 *                 `tone` (a season's frame), `untitled` (no heading, named by its label) and `narrow` (a column 220 px wide);
 *                 and the options of the website's inventory (K370): `solid` (an opaque ground), `band` (a strip from edge to
 *                 edge), `wash` (a layer behind the words), `ground` (the token `--sk-panel-ground`, and a panel inside it that
 *                 keeps its own) and `more` (no heading, a link at its end, named by its label).
 *                 `BlocksPanel` is the section of `?screen=blocks` that shows them all together, in the theme the page
 *                 was opened with. The recordings in ./recordings (`panel-<form>.json`) hold the form and its numbers; the
 *                 bench (./bench/blockScreens) draws them in a fitted frame or on a plain page (./bench/BlockFrame).
 *                 Never shipped.
 * Depends on:     react, ../src/react/Panel
 * Used by:        ./BlocksScreen.tsx, ./bench/blockScreens.tsx
 * Source:         new in the kit (K322, K370).
 */
import type { CSSProperties, ReactElement } from 'react';

import { Panel } from '../src/react/Panel.js';

export const PANEL_FORMS = [
  'card',
  'inset',
  'plain',
  'list',
  'tone',
  'untitled',
  'narrow',
  'options',
  'solid',
  'band',
  'wash',
  'ground',
  'more',
] as const;
type PanelFormName = (typeof PANEL_FORMS)[number];

export interface PanelFormProps {
  readonly form: PanelFormName;
  /** The rows of a list body. */
  readonly rows: number;
  /** The viewer's own row (1 counted), 0 for none. */
  readonly own: number;
}

const PROSE = [
  'A panel holds a heading, a body and a foot. The body is as high as its words where the page gives it no slot, and scrolls inside the panel where the slot is lower.',
  'Nothing here is measured: the panel needs no scale, no height and no scroll box of its own.',
];

function Prose(): ReactElement {
  return (
    <>
      {PROSE.map((t) => (
        <p key={t} style={{ margin: '0 0 0.5rem' }}>
          {t}
        </p>
      ))}
    </>
  );
}

function Rows(props: { readonly rows: number; readonly own: number }): ReactElement {
  return (
    <ul className="sk-plain-list" style={{ margin: 0, padding: 0 }}>
      {Array.from({ length: props.rows }, (_, i) => (
        <li key={i} data-sk-row="" {...(i + 1 === props.own ? { 'data-sk-own': '' } : {})}>
          {i + 1 === props.own ? 'You' : `Player ${String(i + 1)}`}
        </li>
      ))}
    </ul>
  );
}

const button = (label: string): ReactElement => (
  <button type="button" className="sk-btn">
    {label}
  </button>
);

// The forms whose body is a list of rows.
function ListForm(p: PanelFormProps): ReactElement {
  if (p.form === 'inset') {
    return (
      <Panel title="Recent events" level={2} look="inset" leastRows={3} data-testid="panel-inset">
        <Rows rows={p.rows} own={p.own} />
      </Panel>
    );
  }
  return (
    <Panel
      title="Standings"
      level={2}
      aside={<span>{p.rows} players</span>}
      foot={button('Show more')}
      leastRows={3}
      data-testid="panel-list"
    >
      <Rows rows={p.rows} own={p.own} />
    </Panel>
  );
}

// The options a game takes for a swap (K364): its own name, heading id and look, level 1, a body that never scrolls.
function OptionsPanel(): ReactElement {
  return (
    <Panel
      title="Top of the round"
      level={1}
      aria-label="Round recap"
      titleId="panel-options-title"
      titleLook="plain"
      scroll={false}
      data-testid="panel-options"
    >
      <Prose />
    </Panel>
  );
}

// The forms of K370. The colours are the kit's own season tokens, mixed in the page's ground.
const SEASON = (name: string, percent: number): string =>
  `color-mix(in oklab, var(--sk-color-${name}) ${String(percent)}%, var(--sk-color-surface))`;

function NeedForm(p: { readonly form: 'solid' | 'band' | 'more' }): ReactElement {
  switch (p.form) {
    case 'solid':
      return (
        <Panel
          title="Confirm"
          level={2}
          look="solid"
          foot={button('Close')}
          data-testid="panel-solid"
        >
          <Prose />
        </Panel>
      );
    case 'band':
      return (
        <Panel
          title="Games"
          level={2}
          band={
            <div
              role="img"
              aria-label="Autumn"
              style={{ height: '5rem', background: SEASON('autumn', 70) }}
            />
          }
          data-testid="panel-band"
        >
          <Prose />
        </Panel>
      );
    case 'more':
      return (
        <Panel
          label="Next game"
          aside={
            <a className="sk-btn" href="#more">
              More
            </a>
          }
          data-testid="panel-more"
        >
          <Prose />
        </Panel>
      );
  }
}

// The forms that lay a colour behind or under the panel: a wash, and a ground of the page's own.
function LayerForm(p: { readonly form: 'wash' | 'ground' }): ReactElement {
  switch (p.form) {
    case 'wash':
      return (
        <Panel
          title="Up next"
          level={2}
          wash={
            <div
              style={{
                height: '100%',
                background: `linear-gradient(135deg, ${SEASON('spring', 55)}, ${SEASON('winter', 55)})`,
              }}
            />
          }
          data-testid="panel-wash"
        >
          <Prose />
        </Panel>
      );
    case 'ground':
      return (
        <Panel
          title="Community"
          level={2}
          style={{ '--sk-panel-ground': SEASON('winter', 35) } as CSSProperties}
          data-testid="panel-ground"
        >
          <Panel title="Inside" level={3} look="inset" data-testid="panel-ground-inner">
            <Prose />
          </Panel>
        </Panel>
      );
  }
}

// The forms whose body is running text.
function TextForm(p: { readonly form: Exclude<PanelFormName, 'inset' | 'list'> }): ReactElement {
  switch (p.form) {
    case 'solid':
    case 'band':
    case 'more':
      return <NeedForm form={p.form} />;
    case 'wash':
    case 'ground':
      return <LayerForm form={p.form} />;
    case 'plain':
      return (
        <Panel title="Rules" level={2} look="plain" data-testid="panel-plain">
          <Prose />
        </Panel>
      );
    case 'tone':
      return (
        <Panel title="Winter game" level={2} tone="winter" data-testid="panel-tone">
          <Prose />
        </Panel>
      );
    case 'untitled':
      return (
        <Panel label="Settings" data-testid="panel-untitled">
          <Prose />
        </Panel>
      );
    case 'narrow':
      return (
        <div style={{ width: 220, maxWidth: '100%', display: 'grid', minHeight: 0 }}>
          <Panel
            title="A long heading that wraps"
            level={3}
            aside={<span>12</span>}
            data-testid="panel-narrow"
          >
            <Prose />
          </Panel>
        </div>
      );
    case 'options':
      return <OptionsPanel />;
    case 'card':
      return (
        <Panel
          title="Recap"
          level={2}
          aside={<span>3</span>}
          foot={button('Close')}
          data-testid="panel-card"
        >
          <Prose />
        </Panel>
      );
  }
}

export function PanelForm(p: PanelFormProps): ReactElement {
  return p.form === 'inset' || p.form === 'list' ? <ListForm {...p} /> : <TextForm form={p.form} />;
}

/** Every form of the panel, one under the other, for `?screen=blocks`. */
export function BlocksPanel(): ReactElement {
  return (
    <section aria-labelledby="blocks-panel" className="showcase-section" data-testid="blocks-panel">
      <h2 id="blocks-panel">Panel</h2>
      <div
        style={{
          display: 'grid',
          gap: 16,
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(16rem, 100%), 1fr))',
        }}
      >
        {PANEL_FORMS.map((form) => (
          <div
            key={form}
            style={{ height: form === 'list' || form === 'inset' ? 340 : 'auto', display: 'grid' }}
          >
            <PanelForm form={form} rows={12} own={7} />
          </div>
        ))}
      </div>
    </section>
  );
}
