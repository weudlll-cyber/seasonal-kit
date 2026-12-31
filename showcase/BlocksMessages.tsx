/**
 * @file   showcase/BlocksMessages.tsx
 * @brief  The messages and the banner in every tone, for the blocks screen (`?screen=blocks`, K263).
 *
 * Responsibility: a field with its message, the action message's three tones, and the banner in each tone,
 *                 alone, with its button, with its close button, with both, and with a long sentence that
 *                 wraps. Never shipped.
 * Source:         new in the kit (K263).
 */
import type { ReactElement } from 'react';

import { ActionMessage, Banner, FieldMessage } from '../src/react/index.js';

const noop = (): void => undefined;

export function BlocksMessages(): ReactElement {
  return (
    <section
      aria-labelledby="blocks-messages"
      className="showcase-section"
      data-testid="blocks-messages"
    >
      <h2 id="blocks-messages">Messages</h2>
      <label className="sk-field">
        <span>Name</span>
        <input className="sk-input" aria-describedby="showcase-name-problem" defaultValue="Al" />
        <FieldMessage id="showcase-name-problem">Use at least 3 letters.</FieldMessage>
      </label>
      <div className="showcase-stack">
        <ActionMessage tone="error">The server did not answer.</ActionMessage>
        <ActionMessage tone="done">Saved.</ActionMessage>
        <ActionMessage tone="info">Saving takes a moment.</ActionMessage>
      </div>
      <div className="showcase-stack showcase-wide">
        <Banner tone="info">Your sign-in has ended. Please sign in again.</Banner>
        <Banner tone="info" action={{ label: 'Reload', run: noop }} onClose={noop}>
          A new version of this site is available.
        </Banner>
        <Banner tone="warning" action={{ label: 'Set up', run: noop }}>
          Two-factor sign-in is off for your account.
        </Banner>
        <Banner tone="warning" announce={false} className="showcase-banner-own">
          Static: a notice that stands on the page from the start has no live role (K339).
        </Banner>
        <Banner tone="error" onClose={noop}>
          This part of the page could not be loaded, and the long sentence here wraps under the
          buttons where the row has no room for it.
        </Banner>
      </div>
    </section>
  );
}
