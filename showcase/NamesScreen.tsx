/**
 * @file   showcase/NamesScreen.tsx
 * @brief  Every kit part that shows a player's name, with a 30-character one (`?screen=names`, K177).
 *
 * Responsibility: a header with that member's account chip, a docked screen whose own chat hands the
 *                 dock that author's newest message (the phone's closed bar), and a result whose
 *                 headline ends in the name (`&sentence=long`: after more words than two lines hold).
 *                 Never shipped.
 * Source:         new in the kit.
 */
import { useEffect, type ReactElement } from 'react';

import { AppHeader, DockedScreen, ResultFrame, useDockArrivals } from '../src/react/index.js';

// Exactly 30 characters, wide letters among them.
export const LONG_PLAYER = 'Maximiliane-Wilhelmine Oberman';
// As wide as a name gets (`&who=wide`).
export const WIDE_PLAYER = 'MWMWMWMWMWMWMWMWMWMWMWMWMWMWMW';

// Twelve messages while the chat is out of sight, so the closed bar carries its count too.
function OwnChat(p: { readonly name: string }): ReactElement {
  const arrivals = useDockArrivals();
  useEffect(() => {
    for (let i = 0; i < 12; i += 1) {
      arrivals?.arrived({ author: p.name, text: 'good game, well played everyone' });
    }
  }, [arrivals, p.name]);
  return <p>chat</p>;
}

export function NamesScreen(): ReactElement {
  const wide = new URLSearchParams(window.location.search).get('who') === 'wide';
  const who = wide ? WIDE_PLAYER : LONG_PLAYER;
  const long = new URLSearchParams(window.location.search).get('sentence') === 'long';
  const sentence = long
    ? 'The secret number was found first, after twelve close guesses and one very long wait, by'
    : 'Found first after five guesses by';
  return (
    <div data-sk-game="mini-games">
      <AppHeader
        websiteMode={false}
        brand={{ href: '#/', emblem: null, name: 'Seasonal Bingo Royale' }}
        links={[{ href: '#/', label: 'Play', active: true }]}
        account={{
          name: who,
          role: 'player',
          href: '#/account',
          onSignOut: () => undefined,
        }}
        signIn={{ href: '#/sign-in' }}
        closeKey="names"
      />
      <DockedScreen chat={<OwnChat name={who} />} bar="line" callId={null}>
        <ResultFrame
          game="mini-games"
          headline={`${sentence} ${who}`}
          placings={
            <ul className="sk-plain-list">
              <li>
                <span>{who}</span>
                <span>12</span>
              </li>
            </ul>
          }
          fitted
          signature="names"
        />
      </DockedScreen>
    </div>
  );
}
