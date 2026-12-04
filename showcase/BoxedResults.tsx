/**
 * @file   showcase/BoxedResults.tsx
 * @brief  A result in a box that is not the window: under a bar and above a chat, with padding, and
 *         wrapped in the game's own `<main>` (v0.52.1, K138).
 *
 * Responsibility: `?screen=boxed-board` and `boxed-list`: a bar above, a box that scrolls (padded,
 *                 as a game's page is), a chat strip below; the result sits in the box under the
 *                 game's `<main>`. `?screen=wrapped-board` and `wrapped-list`: the result wrapped
 *                 in the game's `<main>` inside the docked screen (Seasonal Cases' page), where it
 *                 is no direct child of the docked main. ./resultBox.spec.ts checks the first part
 *                 against the box it scrolls in, at the sweep's sizes, 16 px and 32 px. Never
 *                 shipped.
 * Source:         new in the kit; the layouts of Seasonal Mini Games' result under its bar and
 *                 Seasonal Cases' result page (findings of 2026-12-04).
 */
import type { ReactElement, ReactNode } from 'react';

import {
  DockedScreen,
  ResultFrame,
  useScrollTabStop,
  WebsiteChatFrame,
} from '../src/react/index.js';

function Result(p: { readonly layout: 'list' | 'board' }): ReactElement {
  return (
    <ResultFrame
      game="cases"
      layout={p.layout}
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
        <>
          <p className="showcase-rows-head">Place and player</p>
          <ol className="showcase-rows">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={String(i)}>Player {i + 1}</li>
            ))}
          </ol>
        </>
      }
      signature={`boxed-${p.layout}`}
    />
  );
}

// The game's own box that scrolls: a Tab stop while it does, as a game makes it.
function Box(p: { readonly children: ReactNode }): ReactElement {
  const stop = useScrollTabStop();
  return (
    <div className="showcase-boxed-box" data-testid="result-box" ref={stop}>
      {p.children}
    </div>
  );
}

function boxed(layout: 'list' | 'board'): () => ReactElement {
  return function Boxed(): ReactElement {
    return (
      <div className="showcase-boxed" data-sk-game="cases">
        <header className="showcase-boxed-bar">The game's bar</header>
        <Box>
          <main>
            <Result layout={layout} />
          </main>
        </Box>
        <aside className="showcase-boxed-chat" aria-label="Chat">
          The chat
        </aside>
      </div>
    );
  };
}

function wrapped(layout: 'list' | 'board'): () => ReactElement {
  return function Wrapped(): ReactElement {
    return (
      <div className="showcase-screen" data-sk-game="cases">
        <header className="showcase-boxed-bar">The game's bar</header>
        <div className="showcase-fill">
          <DockedScreen
            chat={<WebsiteChatFrame room="cases" path="/embed/chat/" />}
            bar="line"
            callId={null}
          >
            <main className="showcase-wrapper">
              <Result layout={layout} />
            </main>
          </DockedScreen>
        </div>
      </div>
    );
  };
}

export const BOXED_SCREENS: Readonly<Record<string, () => ReactElement>> = {
  'boxed-board': boxed('board'),
  'boxed-list': boxed('list'),
  'wrapped-board': wrapped('board'),
  'wrapped-list': wrapped('list'),
};
