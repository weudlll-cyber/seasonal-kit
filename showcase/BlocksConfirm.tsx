/**
 * @file   showcase/BlocksConfirm.tsx
 * @brief  The confirmation in every state, for the blocks screen (`?screen=blocks`, K263).
 *
 * Responsibility: the button before the question, the question open (plain and danger), a typed one
 *                 locked, one that is busy, one a refusal left open, and `useConfirm` under a role
 *                 select, and the actions of a table row (a plain edit, a danger delete; K340). Every open state is reached by pressing the real buttons (./BlocksPressed).
 *                 Never shipped.
 * Source:         new in the kit (K263).
 */
import { useState, type ReactElement } from 'react';

import { ApiError } from '../src/apiClient.js';
import { ActionButton, ConfirmButton, useConfirm } from '../src/react/index.js';
import { Pressed } from './BlocksPressed.js';

const never = (): Promise<unknown> => new Promise(() => undefined);
const refused = (): Promise<unknown> =>
  Promise.reject(new ApiError(409, 'LIVE', null, { error: 'the poll is live: close it first' }));
const OPEN = ['Delete poll'] as const;

function RoleSelect(): ReactElement {
  const [role, setRole] = useState('player');
  const { element, ask } = useConfirm();
  return (
    <div className="showcase-stack">
      <label className="sk-field">
        <span>Role</span>
        <select
          className="sk-select"
          value={role}
          onChange={(e) => {
            const next = e.target.value;
            ask({
              question: `Make this account a ${next}? They can then open matches.`,
              confirmLabel: 'Change role',
              action: () =>
                Promise.resolve().then(() => {
                  setRole(next);
                }),
            });
          }}
        >
          <option value="player">player</option>
          <option value="host">host</option>
        </select>
      </label>
      {element}
    </div>
  );
}

const QUESTION = 'Delete this poll and its votes for good?';

// The button before it is pressed, plain and danger.
function Closed(): ReactElement {
  return (
    <div className="showcase-row">
      <ConfirmButton label="Delete poll" question={QUESTION} confirmLabel="Delete" action={never} />
      <ConfirmButton
        label="Delete poll"
        question={QUESTION}
        confirmLabel="Delete"
        danger
        action={never}
      />
    </div>
  );
}

// The question as it stands once the button is pressed, and after its confirm button is.
function Asking(): ReactElement {
  return (
    <div className="showcase-stack">
      <Pressed>
        <ConfirmButton
          label="Rename poll"
          question="Rename it for everyone who voted?"
          confirmLabel="Rename"
          action={never}
        />
      </Pressed>
      <Pressed>
        <ConfirmButton
          label="Delete poll"
          question={QUESTION}
          confirmLabel="Delete"
          danger
          action={never}
        />
      </Pressed>
      <Pressed>
        <ConfirmButton
          label="Delete account"
          question="Delete the account Anna for good? Its matches stay without a name."
          confirmLabel="Delete account"
          danger
          typed="Anna"
          action={never}
        />
      </Pressed>
      <Pressed steps={[...OPEN, 'Delete']}>
        <ConfirmButton
          label="Delete poll"
          question={QUESTION}
          confirmLabel="Delete"
          danger
          action={never}
        />
      </Pressed>
      <Pressed steps={[...OPEN, 'Delete']}>
        <ConfirmButton
          label="Delete poll"
          question={QUESTION}
          confirmLabel="Delete"
          danger
          action={refused}
        />
      </Pressed>
    </div>
  );
}

// The question with a field the action needs and its own word for going back (K333, K341).
function WithField(): ReactElement {
  return (
    <Pressed>
      <ConfirmButton
        label="Suspend account"
        question="Suspend this account until it is lifted?"
        confirmLabel="Suspend"
        keepLabel="Cancel"
        danger
        input={{ label: 'Reason (goes into the audit log)', minLength: 5 }}
        action={never}
      />
    </Pressed>
  );
}

// The actions of a table row (K340): kit buttons, no quiet form of the confirmation. Edit is the plain button, Delete the
// danger `ConfirmButton`; the table's cell only gives them room.
function RowActions(): ReactElement {
  return (
    <table className="showcase-row-actions" data-testid="blocks-row-actions">
      <caption>Row actions: plain for edit, danger for delete</caption>
      <tbody>
        <tr>
          <th scope="row">Poll of Monday</th>
          <td className="showcase-row">
            <ActionButton action={() => Promise.resolve()}>Edit</ActionButton>
            <ConfirmButton
              label="Delete"
              question={QUESTION}
              confirmLabel="Delete"
              danger
              action={never}
            />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function BlocksConfirm(): ReactElement {
  return (
    <section
      aria-labelledby="blocks-confirm"
      className="showcase-section"
      data-testid="blocks-confirm"
    >
      <h2 id="blocks-confirm">Confirmation</h2>
      <Closed />
      <Asking />
      <WithField />
      <RowActions />
      <RoleSelect />
    </section>
  );
}
