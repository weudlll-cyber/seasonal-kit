/**
 * @file   showcase/BlocksLoad.tsx
 * @brief  The load state in every state, for the blocks screen (`?screen=blocks`, K262).
 *
 * Responsibility: loading (the word and the skeleton row), empty, unavailable and failed with its retry,
 *                 each in the place where a list would stand. Never shipped.
 * Source:         new in the kit (K262).
 */
import type { ReactElement } from 'react';

import { LoadState } from '../src/react/index.js';

const noop = (): void => undefined;

export function BlocksLoad(): ReactElement {
  return (
    <section aria-labelledby="blocks-load" className="showcase-section" data-testid="blocks-load">
      <h2 id="blocks-load">Load state</h2>
      <div className="showcase-stack showcase-wide">
        <LoadState status="loading" />
        <LoadState status="loading" skeleton />
        <LoadState status="empty">No matches yet. Open one to start.</LoadState>
        <LoadState status="unavailable">Boards are switched off for this event.</LoadState>
        <LoadState status="failed" onRetry={noop}>
          The server did not answer.
        </LoadState>
        <LoadState status="failed" onRetry={noop}>
          The boards could not be loaded, and this longer sentence wraps so that the retry button
          stands under it.
        </LoadState>
      </div>
    </section>
  );
}
