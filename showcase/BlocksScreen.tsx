/**
 * @file   showcase/BlocksScreen.tsx
 * @brief  Every base block in every state, on one screen (`?screen=blocks`, K262).
 *
 * Responsibility: the kit's own proof of the blocks that no project uses yet (HANDBOOK "Building
 *                 blocks"): each block in each state it can be in, in the theme the page was opened
 *                 with (`?theme=light|dark`; the toggle switches), at any window size. One section
 *                 per block, from ./Blocks*. `blocks.spec.ts` reads it and measures every block
 *                 against its minimum space. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { ThemeToggle } from '../src/react/index.js';
import { BlocksActions } from './BlocksActions.js';
import { BlocksConfirm } from './BlocksConfirm.js';
import { BlocksHelp } from './BlocksHelp.js';
import { BlocksLoad } from './BlocksLoad.js';
import { BlocksMessages } from './BlocksMessages.js';

export function BlocksScreen(): ReactElement {
  // `?only=help`: the help alone, as high as the window (the pictures of the open panel).
  if (new URLSearchParams(window.location.search).get('only') === 'help')
    return <BlocksHelp whole />;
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
      </main>
    </div>
  );
}
