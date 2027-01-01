/**
 * @file   showcase/BlocksActions.tsx
 * @brief  The action button in every state, for the blocks screen (`?screen=blocks`, K263).
 *
 * Responsibility: an idle button, a busy one (its action never settles), one that failed with the
 *                 server's sentence and one that could not reach the server, each of the three kinds
 *                 of tone. The busy and failed states are reached by pressing the real button once
 *                 on mount (./BlocksPressed), so the picture shows what a person would see. Never shipped.
 * Source:         new in the kit.
 */
import { useState, type ReactElement } from 'react';

import { ActionButton } from '../src/react/index.js';
import { ApiError } from '../src/apiClient.js';
import { Pressed } from './BlocksPressed.js';

const never = (): Promise<unknown> => new Promise(() => undefined);

// The submit form (K338): a field and the kit's button as the form's submit; Enter in the field presses it.
function SubmitForm(): ReactElement {
  const [sent, setSent] = useState(0);
  return (
    <form className="showcase-row" data-testid="blocks-submit-form">
      <label className="sk-field">
        <span>Name</span>
        <input className="sk-input" name="name" required autoComplete="off" />
      </label>
      <ActionButton
        submit
        tone="primary"
        action={() => {
          setSent((n) => n + 1);
          return Promise.resolve();
        }}
      >
        Send
      </ActionButton>
      <output data-testid="blocks-submit-count">{sent}</output>
    </form>
  );
}

export function BlocksActions(): ReactElement {
  return (
    <section
      aria-labelledby="blocks-action"
      className="showcase-section"
      data-testid="blocks-action"
    >
      <h2 id="blocks-action">Action button</h2>
      <div className="showcase-row">
        <ActionButton action={() => Promise.resolve()}>Save</ActionButton>
        <ActionButton action={() => Promise.resolve()} tone="primary">
          Save (primary)
        </ActionButton>
        <ActionButton action={() => Promise.resolve()} tone="danger">
          Remove (danger)
        </ActionButton>
        <ActionButton action={() => Promise.resolve()} disabled>
          Disabled
        </ActionButton>
      </div>
      <div className="showcase-row">
        <Pressed>
          <ActionButton action={never} tone="primary">
            Busy, label kept
          </ActionButton>
        </Pressed>
        <Pressed>
          <ActionButton action={never} busyLabel="Saving…">
            Busy with its own label
          </ActionButton>
        </Pressed>
        <Pressed>
          <ActionButton
            action={() =>
              Promise.reject(new ApiError(409, 'TAKEN', null, { error: 'that name is taken' }))
            }
          >
            Failed with the server's sentence
          </ActionButton>
        </Pressed>
        <Pressed>
          <ActionButton action={() => Promise.reject(new ApiError(0, 'NO_ANSWER'))} tone="danger">
            Failed, no answer
          </ActionButton>
        </Pressed>
      </div>
      <SubmitForm />
    </section>
  );
}
