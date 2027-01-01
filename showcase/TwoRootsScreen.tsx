/**
 * @file   showcase/TwoRootsScreen.tsx
 * @brief  Two fitted roots on one page, as a game builds its start screen (v0.68.0, K293, KF-19, KF-22): `?screen=two-roots`.
 *
 * Responsibility: a docked screen with no chat whose page is a grid of three parts: a fitted card (`FitCard`: it fits itself,
 *                 in a column of the game's own) over a lobby list, and beside them a registration board, a second fitted
 *                 root of the game's own (`useFitScale` on the section, `self`, with a list in a ScrollBox of its own that is
 *                 a Tab stop, named, with its least rows). The card and the board stand in one grid whose rows both
 *                 size (./twoRoots.css). `?board=0` leaves the board out (one root, no grid), `?joins=N` is how many
 *                 cases are taken (the card's facts line and the board's cases follow it, the signature changes with it;
 *                 the page's own buttons `#more` and `#fewer` change it). ./twoRoots.spec.ts reads the marks the fit
 *                 leaves, ./startCard.spec.ts the card's fit while players join. Never shipped.
 * Source:         new in the kit (v0.68.0); the shape is Seasonal Cases' start page (apps/web/src/screens/StartPage.tsx,
 *                 board/RegistrationBoard.tsx), read from the repository.
 */
import { useState, type ReactElement } from 'react';

import {
  DockedScreen,
  ScrollBox,
  useFitScale,
  useLeastRows,
  useScrollTabStop,
} from '../src/react/index.js';
import { FitCard } from './FitCard.js';
import './twoRoots.css';

const CASES = 30;

// The emblem in the card's round frame: an image of 420 x 374, as the game's logo is.
function Emblem(): ReactElement {
  return (
    <svg viewBox="0 0 420 374" role="img" aria-label="Emblem" className="brand-logo">
      <rect width="420" height="374" rx="40" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

function Card({ taken }: { readonly taken: number }): ReactElement {
  const params = new URLSearchParams(window.location.search);
  const extra = Number(params.get('extra') ?? '0');
  return (
    <FitCard
      season="autumn"
      title="The next show"
      icon={params.get('icon') === '0' ? undefined : <Emblem />}
      badge={<span className="start-badge">Registration open</span>}
      special={<p className="start-links" style={{ height: extra }} />}
      facts={[`${String(CASES)} cases · 3 prizes · ${String(taken)} picked`]}
      signature={`show:registration:${String(taken)} picked`}
    />
  );
}

// One case of the board, as Seasonal Cases draws it: a button with its number, who holds it and a hint.
function BoardCase({
  number,
  taken,
}: {
  readonly number: number;
  readonly taken: boolean;
}): ReactElement {
  return (
    <li className="board-case">
      <button type="button" className="board-case-body">
        <span className="board-number show-font">{number}</span>
        {taken ? (
          <>
            <span className="board-holder">
              <span className="board-holder-line">
                <span className="player-name">
                  <span className="player-name-head">{`Player ${String(number)} Ober`}</span>
                  <span className="player-name-tail">hausen-Zimmermann-Wunde</span>
                </span>
              </span>
              <span className="board-rank">rank 1</span>
            </span>
            <span className="board-hint hint-equal">Equal rank: the earlier pick holds</span>
          </>
        ) : (
          <span className="board-free">Free</span>
        )}
      </button>
    </li>
  );
}

function Board({ taken }: { readonly taken: number }): ReactElement {
  const cases = useScrollTabStop(undefined, 'Cases');
  const fit = useFitScale<HTMLElement>(`show:${String(CASES)}`, true);
  const floor = useLeastRows(3);
  return (
    <section
      className="board-screen"
      ref={(el) => {
        fit.current = el;
        return floor(el);
      }}
      aria-label="Registration board"
    >
      <header className="board-head" data-sk-fit-fixed>
        <h2>Pick a case</h2>
        <p className="board-pick">Pick one of the free cases</p>
      </header>
      <ScrollBox className="board-scroll" boxRef={cases}>
        <ol className="board-grid">
          {Array.from({ length: CASES }, (_, i) => (
            <BoardCase key={i} number={i + 1} taken={i < taken} />
          ))}
        </ol>
      </ScrollBox>
      <aside className="artifact-table" aria-label="Artifact table" data-sk-fit-fixed>
        <ul>
          {['a prize', 'a prize', 'a prize', 'no prize', 'no prize', 'no prize'].map(
            (meaning, i) => (
              <li key={i}>
                <span className="artifact-emblem" aria-hidden="true" />
                <span className="artifact-meaning">{meaning}</span>
              </li>
            ),
          )}
        </ul>
      </aside>
    </section>
  );
}

function Lobby(): ReactElement {
  const box = useScrollTabStop(undefined, 'Shows');
  return (
    <section className="lobby sk-panel">
      <h2>Shows</h2>
      <ScrollBox className="lobby-scroll" boxRef={box} leastRows={3}>
        <ul className="lobby-list sk-dense-list">
          <li>
            <strong>Winter show</strong>
            <span>Registration open</span>
            <span>{`${String(CASES)} cases · 3 prizes`}</span>
          </li>
        </ul>
      </ScrollBox>
    </section>
  );
}

export function TwoRootsScreen(): ReactElement {
  const params = new URLSearchParams(window.location.search);
  const board = params.get('board') !== '0';
  const [taken, setTaken] = useState(Number(params.get('joins') ?? '7'));
  const top = useScrollTabStop(undefined, 'The show');
  return (
    <div
      className="tworoots"
      data-sk-game="demo"
      style={{ ['--sk-dock-strip-height' as string]: `${params.get('strip') ?? '100'}px` }}
    >
      <header className="tworoots-header">The header</header>
      <div className="tworoots-fill">
        <DockedScreen
          chat={<div style={{ minHeight: Number(params.get('chat') ?? '100') }}>The chat</div>}
          bar="line"
          callId={null}
        >
          <main className="page start-page">
            <ScrollBox className="start-top" boxRef={top}>
              <Card taken={taken} />
            </ScrollBox>
            {board ? <Board taken={taken} /> : null}
            <Lobby />
            <p style={{ position: 'absolute', right: 0, bottom: 0 }}>
              <button
                type="button"
                id="more"
                onClick={() => {
                  setTaken((n) => n + 1);
                }}
              >
                more
              </button>
              <button
                type="button"
                id="fewer"
                onClick={() => {
                  setTaken((n) => Math.max(0, n - 1));
                }}
              >
                fewer
              </button>
            </p>
          </main>
        </DockedScreen>
      </div>
    </div>
  );
}
