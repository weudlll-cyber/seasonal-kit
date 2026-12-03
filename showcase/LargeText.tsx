/**
 * @file   showcase/LargeText.tsx
 * @brief  Whole screens for large text: the game bar at the window's top, the start card, a round
 *         over the docked chat and a panel with buttons (v0.36.0).
 *
 * Responsibility: each fills the window, so ./large.spec.ts measures it at a viewport's own size
 *                 and root font:
 *                 - `?screen=bar`: Seasonal Cases' organiser bar at the very top, two facts, three
 *                   buttons and three panel buttons, content under it;
 *                 - `?screen=card`: the start card over the docked chat;
 *                 - `?screen=round`: sixteen buttons over the docked chat, for the open sheet and
 *                   for the last row above the chat bar;
 *                 - `?screen=panel`: a panel with buttons holding long words, and a long headline;
 *                 - `?screen=board-result`: a board game's result with a reveal and eight long
 *                   placings;
 *                 - `?screen=long-board` and `long-list`: a result with a long reveal and twenty
 *                   placings (v0.49.2).
 *                 Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement, ReactNode } from 'react';

import {
  DockedScreen,
  GameBar,
  ResultFrame,
  StartCard,
  usePanels,
  WebsiteChatFrame,
} from '../src/react/index.js';

function Docked(p: { readonly children: ReactNode }): ReactElement {
  return (
    <div className="showcase-screen" data-sk-game="cases">
      <div className="showcase-fill">
        <DockedScreen
          chat={<WebsiteChatFrame room="cases" path="/embed/chat/" />}
          bar="line"
          callId={null}
        >
          {p.children}
        </DockedScreen>
      </div>
    </div>
  );
}

function BarScreen(): ReactElement {
  const panels = usePanels<'players' | 'host' | 'chat'>();
  return (
    <div data-sk-game="cases">
      <GameBar
        lead={<span className="showcase-pill">Cases</span>}
        facts={[{ text: '24 cases left' }, { text: '3 prizes left' }]}
        time={{ text: '9:50', left: true }}
        toggles={[
          { id: 'sound', icon: 'sound', label: 'Sound', on: true, onToggle: () => undefined },
        ]}
        presses={[{ id: 'applaud', icon: 'applaud', label: 'Applaud', onPress: () => undefined }]}
        actions={[
          { id: 'chat', icon: 'chat', label: 'Chat' },
          { id: 'players', icon: 'players', label: 'Players' },
          { id: 'host', icon: 'host', label: 'Host' },
        ]}
        panels={panels}
      />
      <p data-testid="under-bar">The round under the bar.</p>
    </div>
  );
}

function Card(): ReactElement {
  return (
    <Docked>
      <StartCard
        game="cases"
        season="winter"
        title="Winter"
        icon={<span className="sk-season-icon" data-sk-season="winter" />}
        badge={<span className="showcase-pill">Halving round</span>}
        special={
          <>
            <h2>Snowfall</h2>
            <p>Every guess counts twice.</p>
          </>
        }
        facts={['Shared number between 1 and 100', 'Cooldown 3 s between guesses']}
        opensIn={4}
        signature="large"
      />
    </Docked>
  );
}

function Round(): ReactElement {
  return (
    <Docked>
      {/* The game's own landmark, inside the docked screen's group. */}
      <main className="showcase-round">
        <h1 className="sk-visually-hidden">The round</h1>
        {Array.from({ length: 16 }, (_, i) => (
          <button key={i} type="button" className="sk-btn">
            Case {i + 1}
          </button>
        ))}
      </main>
    </Docked>
  );
}

function PanelScreen(): ReactElement {
  return (
    <main className="showcase-panel" data-sk-game="cases">
      <div className="sk-panel">
        <div className="showcase-panel-row">
          <button type="button" className="sk-btn sk-btn--primary">
            Leaderboard
          </button>
          <button type="button" className="sk-btn">
            Administration
          </button>
        </div>
      </div>
      <ResultFrame
        game="cases"
        panel={{ level: 2 }}
        headline="Maximilian found the main prize first, after nine opened cases"
        placings={<p>Walter, Ana, Kai</p>}
        signature="headline"
      />
    </main>
  );
}

// A board game's result as a page of its own: a reveal and eight placings with long names, whose
// first part is one screen high where the text is not large (v0.47.0, BACKLOG 73).
function BoardResult(): ReactElement {
  const names = [
    'Maximilian Alexander',
    'Ana-Sofia Lindqvist',
    'Walter',
    'Kai',
    'Olga',
    'Ben',
    'Eve',
    'Tom',
  ];
  return (
    <main className="showcase-panel" data-sk-game="cases">
      <ResultFrame
        game="cases"
        layout="board"
        headline="Maximilian found the main prize first, after nine opened cases"
        reveal={
          <ul className="showcase-board">
            {names.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        }
        placings={
          <ol>
            {names.map((name) => (
              <li key={name}>{name} with a long note of words beside the name</li>
            ))}
          </ol>
        }
        signature="board"
      />
    </main>
  );
}

// A result with a short reveal: it fits where the text is not large, so it is no Tab stop
// (v0.48.1, SC-N17).
function ShortResult(): ReactElement {
  return (
    <main className="showcase-panel" data-sk-game="cases">
      <ResultFrame
        game="cases"
        headline="Maximilian found the main prize"
        reveal={<p>The number was 42.</p>}
        placings={
          <ol>
            <li>Maximilian</li>
          </ol>
        }
        signature="short"
      />
    </main>
  );
}

// A result whose reveal is long: its box scrolls where the screen is low (v0.48.1, SC-N17).
function TallReveal(): ReactElement {
  return (
    <main className="showcase-panel" data-sk-game="cases" data-sk-tall="">
      <ResultFrame
        game="cases"
        layout="board"
        headline="Maximilian found the main prize first"
        reveal={
          <div>
            {Array.from({ length: 30 }, (_, i) => (
              <p key={String(i)}>Case {i + 1} held a prize that was shown after the round.</p>
            ))}
          </div>
        }
        placings={
          <ol>
            <li>Maximilian</li>
          </ol>
        }
        signature="tall"
      />
    </main>
  );
}

// A short headline beside a proof: the headline is whole at every size, and the proof is beside
// it where the result is wide and under it where it is not (v0.49.1, SC-N18).
function Winners(): ReactElement {
  return (
    <main className="showcase-panel" data-sk-game="cases">
      <ResultFrame
        game="cases"
        headline="The winners"
        proof={<p data-testid="proof">Seed 7f3a9c, hash 5e1d, checked by every player.</p>}
        reveal={<p>The number was 42.</p>}
        placings={
          <ol>
            <li>Maximilian</li>
          </ol>
        }
        signature="winners"
      />
    </main>
  );
}

// A result whose reveal and placings are both long, as a page of its own: where the wide layout
// has no room for the reveal it is one column, and both boxes scroll (v0.49.2).
function longResult(layout: 'list' | 'board'): () => ReactElement {
  return function LongResult(): ReactElement {
    return (
      <main className="showcase-panel" data-sk-game="cases">
        <ResultFrame
          game="cases"
          layout={layout}
          headline="The winners"
          proof={<p>Seed 7f3a9c, hash 5e1d.</p>}
          reveal={
            <div>
              {Array.from({ length: 30 }, (_, i) => (
                <p key={String(i)}>Case {i + 1} held a prize that was shown after the round.</p>
              ))}
            </div>
          }
          placings={
            <ol>
              {Array.from({ length: 20 }, (_, i) => (
                <li key={String(i)}>Player {i + 1}</li>
              ))}
            </ol>
          }
          signature={`long-${layout}`}
        />
      </main>
    );
  };
}

export const LARGE_SCREENS: Readonly<Record<string, () => ReactElement>> = {
  'long-board': longResult('board'),
  'long-list': longResult('list'),
  winners: Winners,
  'tall-reveal': TallReveal,
  'short-result': ShortResult,
  bar: BarScreen,
  card: Card,
  round: Round,
  panel: PanelScreen,
  'board-result': BoardResult,
};
