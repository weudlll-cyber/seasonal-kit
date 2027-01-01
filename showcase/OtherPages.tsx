/**
 * @file   showcase/OtherPages.tsx
 * @brief  The pages that are not the game screen, as normal pages that scroll as a whole (step B prototype, K371).
 *
 * Responsibility: `?screen=page-result`, `page-lobby`, `page-start`, `page-pause` and `page-board` (a table wider than the page): a result (a headline, the winners, the
 *                 reveal, the full standings with the viewer's row), a lobby (the settings, then the players; the owner's
 *                 order of 2027-01-01), a start page (the kit's `StartCard`, the
 *                 players waiting) and a pause page, each one `DockedScreen otherPage markPage` with the chat's strip
 *                 under it. Each is built of the kit's blocks (`Panel`, `Ranking`, `Podium`) in a column; none is fitted, none
 *                 holds a row, and the window scrolls. The last line of each carries `data-testid="last-line"`. Never shipped.
 * Depends on:     react, ../src/react/index
 * Used by:        ./main.tsx, ./otherPage.spec.ts
 * Source:         new in the kit (K371): the screens the result, lobby, start and pause of a game stand for.
 */
import type { ReactElement } from 'react';

import {
  DockedScreen,
  Panel,
  Podium,
  Ranking,
  StartCard,
  WebsiteChatFrame,
  type PodiumPlaced,
  type RankRowBase,
} from '../src/react/index.js';
import { applyTheme, resolveTheme } from '../src/theme.js';

interface Player extends RankRowBase {
  readonly name: string;
  readonly points: number;
}

// `n` players, best first, the viewer's row the seventh (when there are that many).
const players = (n: number): Player[] =>
  Array.from({ length: n }, (_, i) => ({
    key: `p${String(i)}`,
    place: i + 1,
    name: i === 6 ? 'You' : `Player ${String(i + 1)}`,
    points: 300 - i * 7,
  }));

const PLACED: readonly PodiumPlaced[] = [
  { key: 'a', place: 1, name: 'Ada', figure: <span aria-hidden="true">★</span> },
  { key: 'b', place: 2, name: 'Bo', figure: <span aria-hidden="true">★</span> },
  { key: 'c', place: 3, name: 'Cy', figure: <span aria-hidden="true">★</span> },
];

function Page(p: {
  // The page's `h1`; a page whose first part has its own (the start card) gives none.
  readonly title?: string;
  readonly children: ReactElement | ReactElement[];
}): ReactElement {
  // No header applies the theme here: the page is a whole screen of its own.
  applyTheme(resolveTheme());
  return (
    <DockedScreen
      otherPage
      markPage
      chat={<WebsiteChatFrame room="demo" path="/embed/chat/" />}
      bar="line"
      callId={null}
    >
      <main className="showcase-panel" data-sk-game="demo" style={{ display: 'grid', gap: 16 }}>
        {p.title === undefined ? null : <h1 style={{ margin: 0 }}>{p.title}</h1>}
        {p.children}
      </main>
    </DockedScreen>
  );
}

const Last = (p: { readonly text: string }): ReactElement => (
  <p data-testid="last-line" style={{ margin: 0 }}>
    {p.text}
  </p>
);

const PROSE = Array.from({ length: 6 }, (_, i) => (
  <p key={i} style={{ margin: '0 0 0.5rem' }}>
    The number was 42, found after {i + 3} guesses.
  </p>
));

function PageResult(): ReactElement {
  const rows = players(24);
  return (
    <Page title="Walter found it first">
      <Panel title="Winners" level={2}>
        <Podium label="Winners" placed={PLACED} own="c" />
      </Panel>
      <Panel title="The reveal" level={2}>
        {PROSE}
      </Panel>
      <Panel title="Final standings" level={2} aside={<span>{rows.length} players</span>}>
        <Ranking
          rows={rows}
          label="Standings"
          own="p6"
          renderRow={(r) => r.name}
          renderFigure={(r) => String(r.points)}
        />
      </Panel>
      <Last text="The last line of the result." />
    </Page>
  );
}

function PageLobby(): ReactElement {
  const rows = players(30);
  return (
    <Page title="Lobby">
      <Panel title="Settings" level={2} look="inset">
        {PROSE}
      </Panel>
      <Panel title="Players" level={2} aside={<span>{rows.length}</span>}>
        <Ranking
          rows={rows}
          label="Players"
          own="p6"
          placeColumn={false}
          renderRow={(r) => r.name}
        />
      </Panel>
      <Last text="The last line of the lobby." />
    </Page>
  );
}

// A leaderboard of six columns: at a phone's width and a large root font its columns are wider than the page.
const BOARD_COLUMNS = [
  { id: 'name', head: 'Player' },
  { id: 'rounds', head: 'Rounds', align: 'end' as const },
  { id: 'wins', head: 'Wins', align: 'end' as const },
  { id: 'streak', head: 'Streak', align: 'end' as const },
  { id: 'points', head: 'Points', align: 'end' as const },
];

function PageBoard(): ReactElement {
  const rows = players(12);
  return (
    <Page title="Board">
      <Panel title="All time" level={2}>
        <Ranking
          form="table"
          rows={rows}
          label="Leaderboard"
          own="p6"
          scroll={false}
          columns={BOARD_COLUMNS}
          renderCells={(r, i) => [
            r.name,
            String(40 - i),
            String(30 - i),
            String(9 - (i % 5)),
            String(r.points),
          ]}
        />
      </Panel>
      <Last text="The last line of the leaderboard." />
    </Page>
  );
}

// The start page: the kit's `StartCard` (the round's season, its facts and the time left), then the players waiting.
function PageStart(): ReactElement {
  return (
    <Page>
      <StartCard
        season="winter"
        title="Winter round"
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
      />
      <Panel title="Waiting" level={2}>
        <Ranking rows={players(14)} label="Waiting" placeColumn={false} renderRow={(r) => r.name} />
      </Panel>
      <Last text="The last line of the start page." />
    </Page>
  );
}

function PagePause(): ReactElement {
  return (
    <Page title="Paused">
      <Panel label="Paused" look="card">
        <p style={{ margin: 0 }}>The host paused the round.</p>
        {PROSE}
      </Panel>
      <Panel title="While you wait" level={2}>
        {PROSE}
        {PROSE}
      </Panel>
      <Last text="The last line of the pause page." />
    </Page>
  );
}

export const OTHER_PAGES: Readonly<Record<string, () => ReactElement>> = {
  'page-result': PageResult,
  'page-lobby': PageLobby,
  'page-start': PageStart,
  'page-pause': PagePause,
  'page-board': PageBoard,
};
