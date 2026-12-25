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

export function BlocksScreen(): ReactElement {
  return (
    <div data-sk-game="mini-games">
      <header className="showcase-head">
        <h1>Base blocks</h1>
        <ThemeToggle />
      </header>
      <main>
        <BlocksActions />
      </main>
    </div>
  );
}
