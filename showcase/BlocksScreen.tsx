/**
 * @file   showcase/BlocksScreen.tsx
 * @brief  Every base block in every state, on one screen (`?screen=blocks`, K263).
 *
 * Responsibility: the kit's own proof of the blocks that no project uses yet (HANDBOOK "Building
 *                 blocks"): each block in each state it can be in, in the theme the page was opened
 *                 with (`?theme=light|dark`; the toggle switches), at any window size. One section
 *                 per block, from ./Blocks* (the game parts of step 3 too: ./BlocksPanel, K322, ./BlocksRanking, K323, ./BlocksPodium, K324). `blocks.spec.ts` reads it and measures every block
 *                 against its minimum space. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { ThemeToggle } from '../src/react/index.js';
import { applyTheme, resolveTheme } from '../src/theme.js';
import { BlocksActions } from './BlocksActions.js';
import { BlocksConfirm } from './BlocksConfirm.js';
import { BlocksHelp } from './BlocksHelp.js';
import { BlocksLoad } from './BlocksLoad.js';
import { BlocksMessages } from './BlocksMessages.js';
import { BlocksPanel } from './BlocksPanel.js';
import { BlocksPodium } from './BlocksPodium.js';
import { BlocksRanking } from './BlocksRanking.js';

export function BlocksScreen(): ReactElement {
  // `?only=help`: the help alone, as high as the window (the pictures of the open panel).
  const only = new URLSearchParams(window.location.search).get('only');
  // No header applies the theme on these views, so the page's own is applied here (`?theme=`, else the stored one).
  if (only !== null) applyTheme(resolveTheme());
  if (only === 'help') return <BlocksHelp whole />;
  // `?only=confirm`: the confirmations alone, each one already asking (the pictures of the question and its buttons).
  if (only === 'confirm')
    return (
      <main data-sk-game="mini-games">
        <BlocksConfirm />
      </main>
    );
  return (
    <div data-sk-game="mini-games">
      <header className="showcase-head">
        <h1>Base blocks</h1>
        <ThemeToggle />
      </header>
      <main>
        <BlocksActions />
        <BlocksConfirm />
        <BlocksMessages />
        <BlocksLoad />
        <BlocksHelp />
        <BlocksPanel />
        <BlocksRanking />
        <BlocksPodium />
      </main>
    </div>
  );
}
