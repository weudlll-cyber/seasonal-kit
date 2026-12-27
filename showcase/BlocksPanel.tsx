/**
 * @file   showcase/BlocksPanel.tsx
 * @brief  The panel block in every form, for the blocks screen (`?screen=blocks`, K274).
 *
 * Responsibility: each case in the place a game would put it, as `data-testid="case-panel-<name>"` (the pictures
 *                 and the specs find them by it): the three looks, a long text that scrolls (no foot shadow) with
 *                 its foot held, a long list that scrolls (foot shadow, the viewer's own row held at its edge, its
 *                 foot held), the four tones, a narrow column (the container query), a hidden title, and a load
 *                 state in the body. Never shipped.
 * Source:         new in the kit (K274).
 */
import type { ReactElement } from 'react';

import { ActionButton, LoadState, Panel } from '../src/react/index.js';

const done = (): Promise<void> => Promise.resolve();

const PLAYERS = Array.from({ length: 40 }, (_, i) => `Player ${String(i + 1)}`);
const OWN = 25;

function Foot(): ReactElement {
  return (
    <>
      <ActionButton action={done} tone="primary">
        Start
      </ActionButton>
      <ActionButton action={done}>Leave</ActionButton>
    </>
  );
}

function Prose(p: { readonly count: number }): ReactElement {
  return (
    <>
      {Array.from({ length: p.count }, (_, i) => (
        <p key={i}>
          The round opens when everyone is in. A player who leaves before it starts is dropped from
          the order, and the next one moves up.
        </p>
      ))}
    </>
  );
}

function Rows(): ReactElement {
  return (
    <ol className="sk-plain-list">
      {PLAYERS.map((name, i) => (
        <li key={name} data-sk-row="" {...(i === OWN ? { 'data-sk-own': '' } : {})}>
          <span>{name}</span>
          <span>{String(120 - i)}</span>
        </li>
      ))}
    </ol>
  );
}

export function BlocksPanel(): ReactElement {
  return (
    <section aria-labelledby="blocks-panel" className="showcase-section" data-testid="blocks-panel">
      <h2 id="blocks-panel">Panel</h2>
      <div className="showcase-row" data-testid="case-panel-looks">
        {(['card', 'inset', 'plain'] as const).map((look) => (
          <div className="showcase-column" key={look}>
            <Panel title={`Look: ${look}`} level={3} look={look} aside="3 of 8" foot={<Foot />}>
              <p>The room is open. Share its code with the others.</p>
            </Panel>
          </div>
        ))}
      </div>
      <div className="showcase-row" data-testid="case-panel-scrolling">
        <div className="showcase-slot showcase-column" data-testid="case-panel-text">
          <Panel title="Rules (a text that scrolls)" level={3} foot={<Foot />}>
            <Prose count={14} />
          </Panel>
        </div>
        <div className="showcase-slot showcase-column" data-testid="case-panel-list">
          <Panel
            title="Players (a list that scrolls)"
            level={3}
            leastRows={3}
            aside="40"
            foot={<Foot />}
          >
            <Rows />
          </Panel>
        </div>
      </div>
      <div className="showcase-row" data-testid="case-panel-tones">
        {(['spring', 'summer', 'autumn', 'winter'] as const).map((tone) => (
          <div className="showcase-column" key={tone}>
            <Panel title={`Tone: ${tone}`} level={3} tone={tone}>
              <p>The frame takes the season’s colour.</p>
            </Panel>
          </div>
        ))}
      </div>
      <div className="showcase-row" data-testid="case-panel-narrow">
        <div className="showcase-narrow">
          <Panel title="Players in a narrow column" level={3} aside="3 of 8" foot={<Foot />}>
            <p>The aside goes under the title and the buttons stand one over the other.</p>
          </Panel>
        </div>
        <div className="showcase-column">
          <Panel title="Hidden title" level={3} titleHidden look="inset">
            <p>The heading is read out and not shown.</p>
          </Panel>
        </div>
        <div className="showcase-column">
          <Panel title="Load state in a list body" level={3} leastRows={3}>
            <LoadState status="empty">Nobody has joined yet.</LoadState>
          </Panel>
        </div>
      </div>
    </section>
  );
}
