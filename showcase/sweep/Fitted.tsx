/**
 * @file   showcase/sweep/Fitted.tsx
 * @brief  The fitted test screen of the fit's guarantee (../fitGuarantee.spec.ts, K168): a screen
 *         designed for 1280x720, its text at the kit's tokens.
 *
 * Responsibility: `?screen=fitted` is the app header and a game bar over a docked screen (the chat strip under it),
 *                 and in the docked screen a box that clips (`overflow: hidden`, as a game's box
 *                 does) holding one fitted root: a title, a lead and six cards, each a heading, two
 *                 sentences and a 44 px button. Every size is a fit token (`--sk-fit-font-size-*`,
 *                 the fit's scale times the kit's spacing), so the screen shrinks, grows and, as the
 *                 last resort, scrolls as a game's does. `&fill` makes the root fill its box (a grid whose
 *                 cards row takes the height that is left, as a game's does under the docked strip, K127):
 *                 a layout that stretches to its box must fit when its content does (v0.60.2). Never shipped.
 * Source:         new in the kit (K168).
 */
import type { ReactElement } from 'react';

import { AppHeader, DockedScreen, GameBar, usePanels, useFitScale } from '../../src/react/index.js';

const CARDS = ['Warm up', 'Round one', 'Final'];

export function FittedScreen(): ReactElement {
  const fill = new URLSearchParams(window.location.search).has('fill');
  const panels = usePanels<'chat' | 'players'>();
  const fitted = useFitScale<HTMLElement>('mini-games', 'fitted', false, { afterFonts: true });
  return (
    <div className="sweep-docked">
      <AppHeader
        websiteMode
        brand={{ href: '#/', emblem: <span />, name: 'Seasonal Cases' }}
        links={[{ href: '#/', label: 'Start', active: true }]}
        account={null}
        signIn={{ href: '#/sign-in' }}
        closeKey="fitted"
      />
      <GameBar
        lead={<span>Winter</span>}
        time={{ text: '9:50', left: true }}
        actions={[
          { id: 'chat', icon: 'chat', label: 'Chat' },
          { id: 'players', icon: 'players', label: 'Players' },
        ]}
        panels={panels}
      />
      <DockedScreen
        chat={
          <ol>
            <li>Ana: good game</li>
          </ol>
        }
        bar="field"
        field={<input className="sweep-field" aria-label="Write a message" />}
        callId={null}
      >
        <div className="sweep-box">
          <main
            className={fill ? 'sweep-fitted sweep-fitted-fill' : 'sweep-fitted'}
            ref={fitted}
            data-testid="fitted"
          >
            <h1>Winter cup</h1>
            <p className="sweep-fit-lead">Six rounds, one winner, and a prize for every player.</p>
            <ul className="sweep-fit-cards">
              {CARDS.map((name) => (
                <li key={name}>
                  <h2>{name}</h2>
                  <p>Answer fast and keep your streak. The faster, the more points.</p>
                  <button type="button" className="sk-bar-button sweep-button">
                    Join
                  </button>
                </li>
              ))}
            </ul>
          </main>
        </div>
      </DockedScreen>
    </div>
  );
}
