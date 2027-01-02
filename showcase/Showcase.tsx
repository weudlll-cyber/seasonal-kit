/**
 * @file   showcase/Showcase.tsx
 * @brief  The kit's showcase: every component of `@seasonal/kit/react`, in the theme the page
 *         was opened with.
 *
 * Responsibility: one page for people and for the Playwright run (./showcase.spec.ts), built
 *                 from the kit's source, never shipped (`"files"` leaves showcase/ out). Its
 *                 sections:
 *                 - the shell: back link, theme toggle;
 *                 - the app header: signed out, website mode, dev tools (./Headers);
 *                 - the game bar: with the phase strip;
 *                 - the docked screen: the start card, the
 *                   website's chat frame (a stub page here) and the call slot with a call id.
 *                 Everything shows what a game would pass, with sample words.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import {
  BackLink,
  DockedScreen,
  GameBar,
  PhaseStrip,
  ThemeToggle,
  usePanels,
  WebsiteChatFrame,
  type BarAction,
  type Panels,
} from '../src/react/index.js';
import { FitCard } from './FitCard.js';
import { Headers } from './Headers.js';
import { StepLists } from './StepLists.js';

// Four parts, one with a longer name: the strip's worst case at 320 px (it wraps, DECISIONS K29).
const PARTS = [
  { id: 'join', name: 'Join', from: 0, to: 30_000 },
  { id: 'play', name: 'Play', from: 30_000, to: 60_000 },
  { id: 'second', name: 'Second chance', from: 60_000, to: 70_000 },
  { id: 'reveal', name: 'Reveal', from: 70_000, to: 85_000 },
];

// The three panel buttons both of the first bars show.
const ACTIONS: readonly BarAction<'chat' | 'players' | 'host' | 'prefs'>[] = [
  { id: 'chat', icon: 'chat', label: 'Chat', badge: 3 },
  { id: 'players', icon: 'players', label: 'Players' },
  { id: 'host', icon: 'host', label: 'Host' },
];

// Seasonal Cases' organiser bar (v0.22.0): a fact of several words, a sound switch, the applause
// and four panel buttons, six 44 px buttons in all, as wide as the window (so a phone's width, not
// the page's gutter, decides). At 360 px and the largest text the fact wraps and keeps its widest
// word, and the six buttons keep one row.
function OrganiserBar(p: {
  readonly panels: Panels<'chat' | 'players' | 'host' | 'prefs'>;
}): ReactElement {
  return (
    <div
      data-testid="organiser-bar"
      style={{ minWidth: 0, width: '100vw', marginLeft: 'calc(-1 * var(--sk-gutter))' }}
    >
      <GameBar
        lead={<span className="showcase-pill">Cases</span>}
        facts={[{ text: 'Organiser view of round 4' }]}
        time={{ text: '9:50', left: true }}
        toggles={[
          { id: 'sound', icon: 'sound', label: 'Sound', on: true, onToggle: () => undefined },
        ]}
        presses={[{ id: 'applaud', icon: 'applaud', label: 'Applaud', onPress: () => undefined }]}
        actions={[...ACTIONS, { id: 'prefs', icon: 'prefs', label: 'Settings' }]}
        panels={p.panels}
      />
    </div>
  );
}

function Bar(): ReactElement {
  const panels = usePanels<'chat' | 'players' | 'host' | 'prefs'>();
  return (
    <section aria-labelledby="bar-title" className="showcase-section">
      <h2 id="bar-title">Game bar and phase strip</h2>
      <GameBar
        lead={<span className="showcase-pill">Winter</span>}
        facts={[{ text: 'Shared', desktopOnly: true }]}
        time={{ text: '9:50', left: true }}
        actions={ACTIONS}
        panels={panels}
      />
      {/* A crowded bar, as Seasonal Cases has it: a lead, two long facts and the time beside
          three buttons, more than a 320–375 px phone holds side by side (Cases 32). */}
      <div data-testid="busy-bar" style={{ minWidth: 0 }}>
        <GameBar
          lead={<span className="showcase-pill">Seasonal Cases</span>}
          facts={[{ text: '12 cases left' }, { text: '5 prizes left' }]}
          time={{ text: '9:50', left: true }}
          actions={ACTIONS}
          panels={panels}
        />
      </div>
      <OrganiserBar panels={panels} />
      {/* Mini Games' bar (v0.12.0): the back link first, the Pre-picks button with `prefs`. */}
      <div data-testid="back-bar" style={{ minWidth: 0 }}>
        <GameBar
          back={{ websiteMode: true }}
          lead={<span className="showcase-pill">Winter</span>}
          time={{ text: '9:50', left: true }}
          actions={[
            { id: 'chat', icon: 'chat', label: 'Chat' },
            { id: 'players', icon: 'players', label: 'Players' },
            { id: 'host', icon: 'host', label: 'Host' },
            { id: 'prefs', icon: 'prefs', label: 'Pre-picks' },
          ]}
          panels={panels}
        />
      </div>
      {/* A game's own band, not the kit's bar: a plain flex row whose link takes `inBar` (v0.48.0). */}
      <div
        data-testid="plain-bar"
        style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', minWidth: 0 }}
      >
        <BackLink websiteMode inBar />
        <span className="showcase-pill">Winter</span>
      </div>
      <PhaseStrip
        parts={PARTS}
        at={45_000}
        label="The round's phases"
        line="You see the round 10 s late · Choices close in 0:15"
      />
    </section>
  );
}

function Docked(): ReactElement {
  return (
    <section aria-labelledby="docked-title" className="showcase-section showcase-docked">
      <h2 id="docked-title">Docked screen</h2>
      <div className="showcase-box">
        <DockedScreen
          // The stub's folder with its slash, so Vite's preview serves its index.html.
          chat={<WebsiteChatFrame room="demo" path="/embed/chat/" />}
          bar="line"
          callId={7}
        >
          <FitCard
            signature="showcase"
            season="winter"
            title="Winter"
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
        </DockedScreen>
      </div>
    </section>
  );
}

export function Showcase(): ReactElement {
  return (
    <div data-sk-game="demo">
      <header className="showcase-head">
        <BackLink websiteMode />
        <h1>Seasonal Kit showcase</h1>
        <ThemeToggle />
      </header>
      <main>
        <Headers />
        <StepLists />
        <Bar />
        <Docked />
      </main>
    </div>
  );
}
