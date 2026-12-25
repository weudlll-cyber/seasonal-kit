/**
 * @file   showcase/BlocksHelp.tsx
 * @brief  The help: the "?" button in the game bar and the open panel over a docked screen's play area (K262).
 *
 * Responsibility: a game bar with the one `help` prop and a docked screen (the chat strip and a call) whose
 *                 round keeps running beside the panel, as a game would draw them; the real "?" button is
 *                 pressed once on mount (./BlocksPressed), so the panel is open with the sample content
 *                 (./helpSample). `whole` is the same on a screen of its own, as high as the window
 *                 (`?screen=blocks&only=help`), for the pictures at the two window sizes. Never shipped.
 * Source:         new in the kit (K262).
 */
import type { ReactElement } from 'react';

import { DockedScreen, GameBar, usePanels, WebsiteChatFrame } from '../src/react/index.js';
import { Pressed } from './BlocksPressed.js';
import { SAMPLE_HELP } from './helpSample.js';

function Round(): ReactElement {
  const panels = usePanels<'chat'>();
  return (
    <>
      <GameBar
        lead={<span className="showcase-pill">Winter</span>}
        time={{ text: '9:50', left: true }}
        actions={[{ id: 'chat', icon: 'chat', label: 'Chat' }]}
        panels={panels}
        help={SAMPLE_HELP}
      />
      <div className="showcase-fill">
        <DockedScreen
          chat={<WebsiteChatFrame room="mini-games" path="/embed/chat/" />}
          bar="line"
          callId={7}
        >
          <section className="showcase-round-text" aria-label="Round 4">
            <h3>Round 4: guess a number</h3>
            <p>The round is running underneath the help.</p>
            <label className="sk-field">
              <span>Your guess</span>
              <input className="sk-input" defaultValue="42" />
            </label>
          </section>
        </DockedScreen>
      </div>
    </>
  );
}

export function BlocksHelp(p: { readonly whole?: boolean }): ReactElement {
  return (
    <section
      aria-labelledby="blocks-help"
      className={p.whole === true ? 'showcase-section' : 'showcase-section showcase-help-demo'}
      data-testid="blocks-help"
    >
      {p.whole === true ? null : <h2 id="blocks-help">Help</h2>}
      <div
        className={p.whole === true ? 'showcase-screen' : 'showcase-help'}
        data-sk-game="mini-games"
      >
        <Pressed steps={['Help']} className="showcase-fill-box">
          <Round />
        </Pressed>
      </div>
    </section>
  );
}
